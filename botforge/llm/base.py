"""LLM client facade: provider switch, free-tier pacing, backoff, caching.

The queue enforces a minimum interval between requests (default 4.0s, ~=15 RPM,
the Gemini free-tier limit) so long agent loops never trip the rate limit.
"""

from __future__ import annotations

import hashlib
import json
import os
import threading
import time
from abc import ABC, abstractmethod
from typing import Iterator

from pydantic import BaseModel, ValidationError

from botforge.llm.schemas import LLMResponse, Message, ToolDef

DEFAULT_MODELS = {
    "gemini": "gemini-3.5-flash-lite",
    "openai": "gpt-5-mini",
    "ollama": "qwen3.5:9b",
}

DEFAULT_MIN_INTERVALS = {
    "gemini": 4.0,
    "openai": 0.0,
    "ollama": 0.0,
}

MAX_RETRIES = 5


class Provider(ABC):
    name: str

    @abstractmethod
    def complete(
        self,
        messages: list[Message],
        tools: list[ToolDef] | None = None,
        model: str | None = None,
        temperature: float | None = None,
        max_output_tokens: int | None = None,
        json_mode: bool = False,
        schema: type[BaseModel] | None = None,
    ) -> LLMResponse: ...

    @abstractmethod
    def stream(
        self,
        messages: list[Message],
        model: str | None = None,
        temperature: float | None = None,
    ) -> Iterator[str]: ...

    @abstractmethod
    def embed(self, texts: list[str], model: str | None = None) -> list[list[float]]: ...


class LLMClient:
    def __init__(self, provider: Provider, model: str, min_interval: float):
        self.provider = provider
        self.model = model
        self.min_interval = min_interval
        self._lock = threading.Lock()
        self._last_call = 0.0
        self._cache: dict[str, LLMResponse] = {}
        self.call_count = 0

    def _pace(self) -> None:
        if self.min_interval <= 0:
            return
        with self._lock:
            wait = self.min_interval - (time.monotonic() - self._last_call)
            if wait > 0:
                time.sleep(wait)
            self._last_call = time.monotonic()

    def _request(self, fn, *args, **kwargs) -> LLMResponse:
        delay = 5.0
        last_exc: Exception | None = None
        for attempt in range(MAX_RETRIES):
            self._pace()
            try:
                self.call_count += 1
                return fn(*args, **kwargs)
            except Exception as exc:  # noqa: BLE001 - providers raise varied types
                if _is_rate_limit(exc) or _is_transient(exc):
                    last_exc = exc
                    time.sleep(delay)
                    delay = min(delay * 2, 60.0)
                    continue
                raise
        raise RuntimeError(f"LLM request failed after {MAX_RETRIES} retries") from last_exc

    def complete(
        self,
        messages: list[Message],
        tools: list[ToolDef] | None = None,
        model: str | None = None,
        temperature: float | None = None,
        max_output_tokens: int | None = None,
        cache: bool = False,
        json_mode: bool = False,
        schema: type[BaseModel] | None = None,
    ) -> LLMResponse:
        if cache:
            key = _cache_key(messages, tools, model, temperature)
            if key in self._cache:
                return self._cache[key]
        response = self._request(
            self.provider.complete,
            messages,
            tools=tools,
            model=model,
            temperature=temperature,
            max_output_tokens=max_output_tokens,
            json_mode=json_mode,
            schema=schema,
        )
        if cache:
            self._cache[key] = response
        return response

    def stream(
        self,
        messages: list[Message],
        model: str | None = None,
        temperature: float | None = None,
    ) -> Iterator[str]:
        self._pace()
        self.call_count += 1
        return self.provider.stream(messages, model=model, temperature=temperature)

    def structured(
        self,
        schema: type[BaseModel],
        messages: list[Message],
        model: str | None = None,
        temperature: float | None = None,
        max_attempts: int = 3,
    ) -> BaseModel:
        """Ask for `schema` as JSON, validate, and feed validation errors back on retry."""
        attempt_messages = list(messages)
        last_error: Exception | None = None
        for _ in range(max_attempts):
            response = self.complete(
                attempt_messages, model=model, temperature=temperature, json_mode=True, schema=schema
            )
            if response.text is None:
                last_error = ValueError("empty response")
                attempt_messages = attempt_messages + [Message(role="user", content="Return only the JSON object.")]
                continue
            candidate = _extract_json(response.text)
            try:
                return schema.model_validate(candidate)
            except ValidationError as exc:
                last_error = exc
                attempt_messages = attempt_messages + [
                    Message(role="assistant", content=response.text),
                    Message(
                        role="user",
                        content=f"Your JSON failed validation: {exc.errors()[:5]}. "
                        f"Return the corrected JSON object only.",
                    ),
                ]
        raise RuntimeError(f"structured() failed validation after {max_attempts} attempts") from last_error

    def embed(self, texts: list[str], model: str | None = None) -> list[list[float]]:
        return self._request(self.provider.embed, texts, model=model)


