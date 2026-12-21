"""Validate the public inventory workbook and build the GitHub Pages site."""
import json
import hashlib
import math
import re
import shutil
import sys
from datetime import date, datetime
from pathlib import Path
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent
HEADERS = ("Brand / medicine", "Generic name", "Manufacturer", "Strength",
           "Form", "Quantity", "Unit", "PTR (INR)", "PTC (INR)")
KEYS = ("name", "generic", "manufacturer", "strength", "form", "quantity",
        "unit", "ptr", "ptc")


def fail(message):
    raise ValueError(message)


def cell_value(cell):
    if cell.data_type in ("f", "e"):
        fail(f"{cell.parent.title}!{cell.coordinate}: formulas and Excel errors are not allowed.")
    value = cell.value
    return value.strip() if isinstance(value, str) else value


def empty(value):
    return value is None or value == ""


def number(value, label):
    if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value) or value < 0:
        fail(f"{label}: enter a nonnegative numeric value.")
    return value


def read_stock(source, hospital=False):
    if source.stat().st_size > 10_000_000:
        fail("Workbook exceeds the 10 MB limit.")
    book = load_workbook(source, read_only=True, data_only=False)
    try:
        details, stock = book["Stock Details"], book["Stock"]
        raw_date = cell_value(details["C5"])
        mode = str(cell_value(details["C6"])).lower()
        if mode not in ("pending", "publish"):
            fail("Stock Details!C6: enter Pending or Publish.")
        if stock.max_row and stock.max_row > 20005:
            fail("Workbook exceeds 20,000 stock records.")
        if stock.max_column and stock.max_column > 40:
            fail("Workbook exceeds the maximum 40 columns.")
        known = dict(zip(HEADERS, KEYS))
        aliases = {"Medicine name": "name", "Brand": "name", "Medicine": "name",
                   "PTR": "ptr", "PTC": "ptc"}
        known.update(aliases)
        header_cells = next(stock.iter_rows(min_row=5, max_row=5, min_col=2))
        columns = []
        seen = set()
        for i, cell in enumerate(header_cells):
            label = cell_value(cell)
            if empty(label):
                continue
            if not isinstance(label, str) or label not in known:
                fail(f"Stock row 5: unsupported public column {label!r}. Use original template headings.")
            key = known[label]
            if key in seen:
                fail(f"Stock row 5: duplicate column {label!r}.")
            seen.add(key)
            columns.append((i, key, label))
        required = {"name"} | ({"generic", "manufacturer", "ptr", "ptc"} if hospital else set())
        if mode == "publish" and not required <= seen:
            fail("Missing required columns: " + ", ".join(sorted(required - seen)))
        records = []
        populated = set()
        for row_no, cells in enumerate(stock.iter_rows(min_row=6, min_col=2), 6):
            values = [cell_value(c) for c in cells]
            if all(empty(v) for v in values):
                continue
            used = {i for i, _, _ in columns}
            if any(not empty(v) and i not in used for i, v in enumerate(values)):
                fail(f"Stock row {row_no}: data beneath an empty header.")
            record = {}
            for i, key, label in columns:
                value = values[i] if i < len(values) else None
                if empty(value):
                    if key in required:
                        fail(f"Stock row {row_no}: {label} is required.")
                    continue
                if key in ("quantity", "ptr", "ptc"):
                    value = number(value, f"Stock row {row_no}: {label}")
                elif not isinstance(value, str):
                    fail(f"Stock row {row_no}: {label} must be text.")
                record[key] = value
                populated.add(key)
            records.append(record)
        if mode == "pending":
            if records or not empty(raw_date):
                fail("Pending mode requires a blank date and no records; use Publish for actual stock.")
            return None, [], []
        if not records:
            fail("Publish requires at least one medicine.")
        if isinstance(raw_date, datetime):
            verified = raw_date.date()
        elif isinstance(raw_date, date):
            verified = raw_date
        else:
            try:
                verified = date.fromisoformat(str(raw_date))
            except ValueError:
                fail("Stock Details!C5: enter a valid verification date (YYYY-MM-DD).")
        from zoneinfo import ZoneInfo
        if verified > datetime.now(ZoneInfo("Asia/Kolkata")).date():
            fail("Verification date cannot be in the future.")
        public_columns = [{"key": key, "label": label}
                          for _, key, label in columns if key in populated]
        return verified.isoformat(), records, public_columns
    finally:
        book.close()


def main():
    source_js = (ROOT / "data.js").read_text(encoding="utf-8")
    # Ignore explanatory comment lines when checking the pharmacy type.
    config_js = "\n".join(line for line in source_js.splitlines() if not line.lstrip().startswith("//"))
    hospital = bool(re.search(r"""pharmacyType\s*:\s*["']hospital["']""", config_js))
    updated, records, columns = read_stock(ROOT / "medicine-stock.xlsx", hospital)
    target = ROOT / "dist"
    if target.exists():
        shutil.rmtree(target)
    target.mkdir()
    for path in ROOT.iterdir():
        if path.is_file() and path.suffix.lower() in {".html", ".js", ".css", ".png", ".webp", ".jpg", ".jpeg", ".svg", ".ico", ".woff", ".woff2"}:
            shutil.copy2(path, target / path.name)
    for dirname in ("assets", "images", "fonts"):
        if (ROOT / dirname).is_dir():
            shutil.copytree(ROOT / dirname, target / dirname)
    if updated:
        with (target / "data.js").open("a", encoding="utf-8") as out:
            out.write("\n// Generated from verified medicine-stock.xlsx by GitHub Actions.\n")
            out.write("window.PHARMACY_DATA.stock = " + json.dumps(records, ensure_ascii=True, allow_nan=False) + ";\n")
            out.write("window.PHARMACY_DATA.stockColumns = " + json.dumps(columns, ensure_ascii=True) + ";\n")
            out.write("window.PHARMACY_DATA.lastUpdated = " + json.dumps(updated) + ";\n")
    # Content-addressed assets prevent browsers from using obsolete inventory.
    # The public index URL and static QR image remain unchanged.
    index = target / "index.html"
    html = index.read_text(encoding="utf-8")
    for name in ("data.js", "app.js", "styles.css"):
        asset = target / name
        digest = hashlib.sha256(asset.read_bytes()).hexdigest()[:16]
        versioned = f"{asset.stem}.{digest}{asset.suffix}"
        shutil.copy2(asset, target / versioned)
        html = html.replace(f'"{name}"', f'"{versioned}"')
    index.write_text(html, encoding="utf-8")
    print(f"Validated {len(records)} records; verification date: {updated or 'pending'}. Site built in dist/.")


if __name__ == "__main__":
    try:
        main()
    except Exception as exc:
        print(f"Stock validation failed: {exc}", file=sys.stderr)
        sys.exit(1)

