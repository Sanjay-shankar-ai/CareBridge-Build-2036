import re
import shutil
import subprocess
import sys
from pathlib import Path
import pymupdf as fitz  # PyMuPDF

PDF_PATH = Path(__file__).resolve().parent.parent / "out" / "carebridge-pitch-deck.pdf"
OUT_TXT = Path(__file__).resolve().parent.parent / "out" / "extracted-text.txt"

if not PDF_PATH.exists():
    print(f"[verify-pdf-text] Missing PDF: {PDF_PATH}", file=sys.stderr)
    sys.exit(1)

pdftotext_bin = shutil.which("pdftotext")
extracted_via = "PyMuPDF (pymupdf)"
raw_text = ""

if pdftotext_bin:
    res = subprocess.run(
        [pdftotext_bin, "-enc", "UTF-8", str(PDF_PATH), "-"],
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    )
    raw_text = res.stdout
    extracted_via = f"pdftotext ({pdftotext_bin})"

doc = fitz.open(PDF_PATH)
meta = doc.metadata or {}
pages_text = []
wide_gap_hits = []
line_hyphen_hits = []
ligature_hits = []

for i, page in enumerate(doc, start=1):
    txt = page.get_text("text", sort=False).strip()
    pages_text.append(txt)

    # Check for compound words split at line-end hyphens
    for ln in txt.splitlines():
        if ln.rstrip().endswith("-"):
            line_hyphen_hits.append((i, ln.strip()))

    # Check for wide intra-word glyph gaps (>= 0.095 * fontSize) and ligature codepoints
    raw_dict = page.get_text("rawdict")
    for blk in raw_dict.get("blocks", []):
        for line in blk.get("lines", []):
            for span in line.get("spans", []):
                chars = span.get("chars", [])
                fs = span.get("size", 12)
                for a, b in zip(chars, chars[1:]):
                    if a["c"].strip() and b["c"].strip():
                        gap = b["bbox"][0] - a["bbox"][2]
                        if gap > fs * 0.095:
                            wide_gap_hits.append(
                                (i, a["c"] + b["c"], round(gap / fs, 3), "".join(c["c"] for c in chars)[:40])
                            )
                            break
                for ch in chars:
                    cp = ord(ch["c"])
                    if 0xFB00 <= cp <= 0xFB06:
                        ligature_hits.append((i, hex(cp)))

if not raw_text:
    raw_text = "\n\n\f\n\n".join(pages_text)

OUT_TXT.write_text(raw_text, encoding="utf-8")

print(f"[verify-pdf-text] Extractor: {extracted_via}")
print(f"[verify-pdf-text] Pages: {len(doc)} | Size: {PDF_PATH.stat().st_size / (1024 * 1024):.2f} MB")
print(f"[verify-pdf-text] Metadata Title:  {meta.get('title')!r}")
print(f"[verify-pdf-text] Metadata Author: {meta.get('author')!r}")

errors = []
if len(doc) != 11:
    errors.append(f"Expected 11 pages, got {len(doc)}")
if meta.get("title") != "CareBridge · Ai_Mavericks":
    errors.append(f"Unexpected PDF title metadata: {meta.get('title')!r}")
if meta.get("author") != "CareBridge · Ai_Mavericks":
    errors.append(f"Unexpected PDF author metadata: {meta.get('author')!r}")

# Check required section order across extracted pages
required_order = [
    ("SECTION 1 · PROBLEM AND SOLUTION", 3),
    ("SECTION 2 · WHO IT IS FOR", 5),
    ("SECTION 3 · WHAT IT DEPENDS ON", 7),
    ("SECTION 4 · LAUNCH PLAN", 9),
]
for heading, page_num in required_order:
    if heading not in pages_text[page_num - 1].upper():
        errors.append(f"Missing heading '{heading}' on page {page_num}")

# Check Tamil, Hindi, Telugu scripts extracted in exact logical Unicode order
for label, sample in [("Tamil", "தமிழ்"), ("Hindi", "हिन्दी"), ("Telugu", "తెలుగు")]:
    if sample not in raw_text:
        errors.append(f"{label} sample '{sample}' missing or garbled in extracted PDF text")

if "\ufffd" in raw_text:
    errors.append("Found Unicode replacement character (U+FFFD) in extracted text")

# Check zero bracketed placeholders remain in exported PDF
bracket_placeholders = re.findall(r"\[[A-Za-z][^\]\n]{1,60}\]", raw_text)
if bracket_placeholders:
    errors.append(f"Remaining bracketed placeholders in PDF: {bracket_placeholders}")

if wide_gap_hits:
    errors.append(f"Wide character-spacing gaps risking pdftotext word splits: {wide_gap_hits[:5]}")

if line_hyphen_hits:
    errors.append(f"Line-end hyphen splits in text layer: {line_hyphen_hits}")

if ligature_hits:
    errors.append(f"Non-standard ligature codepoints: {ligature_hits[:5]}")

for idx, txt in enumerate(pages_text, start=1):
    lines = [ln.strip() for ln in txt.splitlines() if ln.strip()]
    word_count = len(txt.split())
    first_two = " | ".join(lines[:2]) if lines else "(empty)"
    print(f"  Page {idx:02d}: {word_count:3d} words | starts: {first_two[:92]}")
    if word_count < 15:
        errors.append(f"Page {idx} extracted too few words ({word_count})")

if errors:
    print("\n[verify-pdf-text] FAILED:", file=sys.stderr)
    for e in errors:
        print(f"  - {e}", file=sys.stderr)
    sys.exit(1)

print(
    f"\n[verify-pdf-text] PASSED (0 placeholders, 0 wide-gap splits, 0 broken hyphens, 0 ligature glitches)!"
)
