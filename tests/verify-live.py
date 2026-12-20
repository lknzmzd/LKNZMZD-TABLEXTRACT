"""Reconstruct the expected table from visible Chrome cell text and span metadata.
Read every downloaded format with independent Python readers, never with the add-on.
"""
import csv
import json
import sys
import re
import io
import zipfile
from pathlib import Path
from openpyxl import load_workbook
from openpyxl.utils import get_column_letter

base = Path(sys.argv[1])
meta = json.loads((base / "source.json").read_text(encoding="utf-8"))
cells = meta["source"]
h, w = meta["headers"], meta["width"]
grid = [[None] * w for _ in cells]
flat = [[None] * w for _ in cells]
merges = set()


def address(row, col):
    return f"{get_column_letter(col + 1)}{row + 1}"


for y, row in enumerate(cells):
    x = 0
    for cell in row:
        while flat[y][x] is not None:
            x += 1
        height, width = cell["span"]
        value = cell["text"]
        if cell["image"]:
            # The flag icon on Wikipedia has no displayed text. Omit outer
            # whitespace left by the removed image, without changing line breaks.
            value = value.strip()
        grid[y][x] = value
        if width * height > 1:
            merges.add(address(y, x) + ":" + address(y + height - 1, x + width - 1))
        for i in range(y, y + height):
            for j in range(x, x + width):
                assert flat[i][j] is None
                flat[i][j] = value
        x += width
assert all(None not in row for row in flat)


def compare(label, actual, expected):
    assert len(actual) == len(expected), (label, "row count", len(actual), len(expected))
    for r, (a, b) in enumerate(zip(actual, expected)):
        assert len(a) == len(b), (label, "row width", r + 1)
        for c, (v, ref) in enumerate(zip(a, b)):
            assert v == ref, (label, address(r, c), repr(v)[:90], repr(ref)[:90])


def as_text(value):
    # The chosen sites use no dangerous values. Account for text-export
    # apostrophes if a registry or article gets updated.
    if re.fullmatch(r"-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?", value):
        return value
    return "'" + value if re.match(r"^\s*[+=@＝＋＠－-]", value) else value


checks = [("export.csv", ","), ("export.tsv", "\t")]
if meta["id"] == "mars":
    checks.append(("semicolon.csv", ";"))
for ext, delimiter in checks:
    raw = (base / ext).read_bytes()
    assert raw.startswith(b"\xef\xbb\xbf") and raw.endswith(b"\r\n")
    data = list(csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline=""),
                           delimiter=delimiter, strict=True))
    compare(ext, data, [[as_text(v) for v in row] for row in flat])

if meta["id"] == "mars":
    with (base / "range.csv").open(encoding="utf-8-sig", newline="") as selected:
        compare("range with two headers", list(csv.reader(selected, delimiter=";", strict=True)),
                [[as_text(v) for v in row] for row in flat[:h] + [flat[h + 1]]])

book_path = base / "export.xlsx"
with zipfile.ZipFile(book_path) as z:
    assert z.testzip() is None
book = load_workbook(book_path)
assert len(book.worksheets) == 1
sheet = book.active
assert (sheet.max_row, sheet.max_column) == (len(flat), w)
assert not any(c.data_type == "f" for row in sheet for c in row)
compare("xlsx", [["" if x is None else str(x) for x in row] for row in sheet.values],
        [[v or "" for v in row] for row in grid])
assert {str(r) for r in sheet.merged_cells.ranges} == merges
assert sheet.freeze_panes == "A" + str(h + 1), ("frozen header", sheet.freeze_panes, h)
book.close()
if meta["id"] == "sort":
    with (base / 'selection.csv').open(encoding='utf-8-sig', newline='') as selected:
        compare('custom export', list(csv.reader(selected, strict=True)),
                [row[:2] + row[3:] for row in flat[:2]])
    combined = load_workbook(base / "multi.xlsx")
    assert len(combined.worksheets) == 2
    assert meta["additional"] != flat
    for tab, expected in zip(combined.worksheets, [flat, meta["additional"]]):
        assert tab.freeze_panes == "A2"
        compare(tab.title, [["" if x is None else str(x) for x in row] for row in tab.values], expected)
    combined.close()

names = []
for c in range(w):
    parts = []
    for line in flat[:h]:
        name = line[c].strip()
        if name and (not parts or parts[-1] != name):
            parts.append(name)
    name = " / ".join(parts) or f"Column {c + 1}"
    candidate = name
    suffix = 2
    while candidate in names:
        candidate = f"{name} ({suffix})"
        suffix += 1
    names.append(candidate)
records = json.loads((base / "export.json").read_text(encoding="utf-8"))
assert len(records) == len(flat) - h, ("record count", len(records), len(flat) - h)
assert all(isinstance(obj, dict) and set(obj) == set(names) for obj in records)
compare("json", [[obj[key] for key in names] for obj in records], flat[h:])
if merges:
    structured = json.loads((base / "grid.json").read_text(encoding="utf-8"))
    assert structured["headerRows"] == h and structured["columns"] == w
    assert set(structured["merges"]) == merges
    compare("grid", structured["rows"], grid)

print(json.dumps(dict(rows=len(flat)-h, columns=w, headers=h, merges=sorted(merges))))
