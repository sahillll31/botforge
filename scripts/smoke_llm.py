"""Smoke test the LLM wrapper. Run: python scripts/smoke_llm.py  (needs .env with GEMINI_API_KEY)"""

import sys
from pathlib import Path

from pydantic import BaseModel

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from botforge.llm.base import get_llm  # noqa: E402
from botforge.llm.schemas import Message  # noqa: E402


class Color(BaseModel):
    name: str
    hex: str


def main() -> None:
    llm = get_llm()
    print(f"provider={llm.provider.name} model={llm.model}")

    response = llm.complete([Message(role="user", content="Reply with exactly: botforge alive")])
    print(f"complete: {response.text!r} (usage {response.usage.model_dump()})")

    result = llm.structured(
        Color,
        [Message(role="user", content='Give me the color red as JSON with keys "name" and "hex".')],
    )
    print(f"structured: {result.model_dump()}")

    vectors = llm.embed(["butter chicken", "paneer tikka"])
    print(f"embed: {len(vectors)} vectors, dim={len(vectors[0])}")

    chunks = list(llm.stream([Message(role="user", content="Count from 1 to 5 with commas.")]))
    print(f"stream: {''.join(chunks)!r}")

    print(f"total calls: {llm.call_count}")


if __name__ == "__main__":
    main()
