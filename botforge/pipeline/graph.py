"""LangGraph pipeline: design -> build (test/revise added in phase 4)."""

from __future__ import annotations

from langgraph.graph import END, START, StateGraph

from botforge.llm.base import LLMClient
from botforge.pipeline.nodes.builder import build_bot
from botforge.pipeline.nodes.designer import design_bot
from botforge.pipeline.state import PipelineState
from botforge.storage import BotStore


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

    graph = StateGraph(PipelineState)
    graph.add_node("design", design_node)
    graph.add_node("build", build_node)
    graph.add_edge(START, "design")
    graph.add_edge("design", "build")
    graph.add_edge("build", END)
    return graph.compile()
