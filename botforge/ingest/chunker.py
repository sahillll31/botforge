"""Structure-aware chunking profiles. The rules that generic tools get wrong:

- FAQ docs are NEVER split: each Q&A pair is one whole chunk.
- Menu items are one chunk each; a row is never split mid-item.
- Prose uses recursive word-window splitting: ~512 tokens with ~80 token overlap.
"""

from __future__ import annotations

import re
from pathlib import Path

from pydantic import BaseModel

from botforge.ingest import parsers

PROSE_WORDS_PER_CHUNK = 380  # ~512 tokens
PROSE_OVERLAP_WORDS = 60  # ~80 tokens


class Chunk(BaseModel):
    id: str
    text: str
    metadata: dict = {}


def chunk_faq(text: str, source: str = "") -> list[Chunk]:
    """Split FAQ text into whole Q&A pair chunks."""
    pairs = _split_qa_pairs(text)
    chunks = []
    for i, (question, answer) in enumerate(pairs):
        text_pair = f"Q: {question}\nA: {answer}" if answer else f"Q: {question}"
        chunks.append(
            Chunk(
                id=f"faq-{i:03d}",
                text=text_pair,
                metadata={"source": source, "kind": "faq", "title": question[:80]},
            )
        )
    return chunks


def chunk_menu(items: list[parsers.MenuItem], source: str = "") -> list[Chunk]:
    """One chunk per menu item with structured metadata."""
    chunks = []
    for i, item in enumerate(items):
        lines = [item.name]
        if item.description:
            lines.append(item.description)
        if item.price:
            lines.append(f"Price: {item.price}")
        chunks.append(
            Chunk(
                id=f"menu-{i:03d}",
                text="\n".join(lines),
                metadata={
                    "source": source,
                    "kind": "menu_item",
                    "name": item.name,
                    "category": item.category or "",
                    "price": item.price or "",
                },
            )
        )
    return chunks


def chunk_prose(text: str, source: str = "", title: str = "") -> list[Chunk]:
    """Sliding word window over prose (website text, long docs)."""
    words = text.split()
    if not words:
        return []
    chunks = []
    step = PROSE_WORDS_PER_CHUNK - PROSE_OVERLAP_WORDS
    for i, start in enumerate(range(0, len(words), step)):
        window = words[start : start + PROSE_WORDS_PER_CHUNK]
        chunks.append(
            Chunk(
                id=f"prose-{i:03d}",
                text=" ".join(window),
                metadata={"source": source, "kind": "prose", "title": title},
            )
        )
        if start + PROSE_WORDS_PER_CHUNK >= len(words):
            break
    return chunks


_QA_PATTERNS = [
    re.compile(r"^\s*(?:\*\*)?Q\s*[:.)]\s*(.+)$", re.IGNORECASE),
    re.compile(r"^\s*#+\s*(.+?\?)\s*$"),
]


def _split_qa_pairs(text: str) -> list[tuple[str, str]]:
    lines = text.splitlines()
    pairs: list[tuple[str, str]] = []
    current_q: str | None = None
    current_a: list[str] = []
    for line in lines:
        q_match = next((p.match(line) for p in _QA_PATTERNS if p.match(line)), None)
        if q_match:
            if current_q is not None:
                pairs.append((current_q, " ".join(current_a).strip()))
            current_q = q_match.group(1).strip().rstrip("*#")
            current_a = []
            continue
        if re.match(r"^\s*(?:\*\*)?A\s*[:.)]\s*", line, re.IGNORECASE):
            line = re.sub(r"^\s*(?:\*\*)?A\s*[:.)]\s*", "", line, flags=re.IGNORECASE)
        if current_q is not None:
            current_a.append(line)
    if current_q is not None:
        pairs.append((current_q, " ".join(current_a).strip()))
    return [(q, a) for q, a in pairs if q]


def ingest_path(path: Path, kind: str) -> list[Chunk]:
    """Dispatch a source file to the right parser + chunking profile."""
    source = path.name
    if kind == "menu" and path.suffix.lower() == ".pdf":
        return chunk_menu(parsers.parse_menu_pdf(path), source=source)
    text = parsers.parse_document(path)
    if kind == "faq":
        return chunk_faq(text, source=source)
    return chunk_prose(text, source=source, title=path.stem)
