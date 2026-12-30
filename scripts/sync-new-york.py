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

COMMIT = "142c0fb305893d5e9b3912eb1c397fbdb2d558fb"
RAW = f"https://raw.githubusercontent.com/mrdoob/slop-newyork/{COMMIT}/js/"
GEODATA = "https://mrdoob.github.io/slop-newyork/js/"
OUT = Path(__file__).resolve().parent.parent / "cities" / "new-york" / "js"

MODULES = """
billboard-ads billboards boroughs building-geodata city-config city-grid landmarks street-details
street-props subway-entrances subway-geodata tree-geodata tree-placements
""".split()

SHARED = {
    "render": ["city-light", "street-light", "soft-shadows", "scene-culling", "occlusion-culling"],
    "city": ["building-details", "building-footprints", "fire-escapes", "road-paint", "storefront-details", "tsl-materials"],
    "shared": ["vehicle-physics", "building-collision", "polygon", "random", "batching", "trees"],
}


def fetch(name):
    with urllib.request.urlopen(RAW + name, timeout=30) as response:
        return response.read().decode("utf-8")


def convert(name, code):
    for folder, modules in SHARED.items():
        for module in modules:
            code = re.sub(rf"(['\"])\./{module}\.js\1", rf"\1../../../engine/{folder}/{module}.js\1", code)
    code = code.replace("createTreeField(scene, ", "createTreeField(createTreeMaterial, ")
    if name == "street-details":
        code = code.replace("createTreeGrateMaterial,", "createTreeGrateMaterial, createTreeMaterial,", 1)
    # The compressed surveys stream from the city's own site at runtime
    return re.sub(r"new URL\('\./([\w-]+\.bin\.gz)', import\.meta\.url\)", rf"'{GEODATA}\1'", code)


def main():
    for module in MODULES:
        (OUT / f"{module}.js").write_text(convert(module, fetch(f"{module}.js")), encoding="utf-8")
    print(f"Synced {len(MODULES)} New York modules from {COMMIT[:7]}")


if __name__ == "__main__":
    main()
