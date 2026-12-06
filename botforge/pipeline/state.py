"""Pipeline state shared across LangGraph nodes."""

from __future__ import annotations

from typing import TypedDict


class PipelineState(TypedDict, total=False):
    bot_id: str
    chunks: list[dict]  # knowledge base chunks
    spec: dict  # BotSpec output (designer)
    bot: dict  # bot.json artifact (builder)
    report: dict  # TestReport (tester, phase 4)
    revision: int  # reviser cycle counter (phase 4)
