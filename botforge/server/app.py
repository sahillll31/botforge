"""FastAPI app: streaming chat endpoint, widget loader, and demo page.

Chat history is kept in-memory per session id (demo scale); the LLM key
never leaves the server.
"""

from __future__ import annotations

import json
import uuid
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse, Response
from fastapi.middleware.cors import CORSMiddleware
from sse_starlette.sse import EventSourceResponse

from botforge.bot.runtime import ChatBot
from botforge.llm.schemas import Message
from botforge.storage import BotStore

app = FastAPI(title="BotForge", docs_url=None, redoc_url=None)

# the widget can be embedded from any origin; the API itself only serves chat
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)

HISTORY_LIMIT = 10  # message pairs kept per session
_sessions: dict[str, list[Message]] = {}

WIDGET_DIR = Path(__file__).resolve().parents[2] / "widget"


def _get_bot(bot_id: str) -> ChatBot:
    store = BotStore()
    if not store.exists(bot_id):
        raise HTTPException(status_code=404, detail=f"no bot '{bot_id}'")
    return ChatBot(bot_id, store=store)


def _session_history(session_id: str) -> list[Message]:
    return _sessions.setdefault(session_id, [])[-HISTORY_LIMIT * 2 :]


@app.post("/chat/{bot_id}")
async def chat(bot_id: str, body: dict):
    message = (body or {}).get("message", "").strip()
    session_id = (body or {}).get("session_id") or uuid.uuid4().hex
    if not message:
        raise HTTPException(status_code=400, detail="empty message")
    if len(message) > 1000:
        raise HTTPException(status_code=400, detail="message too long")
    bot = _get_bot(bot_id)
    history = _session_history(session_id)

    async def generate():
        chunks = []
        try:
            for token in bot.stream(message, history=history):
                chunks.append(token)
                yield {"event": "token", "data": json.dumps({"t": token})}
            yield {"event": "done", "data": json.dumps({"session_id": session_id})}
        except Exception:  # noqa: BLE001 - surface a clean error to the widget
            yield {"event": "error", "data": json.dumps({"error": "the bot hit an error, try again"})}
        history.extend(
            [Message(role="user", content=message), Message(role="assistant", content="".join(chunks))]
        )

    return EventSourceResponse(generate())


@app.get("/widget/{bot_id}/widget.js")
def widget_js(bot_id: str):
    _get_bot(bot_id)  # 404 for unknown bots
    js = (WIDGET_DIR / "loader.js").read_text(encoding="utf-8")
    js = js.replace("__BOT_ID__", bot_id)
    return Response(js, media_type="application/javascript")


@app.get("/widget/{bot_id}/page")
def widget_page(bot_id: str):
    _get_bot(bot_id)
    html = (WIDGET_DIR / "panel.html").read_text(encoding="utf-8")
    html = html.replace("__BOT_ID__", bot_id)
    return HTMLResponse(html)


@app.get("/widget/{bot_id}/config")
def widget_config(bot_id: str):
    bot = _get_bot(bot_id)
    return {"name": bot.name, "welcome": f"Hi! I'm the {bot.name} assistant. How can I help?"}


@app.get("/")
def demo_page():
    html = (WIDGET_DIR / "demo.html").read_text(encoding="utf-8")
    html = html.replace("__BOT_ID__", "pizza-corner")
    return HTMLResponse(html)
