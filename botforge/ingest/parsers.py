"""Source parsing: files -> clean text / structured menu items."""

from __future__ import annotations

from pathlib import Path

from pydantic import BaseModel


class MenuItem(BaseModel):
    name: str
    price: str | None = None
    category: str | None = None
    description: str | None = None


SUPPORTED_EXTENSIONS = {".md", ".txt", ".docx", ".html", ".htm", ".json", ".csv"}


def parse_document(path: Path) -> str:
    """Any non-menu file (FAQ, docs, policies) -> markdown text via MarkItDown."""
    from markitdown import MarkItDown

    result = MarkItDown().convert(str(path))
    return result.text_content.strip()


def parse_menu_pdf(path: Path) -> list[MenuItem]:
    """Menu PDF -> per-item records via pdfplumber tables, with prose-line fallback.

    A table row is never split: each row becomes exactly one MenuItem.
    """
    import pdfplumber

    items: list[MenuItem] = []
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            tables = page.extract_tables()
            if tables:
                category = None
                for table in tables:
                    for row in table:
                        item = _row_to_item(row, category)
                        if item is None:
                            continue
                        if item.price is None and item.description is None:
                            category = item.name
                            continue
                        item.category = item.category or category
                        items.append(item)
            else:
                items.extend(_lines_to_items(page.extract_text() or ""))
    return _dedupe(items)


def _row_to_item(row: list[str | None] | None, category: str | None) -> MenuItem | None:
    if not row:
        return None
    cells = [(c or "").strip() for c in row]
    cells = [c for c in cells if c]
    if not cells:
        return None
    name = cells[0]
    if _looks_like_header(name):
        return None
    price = next((c for c in cells[1:] if _looks_like_price(c)), None)
    description = next((c for c in cells[1:] if c != price and not _looks_like_price(c)), None)
    if price is None and description is None and len(name) < 4:
        return None
    return MenuItem(name=name, price=price, category=category, description=description)


def _lines_to_items(text: str) -> list[MenuItem]:
    items: list[MenuItem] = []
    category = None
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line or _is_junk_line(line):
            continue
        if line.isupper() and len(line) < 40 and not _looks_like_price(line):
            category = line
            continue
        # standalone price line ("Rs. 199") attaches to the previous item
        if _looks_like_price(line) and items:
            items[-1].price = _normalize_price(line)
            continue
        words = line.rsplit(" ", 1)
        if len(words) == 2 and _looks_like_price(words[1]):
            items.append(MenuItem(name=words[0], price=words[1], category=category))
            continue
        # comma-containing or long lines are usually descriptions of the previous item
        if items and items[-1].description is None and _looks_like_description(line):
            items[-1].description = line
            continue
        if len(line) < 3:
            continue
        items.append(MenuItem(name=line, price=None, category=category))
    return items


def _looks_like_description(line: str) -> bool:
    return "," in line or len(line.split()) > 4


def _is_junk_line(line: str) -> bool:
    lowered = line.lower()
    return (
        lowered.startswith(("page ", "www.", "http"))
        or lowered.endswith(("- menu", "menu"))
        and len(lowered) < 30
        or lowered in {"rs.", "price", "₹"}
    )


def _normalize_price(text: str) -> str:
    digits = "".join(ch for ch in text if ch.isdigit() or ch == ".")
    return digits or text


def _looks_like_price(text: str) -> bool:
    cleaned = text.replace(",", "").replace("₹", "").replace("rs", "").replace("Rs.", "").strip()
    cleaned = cleaned.rstrip("/*-")
    if not cleaned:
        return False
    try:
        float(cleaned)
        return True
    except ValueError:
        return False


def _looks_like_header(text: str) -> bool:
    lowered = text.lower()
    return lowered in {"item", "items", "name", "price", "menu", "dish", "description"} or lowered.startswith(
        ("item name", "sr.", "sr no", "s.no")
    )


def _dedupe(items: list[MenuItem]) -> list[MenuItem]:
    seen: set[tuple[str, str | None]] = set()
    out: list[MenuItem] = []
    for item in items:
        key = (item.name.lower(), item.price)
        if key in seen:
            continue
        seen.add(key)
        out.append(item)
    return out
