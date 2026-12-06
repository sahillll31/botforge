"""Ingestion orchestration: sources -> parsed text -> chunks -> vector index."""

from __future__ import annotations

from pathlib import Path

from botforge.ingest import chunker, fetcher, parsers
from botforge.llm.base import LLMClient
from botforge.rag.store import VectorStore
from botforge.storage import BotStore


def ingest_sources(
    bot_id: str,
    sources: list[tuple[str, str]],
    store: BotStore,
    llm: LLMClient | None = None,
) -> list[chunker.Chunk]:
    """Ingest (path_or_url, kind) pairs where kind is menu | faq | prose.

    Saves raw source text and chunks; embeds into the vector index when llm is given.
    """
    store.create(bot_id)
    all_chunks: list[chunker.Chunk] = []
    for index, (location, kind) in enumerate(sources):
        if kind not in {"menu", "faq", "prose"}:
            raise ValueError(f"Unknown source kind: {kind}")
        if location.startswith(("http://", "https://")):
            text = fetcher.fetch_url(location)
            source_name = f"url-{index}"
            store.save_source(bot_id, source_name, text)
            all_chunks.extend(chunker.chunk_prose(text, source=location, title=source_name))
        else:
            path = Path(location)
            if not path.is_file():
                raise FileNotFoundError(path)
            if kind == "menu" and path.suffix.lower() == ".pdf":
                items = parsers.parse_menu_pdf(path)
                store.save_source(bot_id, path.stem, "\n".join(f"{i.name} | {i.price or ''} | {i.category or ''}" for i in items))
                all_chunks.extend(chunker.chunk_menu(items, source=source_name_for(path)))
            else:
                text = parsers.parse_document(path)
                source_name = source_name_for(path)
                store.save_source(bot_id, path.stem, text)
                if kind == "faq":
                    all_chunks.extend(chunker.chunk_faq(text, source=source_name))
                else:
                    all_chunks.extend(chunker.chunk_prose(text, source=source_name, title=path.stem))

    for i, chunk in enumerate(all_chunks):
        kind = chunk.metadata.get("kind", "chunk")
        chunk.id = f"{kind}-{i:04d}"

    store.save_chunks(bot_id, [c.model_dump() for c in all_chunks])
    if llm is not None:
        VectorStore(bot_id, store).add(all_chunks, llm)
    return all_chunks


def source_name_for(path: Path) -> str:
    return path.name
