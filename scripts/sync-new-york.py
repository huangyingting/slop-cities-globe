#!/usr/bin/env python3
"""
Refresh the New York city pack from mrdoob/slop-newyork (MIT) at a pinned commit.

Only New York's own models, streets and traffic are synced. The render pipeline it was written for lives in
engine/render/ and the input, audio and physics modules in engine/shared/, where every city shares them; those, the
Barcelona pack and New York's lighting presets and map are maintained in this repository.
"""

import re
import urllib.request
from pathlib import Path

COMMIT = "142c0fb305893d5e9b3912eb1c397fbdb2d558fb"
RAW = f"https://raw.githubusercontent.com/mrdoob/slop-newyork/{COMMIT}/js/"
GEODATA = "https://mrdoob.github.io/slop-newyork/js/"
OUT = Path(__file__).resolve().parent.parent / "cities" / "new-york" / "js"

MODULES = """
bicycle billboard-ads billboards boroughs building-details building-footprints building-geodata buildings bus cameras
cars city-config city-grid controllers fire-escapes helicopter landmarks pedestrian-routes pedestrian-system
pedestrians ragdoll road-network road-paint storefront-details street-details street-props subway-entrances
subway-geodata traffic tree-geodata tree-placements tsl-materials vehicle-lights vehicles
""".split()

SHARED = {
    "render": ["city-light", "street-light", "soft-shadows", "scene-culling", "occlusion-culling"],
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
