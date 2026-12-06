"""Google Gemini provider via the google-genai SDK (default free-tier path)."""

from __future__ import annotations

import json
import os
from typing import Iterator

from botforge.llm.base import Provider
from botforge.llm.schemas import LLMResponse, Message, ToolCall, ToolDef, Usage

EMBED_MODEL = "gemini-embedding-001"
EMBED_DIMENSIONS = 768
DEFAULT_MODEL = "gemini-3.5-flash-lite"


class GeminiProvider(Provider):
    name = "gemini"

    def __init__(self) -> None:
        from google import genai

        api_key = os.environ["GEMINI_API_KEY"]
        self._client = genai.Client(api_key=api_key)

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
        from google.genai import types

        system_parts = [m.content for m in messages if m.role == "system" and m.content]
        contents = [_to_content(m) for m in messages if m.role != "system"]
        config: dict = {}
        if system_parts:
            config["system_instruction"] = "\n\n".join(system_parts)
        if temperature is not None:
            config["temperature"] = temperature
        if max_output_tokens is not None:
            config["max_output_tokens"] = max_output_tokens
        if schema is not None:
            config["response_mime_type"] = "application/json"
            config["response_schema"] = _clean_schema(schema)
        elif json_mode:
            config["response_mime_type"] = "application/json"
        if tools:
            config["tools"] = [
                types.Tool(
                    function_declarations=[
                        types.FunctionDeclaration(
                            name=t.name,
                            description=t.description,
                            parameters=t.parameters,
                        )
                        for t in tools
                    ]
                )
            ]
        response = self._client.models.generate_content(
            model=model or DEFAULT_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(**config),
        )
        return _parse_response(response)

    def stream(
        self,
        messages: list[Message],
        model: str | None = None,
        temperature: float | None = None,
    ) -> Iterator[str]:
        from google.genai import types

        system_parts = [m.content for m in messages if m.role == "system" and m.content]
        contents = [_to_content(m) for m in messages if m.role != "system"]
        config: dict = {}
        if system_parts:
            config["system_instruction"] = "\n\n".join(system_parts)
        if temperature is not None:
            config["temperature"] = temperature
        for chunk in self._client.models.generate_content_stream(
            model=model or DEFAULT_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(**config),
        ):
            if chunk.text:
                yield chunk.text

    def embed(self, texts: list[str], model: str | None = None) -> list[list[float]]:
        from google.genai import types

        response = self._client.models.embed_content(
            model=model or EMBED_MODEL,
            contents=texts,
            config=types.EmbedContentConfig(output_dimensionality=EMBED_DIMENSIONS),
        )
        return [list(e.values) for e in response.embeddings]


def _clean_schema(schema) -> dict:
    """Pydantic -> flat JSON schema Gemini Developer API accepts (no additionalProperties, no $ref)."""
    js = schema.model_json_schema()
    defs = js.pop("$defs", {})

    def resolve(node):
        if isinstance(node, dict):
            if "$ref" in node:
                name = node["$ref"].split("/")[-1]
                return resolve(defs.get(name, {}))
            return {
                k: resolve(v)
                for k, v in node.items()
                if k not in {"additionalProperties", "title", "default"}
            }
        if isinstance(node, list):
            return [resolve(item) for item in node]
        return node

    return resolve(js)


def _to_content(message: Message):
    from google.genai import types

    if message.role == "tool":
        try:
            payload = json.loads(message.content or "{}")
        except json.JSONDecodeError:
            payload = {"result": message.content or ""}
        return types.Content(
            role="user",
            parts=[
                types.Part(
                    function_response=types.FunctionResponse(
                        name=message.name or "tool", response={"result": payload}
                    )
                )
            ],
        )
    role = "model" if message.role == "assistant" else "user"
    parts = []
    if message.content:
        parts.append(types.Part(text=message.content))
    for call in message.tool_calls or []:
        parts.append(types.Part(function_call=types.FunctionCall(name=call.name, args=call.arguments)))
    return types.Content(role=role, parts=parts)


def _parse_response(response) -> LLMResponse:
    text_chunks: list[str] = []
    tool_calls: list[ToolCall] = []
    candidate = response.candidates[0] if response.candidates else None
    if candidate and candidate.content:
        for i, part in enumerate(candidate.content.parts or []):
            if part.text is not None:
                text_chunks.append(part.text)
            elif part.function_call is not None:
                tool_calls.append(
                    ToolCall(
                        id=f"call_{i}",
                        name=part.function_call.name,
                        arguments=dict(part.function_call.args or {}),
                    )
                )
    parsed = getattr(response, "parsed", None)
    if parsed is not None and not any(t.name for t in tool_calls):
        import json

        if hasattr(parsed, "model_dump"):
            text_chunks = [json.dumps(parsed.model_dump(), ensure_ascii=False)]
        elif isinstance(parsed, (dict, list)):
            text_chunks = [json.dumps(parsed, ensure_ascii=False)]
    usage_meta = response.usage_metadata
    usage = Usage(
        input_tokens=usage_meta.prompt_token_count or 0,
        output_tokens=usage_meta.candidates_token_count or 0,
    )
    return LLMResponse(text="".join(text_chunks) or None, tool_calls=tool_calls, usage=usage)
