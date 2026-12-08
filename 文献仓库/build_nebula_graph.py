#!/usr/bin/env python3
"""Assemble the standalone NEBULA knowledge graph HTML.

Reads the existing node data, local D3 build, Nebula template and renderer,
then writes 文献仓库/知识图谱.html and the repository-root index.html.
No node or relation data is modified.
"""

from __future__ import annotations

import json
from pathlib import Path

BASE = Path(__file__).resolve().parent
TEMPLATE = BASE / "kg-nebula-template.html"
RENDERER = BASE / "kg-nebula.js"
DATA = BASE / "kg15-data.json"
D3 = (
    BASE.parent
    / "COPYS"
    / "knowledge-distillation-workflow"
    / "05-outputs"
    / "vendor"
    / "d3.v7.9.0.min.js"
)
OUT = BASE / "知识图谱.html"
ROOT_INDEX = BASE.parent / "index.html"


def main() -> None:
    template = TEMPLATE.read_text(encoding="utf-8-sig")
    renderer = RENDERER.read_text(encoding="utf-8-sig")
    data = json.loads(DATA.read_text(encoding="utf-8-sig"))
    payload = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    renderer = renderer.replace("__KG_DATA__", payload)
    d3 = D3.read_text(encoding="utf-8-sig")
    scripts = d3 + "\n</script>\n<script>\n" + renderer
    html = template.replace("__KG_SCRIPT__", scripts)
    OUT.write_text(html, encoding="utf-8", newline="\n")
    ROOT_INDEX.write_text(html, encoding="utf-8", newline="\n")
    print(f"Wrote {OUT} and {ROOT_INDEX} with {len(data)} source records (view selection runs in the page)")


if __name__ == "__main__":
    main()
