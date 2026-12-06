"""Generate the example pizza-corner menu PDF. Run once: python scripts/make_example_menu.py"""

import sys
from pathlib import Path

from fpdf import FPDF

MENU = [
    ("PIZZAS", None),
    ("Margherita", "Classic tomato sauce, mozzarella, fresh basil"),
    ("Farmhouse", "Onion, capsicum, tomato, grilled mushroom"),
    ("Peppy Paneer", "Paneer, crisp capsicum, spicy red paprika"),
    ("Chicken Tikka Pizza", "Tandoori chicken tikka, onion, coriander"),
    ("Meat Overload", "Chicken sausage, pepperoni, chicken tikka"),
    ("SIDES", None),
    ("Garlic Breadsticks", "Baked with butter and herbs"),
    ("Cheesy Dip", "Creamy cheese dip, 100g"),
    ("Choco Lava Cake", "Molten chocolate center"),
    ("BEVERAGES", None),
    ("Coke (500ml)", "Chilled soft drink"),
    ("Iced Lemon Tea", "House-brewed, lightly sweetened"),
]

PRICES = {
    "Margherita": 199,
    "Farmhouse": 349,
    "Peppy Paneer": 329,
    "Chicken Tikka Pizza": 389,
    "Meat Overload": 429,
    "Garlic Breadsticks": 129,
    "Cheesy Dip": 79,
    "Choco Lava Cake": 99,
    "Coke (500ml)": 45,
    "Iced Lemon Tea": 89,
}


def main() -> None:
    out_dir = Path(__file__).resolve().parents[1] / "examples" / "pizza-corner"
    out_dir.mkdir(parents=True, exist_ok=True)
    pdf = FPDF()
    pdf.add_page()
    pdf.set_font("Helvetica", "B", 20)
    pdf.cell(0, 12, "Pizza Corner - Menu", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(4)
    pdf.set_font("Helvetica", "", 11)
    with pdf.table(col_widths=(55, 100, 35), text_align="LEFT") as table:
        head = table.row()
        head.cell("Item")
        head.cell("Description")
        head.cell("Price")
        for name, description in MENU:
            if description is None:
                row = table.row()
                row.cell(name.upper())
                row.cell("")
                row.cell("")
                continue
            row = table.row()
            row.cell(name)
            row.cell(description)
            row.cell(f"Rs. {PRICES[name]}")
    out = out_dir / "menu.pdf"
    pdf.output(str(out))
    print(f"wrote {out}")


if __name__ == "__main__":
    sys.exit(main())
