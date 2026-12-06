"""URL fetching: download a page and extract clean main text."""

from __future__ import annotations

import httpx
from bs4 import BeautifulSoup

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) BotForge/0.1 (+https://github.com/)"
}


def fetch_url(url: str) -> str:
    """Fetch a page and return its cleaned text content."""
    response = httpx.get(url, headers=HEADERS, follow_redirects=True, timeout=30)
    response.raise_for_status()
    soup = BeautifulSoup(response.text, "html.parser")
    for tag in soup(["script", "style", "nav", "footer", "header", "noscript", "iframe"]):
        tag.decompose()
    title = soup.title.get_text(strip=True) if soup.title else ""
    text = soup.get_text(separator="\n")
    lines = [line.strip() for line in text.splitlines()]
    text = "\n".join(line for line in lines if line)
    return f"# {title}\n\n{text}" if title else text
