"""OpenAI provider via the openai SDK (GPT-5 mini path for when budget exists)."""

from __future__ import annotations

import json
import os
from typing import Iterator

from botforge.llm.base import Provider
from botforge.llm.schemas import LLMResponse, Message, ToolCall, ToolDef, Usage


class OpenAIProvider(Provider):
    name = "openai"

    def __init__(self) -> None:
        from openai import OpenAI

        self._client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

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
        kwargs: dict = {"messages": [_to_openai(m) for m in messages]}
        if temperature is not None:
            kwargs["temperature"] = temperature
        if max_output_tokens is not None:
            kwargs["max_completion_tokens"] = max_output_tokens
        if json_mode:
            kwargs["response_format"] = {"type": "json_object"}
        if tools:
            kwargs["tools"] = [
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
        response = self._client.chat.completions.create(model=model or "gpt-5-mini", **kwargs)
        choice = response.choices[0]
        tool_calls = [
            ToolCall(
                id=c.id,
                name=c.function.name,
                arguments=json.loads(c.function.arguments or "{}"),
            )
            for c in (choice.message.tool_calls or [])
        ]
        usage = Usage(
            input_tokens=response.usage.prompt_tokens or 0,
            output_tokens=response.usage.completion_tokens or 0,
        )
        return LLMResponse(text=choice.message.content, tool_calls=tool_calls, usage=usage)

    def stream(
        self,
        messages: list[Message],
        model: str | None = None,
        temperature: float | None = None,
    ) -> Iterator[str]:
        kwargs: dict = {"messages": [_to_openai(m) for m in messages], "stream": True}
        if temperature is not None:
            kwargs["temperature"] = temperature
        for chunk in self._client.chat.completions.create(model=model or "gpt-5-mini", **kwargs):
            if chunk.choices and chunk.choices[0].delta.content:
                yield chunk.choices[0].delta.content

    def embed(self, texts: list[str], model: str | None = None) -> list[list[float]]:
        response = self._client.embeddings.create(
            model=model or "text-embedding-3-small", input=texts
        )
        return [item.embedding for item in response.data]


def _to_openai(message: Message) -> dict:
    if message.role == "tool":
        return {
            "role": "tool",
            "tool_call_id": message.tool_call_id,
            "content": message.content or "",
        }
    out: dict = {"role": message.role, "content": message.content}
    if message.tool_calls:
        out["tool_calls"] = [
            {
                "id": c.id,
                "type": "function",
                "function": {"name": c.name, "arguments": json.dumps(c.arguments)},
            }
            for c in message.tool_calls
        ]
    return out