def _cache_key(
    messages: list[Message],
    tools: list[ToolDef] | None,
    model: str | None,
    temperature: float | None,
) -> str:
    payload = json.dumps(
        {
            "messages": [m.model_dump() for m in messages],
            "tools": [t.model_dump() for t in (tools or [])],
            "model": model,
            "temperature": temperature,
        },
        sort_keys=True,
    )
    return hashlib.sha256(payload.encode()).hexdigest()


def _extract_json(text: str) -> dict:
    """Parse JSON from a response that may have fences or trailing text."""
    stripped = text.strip()
    if stripped.startswith("```"):
        stripped = stripped.split("\n", 1)[1] if "\n" in stripped else stripped
        if stripped.endswith("```"):
            stripped = stripped[:-3]
        stripped = stripped.strip()
    decoder = json.JSONDecoder()
    try:
        obj, _ = decoder.raw_decode(stripped)
        if isinstance(obj, dict):
            return obj
    except json.JSONDecodeError:
        pass
    start, end = stripped.find("{"), stripped.rfind("}")
    if start != -1 and end > start:
        return json.loads(stripped[start : end + 1])
    return json.loads(stripped)


def _is_rate_limit(exc: Exception) -> bool:
    status = getattr(exc, "status_code", None) or getattr(exc, "code", None)
    if isinstance(status, int) and (status == 429 or 500 <= status < 600):
        return True
    name = type(exc).__name__.lower()
    message = str(exc).lower()
    return "429" in message or "rate" in name or "resource_exhausted" in message


def _is_transient(exc: Exception) -> bool:
    status = getattr(exc, "status_code", None) or getattr(exc, "code", None)
    if isinstance(status, int) and 500 <= status < 600:
        return True
    return isinstance(exc, (ConnectionError, TimeoutError))


_client: LLMClient | None = None


def get_llm() -> LLMClient:
    """Build (once) the client selected by LLM_PROVIDER in the environment."""
    global _client
    if _client is not None:
        return _client
    from dotenv import load_dotenv

    load_dotenv()
    name = os.getenv("LLM_PROVIDER", "gemini").lower()
    if name == "gemini":
        from botforge.llm.gemini import GeminiProvider

        provider = GeminiProvider()
    elif name == "openai":
        from botforge.llm.openai import OpenAIProvider

        provider = OpenAIProvider()
    elif name == "ollama":
        from botforge.llm.ollama import OllamaProvider

        provider = OllamaProvider()
    else:
        raise ValueError(f"Unknown LLM_PROVIDER: {name}")
    model = os.getenv("BOTFORGE_LLM_MODEL") or DEFAULT_MODELS[name]
    interval = float(os.getenv("LLM_MIN_INTERVAL") or DEFAULT_MIN_INTERVALS[name])
    _client = LLMClient(provider, model, interval)
    return _client
