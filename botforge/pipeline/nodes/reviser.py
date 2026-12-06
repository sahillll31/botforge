"""REVISER node: TestReport failures -> improved bot artifact."""

from __future__ import annotations

from botforge.llm.base import LLMClient
from botforge.pipeline.nodes.builder import build_bot
from botforge.pipeline.schemas import BotSpec


def revise_bot(spec: dict, bot: dict, diagnoses: list[str], llm: LLMClient, revision: int) -> dict:
    """Rebuild the bot with the failure diagnosis attached (max N cycles enforced by graph)."""
    failure_summary = "\n".join(f"- {d}" for d in diagnoses[:12])
    previous = dict(bot)
    previous["system_prompt"] = (
        f"{bot.get('system_prompt', '')}\n\n"
        f"ADDITIONAL RULES FROM FAILED TESTS (enforce strictly):\n{failure_summary}"
    )
    bot_spec = BotSpec.model_validate(spec)
    return build_bot(bot_spec, llm, revision=revision, previous=previous)
