"""Per-bot file storage: everything lives under data/<bot_id>/.

    data/<bot_id>/
        kb/chunks.json      parsed + chunked knowledge base
        sources/            raw ingested source text
        chroma/             ChromaDB persistent index
        bot.json            the buildable/deployable bot artifact
        test_report.json    latest tester output
        trace/              one JSON per agent node execution
"""

from __future__ import annotations

import json
import time
from pathlib import Path

DEFAULT_ROOT = Path("data")


class BotStore:
    def __init__(self, root: Path = DEFAULT_ROOT):
        self.root = root

    def dir(self, bot_id: str) -> Path:
        return self.root / bot_id

    def create(self, bot_id: str) -> Path:
        bot_dir = self.dir(bot_id)
        (bot_dir / "kb").mkdir(parents=True, exist_ok=True)
        (bot_dir / "sources").mkdir(exist_ok=True)
        (bot_dir / "trace").mkdir(exist_ok=True)
        return bot_dir

    def exists(self, bot_id: str) -> bool:
        return (self.dir(bot_id) / "kb").is_dir()

    def list_bots(self) -> list[str]:
        if not self.root.is_dir():
            return []
        return sorted(p.name for p in self.root.iterdir() if (p / "kb").is_dir())

    def _write_json(self, path: Path, payload: object) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

    def _read_json(self, path: Path) -> dict:
        return json.loads(path.read_text(encoding="utf-8"))

    def save_chunks(self, bot_id: str, chunks: list[dict]) -> None:
        self._write_json(self.dir(bot_id) / "kb" / "chunks.json", chunks)

    def load_chunks(self, bot_id: str) -> list[dict]:
        return self._read_json(self.dir(bot_id) / "kb" / "chunks.json")

    def save_source(self, bot_id: str, name: str, text: str) -> None:
        (self.dir(bot_id) / "sources" / f"{name}.md").write_text(text, encoding="utf-8")

    def save_bot(self, bot_id: str, bot: dict) -> None:
        self._write_json(self.dir(bot_id) / "bot.json", bot)

    def load_bot(self, bot_id: str) -> dict:
        return self._read_json(self.dir(bot_id) / "bot.json")

    def save_report(self, bot_id: str, report: dict) -> None:
        self._write_json(self.dir(bot_id) / "test_report.json", report)

    def load_report(self, bot_id: str) -> dict:
        return self._read_json(self.dir(bot_id) / "test_report.json")

    def chroma_dir(self, bot_id: str) -> Path:
        return self.dir(bot_id) / "chroma"

    def append_trace(self, bot_id: str, node: str, payload: dict) -> Path:
        stamp = time.strftime("%H%M%S") + f"-{int(time.time() * 1000) % 1000:03d}"
        path = self.dir(bot_id) / "trace" / f"{stamp}-{node}.json"
        self._write_json(path, {"node": node, "ts": time.time(), **payload})
        return path
