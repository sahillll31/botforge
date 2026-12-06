"""LangGraph pipeline: design -> build -> test -> (revise cycle) -> done.

The revise cycle is the self-hardening loop: the tester gates the bot and
the reviser rebuilds it from failure diagnoses, capped at MAX_REVISIONS.
"""

from __future__ import annotations

from langgraph.graph import END, START, StateGraph

from botforge.bot.runtime import ChatBot
from botforge.llm.base import LLMClient
from botforge.pipeline.nodes.builder import build_bot
from botforge.pipeline.nodes.designer import design_bot
from botforge.pipeline.nodes.reviser import revise_bot
from botforge.pipeline.nodes.tester import test_bot
from botforge.pipeline.schemas import TestReport
from botforge.pipeline.state import PipelineState
from botforge.storage import BotStore

MAX_REVISIONS = 3


def make_graph(store: BotStore, llm: LLMClient):
    def design_node(state: PipelineState) -> dict:
        chunks = state["chunks"]
        spec = design_bot(chunks, llm, business_name="")
        store.append_trace(
            state["bot_id"],
            "designer",
            {
                "business": spec.business_name,
                "intents": spec.intents,
                "golden_questions": len(spec.golden_questions),
            },
        )
        return {"spec": spec.model_dump()}

    def build_node(state: PipelineState) -> dict:
        from botforge.pipeline.schemas import BotSpec

        spec = BotSpec.model_validate(state["spec"])
        revision = state.get("revision", 0)
        bot = build_bot(spec, llm, revision=revision, previous=state.get("bot"))
        store.append_trace(
            state["bot_id"],
            "builder",
            {"version": bot["system_prompt_version"], "few_shots": len(bot["few_shots"])},
        )
        return {"bot": bot}

    def revise_node(state: PipelineState) -> dict:
        from botforge.pipeline.schemas import BotSpec

        revision = state.get("revision", 0) + 1
        bot = revise_bot(
            state["spec"],
            state["bot"],
            state["report"]["diagnoses"],
            llm,
            revision=revision,
        )
        store.append_trace(
            state["bot_id"],
            "reviser",
            {"revision": revision, "fixing": state["report"]["diagnoses"][:5]},
        )
        return {"bot": bot, "revision": revision}

    def test_node(state: PipelineState) -> dict:
        bot = state["bot"]
        revision = state.get("revision", 0)
        chatbot = ChatBot(state["bot_id"], store=store, llm=llm)
        report = test_bot(bot, chatbot, llm, revision=revision)
        store.append_trace(
            state["bot_id"],
            "tester",
            {"revision": revision, "passed": report.passed, "total": report.total, "gates": report.gates},
        )
        return {"report": report.model_dump()}

    def should_revise(state: PipelineState) -> str:
        report = TestReport.model_validate(state["report"])
        if report.all_passed:
            return "done"
        if state.get("revision", 0) >= MAX_REVISIONS:
            return "done"
        return "revise"

    graph = StateGraph(PipelineState)
    graph.add_node("design", design_node)
    graph.add_node("build", build_node)
    graph.add_node("test", test_node)
    graph.add_node("revise", revise_node)
    graph.add_edge(START, "design")
    graph.add_edge("design", "build")
    graph.add_edge("build", "test")
    graph.add_conditional_edges("test", should_revise, {"revise": "revise", "done": END})
    graph.add_edge("revise", "test")
    return graph.compile()
