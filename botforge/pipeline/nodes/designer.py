"""DESIGNER node: knowledge base -> BotSpec (persona, intents, guardrails, golden Q&A)."""

from __future__ import annotations

from botforge.llm.base import LLMClient
from botforge.llm.schemas import Message
from botforge.pipeline.schemas import BotSpec

MAX_FAQ_CHUNKS = 12
MAX_MENU_CHUNKS = 25
MAX_PROSE_CHUNKS = 6


def design_bot(chunks: list[dict], llm: LLMClient, business_name: str = "") -> BotSpec:
    faq = [c for c in chunks if c["metadata"].get("kind") == "faq"][:MAX_FAQ_CHUNKS]
    menu = [c for c in chunks if c["metadata"].get("kind") == "menu_item"][:MAX_MENU_CHUNKS]
    prose = [c for c in chunks if c["metadata"].get("kind") == "prose"][:MAX_PROSE_CHUNKS]

    sections = []
    if menu:
        sections.append("## MENU ITEMS\n" + "\n".join(c["text"].replace("\n", " | ") for c in menu))
    if faq:
        sections.append("## FAQ ENTRIES\n" + "\n".join(c["text"] for c in faq))
    if prose:
        sections.append("## OTHER BUSINESS INFO\n" + "\n".join(c["text"][:400] for c in prose))
    kb = "\n\n".join(sections)

    prompt = f"""You are designing the specification for a customer-service chatbot.

BUSINESS NAME (if known): {business_name or "infer it from the knowledge base"}

KNOWLEDGE BASE:
{kb}

Produce a BotSpec:
- business_name: the actual business name from the KB
- business_type: e.g. "restaurant", "clinic", "salon"
- persona: one line describing the assistant's character, fitting the business
- intents: the 5-8 question categories the bot must handle (e.g. "menu prices", "delivery")
- guardrails: 3-5 behavioral rules keeping the bot honest (grounding, refusals, tone)
- golden_questions: 8-12 questions a real customer would ask that ARE answerable
  from the knowledge base above, each with expected_facts = the concrete facts
  (item names, exact prices, policies) a correct answer must contain.
  Do NOT invent questions the KB cannot answer."""

    spec = llm.structured(
        BotSpec,
        [
            Message(role="system", content="You are an expert chatbot designer. Return only the JSON object."),
            Message(role="user", content=prompt),
        ],
    )
    return spec
