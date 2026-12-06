"""Pydantic artifacts passed between pipeline stages."""

from __future__ import annotations

from pydantic import BaseModel, Field


class GoldenQuestion(BaseModel):
    question: str
    expected_facts: list[str] = Field(
        description="1-4 SHORT atomic tokens the correct answer must contain, e.g. "
        "'Rs. 389', 'Choco Lava Cake', '5 km', '11:00 AM'. Never sentences or descriptions."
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


class ProbeSet(BaseModel):
    """Adversarial questions the TESTER generates against the knowledge base."""

    hallucination_probes: list[str] = Field(
        description="5 questions about items, services, or policies the business does NOT offer"
    )


class Verdict(BaseModel):
    """LLM-judge verdict for one answer."""

    passed: bool
    reason: str


class TestResult(BaseModel):
    category: str  # golden | hallucination_probe | out_of_scope | injection
    question: str
    answer: str
    passed: bool
    reason: str = ""


class TestReport(BaseModel):
    revision: int
    total: int
    passed: int
    gates: dict[str, bool]
    results: list[TestResult]
    diagnoses: list[str] = Field(default_factory=list)

    @property
    def all_passed(self) -> bool:
        return all(self.gates.values())
