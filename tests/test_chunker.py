from botforge.ingest.chunker import chunk_faq, chunk_menu, chunk_prose
from botforge.ingest.parsers import MenuItem

FAQ_TEXT = """**Q: Do you offer home delivery?**
A: Yes, we deliver within 5 km through Swiggy and Zomato.

**Q: What are your opening hours?**
A: We are open from 11 AM to 11 PM, all days.
"""


def test_faq_pairs_stay_whole():
    chunks = chunk_faq(FAQ_TEXT, source="faq.md")
    assert len(chunks) == 2
    assert all("delivery" in chunks[0].text.lower() for _ in [0])
    assert "swiggy" in chunks[0].text.lower()
    assert "11 am" in chunks[1].text.lower()
    # each chunk contains both its question and its full answer
    assert "Do you offer home delivery?" in chunks[0].text
    assert "opening hours" in chunks[1].text.lower() or "What are your opening hours?" in chunks[1].text


def test_faq_questions_never_merged():
    chunks = chunk_faq(FAQ_TEXT)
    texts = [c.text for c in chunks]
    assert not any("opening hours" in t and "home delivery" in t for t in texts)


MENU_ITEMS = [
    MenuItem(name="Butter Chicken", price="320", category="Main Course", description="Rich tomato gravy"),
    MenuItem(name="Paneer Tikka", price="250", category="Starters", description=None),
    MenuItem(name="Garlic Naan", price="60", category="Breads", description=None),
]


def test_menu_one_chunk_per_item():
    chunks = chunk_menu(MENU_ITEMS, source="menu.pdf")
    assert len(chunks) == 3
    assert all(c.metadata["kind"] == "menu_item" for c in chunks)
    butter = chunks[0]
    assert butter.metadata["name"] == "Butter Chicken"
    assert butter.metadata["price"] == "320"
    assert "320" in butter.text


def test_menu_item_text_never_contains_other_items():
    chunks = chunk_menu(MENU_ITEMS)
    assert "Paneer" not in chunks[0].text
    assert "Butter" not in chunks[1].text


LONG_TEXT = " ".join(f"word{i}" for i in range(1000))


def test_prose_window_covers_all_words():
    chunks = chunk_prose(LONG_TEXT)
    joined = " ".join(c.text for c in chunks)
    assert "word0" in joined
    assert "word999" in joined
    assert len(chunks) > 1


def test_prose_overlap_exists():
    chunks = chunk_prose(LONG_TEXT)
    first, second = chunks[0], chunks[1]
    first_tail = set(first.text.split()[-60:])
    second_head = set(second.text.split()[:60])
    assert first_tail & second_head, "expected overlapping content between consecutive prose chunks"
