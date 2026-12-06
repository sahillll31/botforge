"""Pydantic artifacts passed between pipeline stages."""

from __future__ import annotations

from pydantic import BaseModel, Field


class GoldenQuestion(BaseModel):
    question: str
    expected_facts: list[str] = Field(
        description="Facts (names, prices, policies) the correct answer must contain"
    )


class BotSpec(BaseModel):
    """What the DESIGNER agent produces from the knowledge base."""

    business_name: str
    business_type: str
    persona: str
    intents: list[str]
    guardrails: list[str]
    golden_questions: list[GoldenQuestion] = Field(
        description="8-12 questions answerable from the knowledge base, with expected facts"
    )


class BuilderOutput(BaseModel):
    """What the BUILDER agent produces from a BotSpec."""

    system_prompt: str = Field(description="Complete grounding system prompt for the chatbot")
    few_shots: list[dict] = Field(
        default_factory=list,
        description='Example exchanges: [{"user": "...", "assistant": "..."}]',
    )
