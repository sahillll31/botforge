"""Ollama provider via its REST API (fully local/offline path)."""

from __future__ import annotations

import json
import os
from typing import Iterator

from botforge.llm.base import Provider
from botforge.llm.schemas import LLMResponse, Message, ToolCall, ToolDef, Usage

EMBED_MODEL = "nomic-embed-text"


class OllamaProvider(Provider):
    name = "ollama"

    def __init__(self) -> None:
        self._base_url = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")

    def complete(
        self,
        messages: list[Message],
        tools: list[ToolDef] | None = None,
        model: str | None = None,
        temperature: float | None = None,
        max_output_tokens: int | None = None,
        json_mode: bool = False,
        schema=None,
    ) -> LLMResponse:
        import httpx

        payload: dict = {
            "model": model or "qwen3.5:9b",
            "messages": [_to_ollama(m) for m in messages],
            "stream": False,
        }
        if temperature is not None:
            payload["options"] = {"temperature": temperature}
        if json_mode:
            payload["format"] = "json"
        if tools:
            payload["tools"] = [
                {
                    "type": "function",
                    "function": {
                        "name": t.name,
                        "description": t.description,
                        "parameters": t.parameters,
                    },
                }
                for t in tools
            ]
        response = httpx.post(f"{self._base_url}/api/chat", json=payload, timeout=300)
        response.raise_for_status()
        data = response.json()
        message = data.get("message", {})
        tool_calls = [
            ToolCall(id=f"call_{i}", name=c["function"]["name"], arguments=c["function"].get("arguments", {}))
            for i, c in enumerate(message.get("tool_calls") or [])
        ]
        usage = Usage(
            input_tokens=data.get("prompt_eval_count") or 0,
            output_tokens=data.get("eval_count") or 0,
        )
        return LLMResponse(text=message.get("content") or None, tool_calls=tool_calls, usage=usage)

    def stream(
        self,
        messages: list[Message],
        model: str | None = None,
        temperature: float | None = None,
    ) -> Iterator[str]:
        import httpx

        payload: dict = {
            "model": model or "qwen3.5:9b",
            "messages": [_to_ollama(m) for m in messages],
            "stream": True,
        }
        if temperature is not None:
            payload["options"] = {"temperature": temperature}
        with httpx.stream("POST", f"{self._base_url}/api/chat", json=payload, timeout=300) as response:
            for line in response.iter_lines():
                if not line:
                    continue
                data = json.loads(line)
                content = data.get("message", {}).get("content")
                if content:
                    yield content
                if data.get("done"):
                    break

    def embed(self, texts: list[str], model: str | None = None) -> list[list[float]]:
        import httpx

        response = httpx.post(
            f"{self._base_url}/api/embed",
            json={"model": model or EMBED_MODEL, "input": texts},
            timeout=300,
        )
        response.raise_for_status()
        return [list(e) for e in response.json()["embeddings"]]


def _to_ollama(message: Message) -> dict:
    if message.role == "tool":
        return {"role": "tool", "content": message.content or ""}
    out: dict = {"role": message.role, "content": message.content}
    if message.tool_calls:
        out["tool_calls"] = [
            {"function": {"name": c.name, "arguments": c.arguments}} for c in message.tool_calls
        ]
    return out
