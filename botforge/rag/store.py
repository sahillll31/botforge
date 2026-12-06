"""Chroma-backed vector store for a bot's knowledge base."""

from __future__ import annotations

from botforge.ingest.chunker import Chunk
from botforge.storage import BotStore

EMBED_BATCH = 64


class VectorStore:
    def __init__(self, bot_id: str, store: BotStore):
        import chromadb

        self._store = store
        client = chromadb.PersistentClient(path=str(store.chroma_dir(bot_id)))
        self._collection = client.get_or_create_collection(
            "botforge-kb", metadata={"hnsw:space": "cosine"}
        )

    def count(self) -> int:
        return self._collection.count()

    def add(self, chunks: list[Chunk], llm) -> None:
        """Embed and insert chunks in batches (one embed call per EMBED_BATCH)."""
        for start in range(0, len(chunks), EMBED_BATCH):
            batch = chunks[start : start + EMBED_BATCH]
            vectors = llm.embed([c.text for c in batch])
            self._collection.add(
                ids=[c.id for c in batch],
                documents=[c.text for c in batch],
                embeddings=vectors,
                metadatas=[_clean_metadata(c.metadata) for c in batch],
            )

    def query(self, text: str, llm, k: int = 5, where: dict | None = None) -> list[dict]:
        if self.count() == 0:
            return []
        vector = llm.embed([text])[0]
        result = self._collection.query(
            query_embeddings=[vector],
            n_results=min(k, self.count()),
            where=where,
            include=["documents", "metadatas", "distances"],
        )
        hits = []
        for i in range(len(result["ids"][0])):
            hits.append(
                {
                    "id": result["ids"][0][i],
                    "text": result["documents"][0][i],
                    "metadata": result["metadatas"][0][i],
                    "distance": result["distances"][0][i],
                }
            )
        return hits

    def reset(self) -> None:
        ids = self._collection.get()["ids"]
        if ids:
            self._collection.delete(ids=ids)


def _clean_metadata(metadata: dict) -> dict:
    """Chroma metadata values must be str/int/float/bool (no None)."""
    return {k: (v if v is not None else "") for k, v in metadata.items()}
