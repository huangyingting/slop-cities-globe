#!/usr/bin/env python3
"""
Refresh the New York city pack from mrdoob/slop-newyork (MIT) at a pinned commit.

Only New York's own streets, landmarks and surveys are synced. Its vehicles, people, traffic, facades and other models
live in engine/city/, the render pipeline in engine/render/ and the input, audio and physics modules in engine/shared/,
where cities share them; those, the other cities and New York's buildings, cameras, lighting presets and map are maintained in
this repository.
"""

import re
import urllib.request
from pathlib import Path

COMMIT = "334e6dfaddce475c1953e733bfde14368f137424"
RAW = "https://raw.githubusercontent.com/mrdoob/slop-newyork/{}/js/"
DATA_COMMIT = "a9a0f70cb16d3cb45cd9016ff5ee25b971ba2b76"  # the last with its data in this format
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "cities" / "new-york" / "js"
DATA = ROOT / "public" / "data" / "new-york"

MODULES = """
billboard-ads billboards boroughs building-geodata city-config city-grid landmarks street-details
street-props subway-entrances subway-geodata tree-geodata tree-placements
""".split()

SHARED = {
    "render": ["city-light", "street-light", "soft-shadows", "scene-culling", "occlusion-culling"],
    "city": ["building-details", "building-footprints", "fire-escapes", "road-paint", "storefront-details", "tsl-materials"],
    "shared": ["vehicle-physics", "building-collision", "polygon", "random", "batching", "trees"],
}


def fetch(name, commit=COMMIT):
    with urllib.request.urlopen(RAW.format(commit) + name, timeout=60) as response:
        return response.read()


def convert(name, code):
    for folder, modules in SHARED.items():
        for module in modules:
            code = re.sub(rf"(['\"])\./{module}\.js\1", rf"\1../../../engine/{folder}/{module}.js\1", code)
    return re.sub(r"new URL\('\./([\w-]+\.bin\.gz)', import\.meta\.url\)", r"`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/data/new-york/\1`", code)


def main():
    for module in MODULES:
        (OUT / f"{module}.js").write_text(convert(module, fetch(f"{module}.js").decode("utf-8")), encoding="utf-8")
    (OUT / "nyc-geodata.js").write_bytes(fetch("nyc-geodata.js", DATA_COMMIT))
    DATA.mkdir(parents=True, exist_ok=True)
    for name in ("building-geodata.bin.gz", "tree-geodata.bin.gz"):
        (DATA / name).write_bytes(fetch(name, DATA_COMMIT))
    print(f"Synced {len(MODULES)} New York modules from {COMMIT[:7]}")


if __name__ == "__main__":
    main()
