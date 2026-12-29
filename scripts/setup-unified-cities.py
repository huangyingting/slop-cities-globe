#!/usr/bin/env python3
"""
Assemble the shared engine modules (public/engine/shared/) and extract + convert
the New York (mrdoob/slop-newyork) and Barcelona (biko8/slop-barcelona) city packs
into public/cities/<city>/js/, rewriting shared imports to ../../../engine/shared/
and dynamically streaming large geodata assets from each city's live URL.
"""

import os
import re
import shutil
import ssl
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SHARED_DIR = ROOT / "engine" / "shared"
CITIES_DIR = ROOT / "cities"

CTX = ssl.create_default_context()
CTX.check_hostname = False
CTX.verify_mode = ssl.CERT_NONE
HEADERS = {"User-Agent": "Mozilla/5.0"}

# 11 city-agnostic engine modules deduplicated ONCE in public/engine/shared/
SHARED_MODULES = [
    "vehicle-physics.js",
    "touch-controls.js",
    "gamepad-controls.js",
    "audio-synthesis.js",
    "audio-events.js",
    "audio-sources.js",
    "audio-acoustics.js",
    "audio-system.js",
    "building-collision.js",
    "polygon.js",
    "random.js",
    "batching.js",
]

# Modules replaced by our single unified engine (public/engine/core/*)
REPLACED_BY_UNIFIED_ENGINE = {
    "main.js",
    "rendering.js",
    "deferred.js",
    "post-processing.js",
    "interface.js",
    "loading.js",
    "shader-warmup.js",
    "building-reflections.js",
}

NY_BASE = "https://mrdoob.github.io/slop-newyork/"
BCN_BASE = "https://biko8.github.io/slop-barcelona/"


def fetch_text(url):
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20, context=CTX) as r:
        return r.read().decode("utf-8", errors="replace")


def crawl_modules(base_url):
    html = fetch_text(base_url)
    mods = set(re.findall(r'href="\./(js/[^"]+\.js)"', html))
    mods.add("js/main.js")
    files = {}
    queue = sorted(mods)
    while queue:
        rel = queue.pop(0)
        if rel in files:
            continue
        txt = fetch_text(base_url + rel)
        files[rel] = txt
        for m in re.finditer(r'''(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"](\./[^'"]+\.js)['"]''', txt):
            nxt = os.path.normpath(os.path.join(os.path.dirname(rel), m.group(1)))
            if nxt not in files:
                queue.append(nxt)
    return files


def rewrite_shared_imports(code, shared_names):
    for name in shared_names:
        code = re.sub(
            rf"""(['"])\./{re.escape(name)}\1""",
            rf"""\1../../../engine/shared/{name}\1""",
            code,
        )
    return code


def main():
    print("Fetching New York (mrdoob/slop-newyork) modules...")
    ny_files = crawl_modules(NY_BASE)
    print(f"  Fetched {len(ny_files)} NY modules")

    print("Fetching Barcelona (biko8/slop-barcelona) modules...")
    bcn_files = crawl_modules(BCN_BASE)
    print(f"  Fetched {len(bcn_files)} BCN modules")

    # 1. Populate public/engine/shared/ from NY's r188 versions + universal scooter support
    if SHARED_DIR.exists():
        shutil.rmtree(SHARED_DIR)
    SHARED_DIR.mkdir(parents=True, exist_ok=True)

    for name in SHARED_MODULES:
        src = ny_files[f"js/{name}"]
        if name == "touch-controls.js":
            src = src.replace(
                "['person', 'car', 'cyclist', 'helicopter']",
                "['person', 'car', 'cyclist', 'scooter', 'helicopter']",
            )
        elif name == "gamepad-controls.js":
            src = src.replace(
                "const driving = mode === 'car' || mode === 'cyclist';",
                "const driving = mode === 'car' || mode === 'cyclist' || mode === 'scooter';",
            )
        elif name == "audio-system.js":
            src = src.replace(
                "const light = a.type === 'cyclist' || b.type === 'cyclist';",
                "const light = a.type === 'cyclist' || b.type === 'cyclist' || a.type === 'scooter' || b.type === 'scooter';",
            )
        (SHARED_DIR / name).write_text(src, encoding="utf-8")

    print(f"Wrote {len(SHARED_MODULES)} deduplicated shared engine modules to {SHARED_DIR}")

    # 2. Extract & convert New York city pack
    ny_out = CITIES_DIR / "new-york" / "js"
    if ny_out.exists():
        shutil.rmtree(ny_out)
    ny_out.mkdir(parents=True, exist_ok=True)

    ny_count = 0
    for rel, src in sorted(ny_files.items()):
        name = Path(rel).name
        if name in SHARED_MODULES or name in REPLACED_BY_UNIFIED_ENGINE:
            continue
        if name == "nyc-geodata.js":
            # Dynamically streamed from mrdoob/slop-newyork at runtime (bundler-opaque)
            src = (
                "// Dynamically streamed from mrdoob/slop-newyork at runtime (never bundled into static output)\n"
                "const loadRemote = new Function('u', 'return import(u)');\n"
                f"const mod = await loadRemote('{NY_BASE}js/nyc-geodata.js');\n"
                "export const GEO = mod.GEO;\n"
            )
        elif name == "building-geodata.js":
            src = src.replace(
                "new URL('./building-geodata.bin.gz', import.meta.url)",
                f"'{NY_BASE}js/building-geodata.bin.gz'",
            )
        elif name == "tree-geodata.js":
            src = src.replace(
                "new URL('./tree-geodata.bin.gz', import.meta.url)",
                f"'{NY_BASE}js/tree-geodata.bin.gz'",
            )
        else:
            src = rewrite_shared_imports(src, SHARED_MODULES)
        (ny_out / name).write_text(src, encoding="utf-8")
        ny_count += 1

    print(f"Wrote {ny_count} New York city-pack modules to {ny_out}")

    # 3. Extract & convert Barcelona city pack
    bcn_out = CITIES_DIR / "barcelona" / "js"
    if bcn_out.exists():
        shutil.rmtree(bcn_out)
    bcn_out.mkdir(parents=True, exist_ok=True)

    bcn_count = 0
    for rel, src in sorted(bcn_files.items()):
        name = Path(rel).name
        if name in SHARED_MODULES or name in REPLACED_BY_UNIFIED_ENGINE:
            continue
        if name == "bcn-geodata.js":
            src = (
                "// Dynamically streamed from biko8/slop-barcelona at runtime (never bundled into static output)\n"
                "const loadRemote = new Function('u', 'return import(u)');\n"
                f"const mod = await loadRemote('{BCN_BASE}js/bcn-geodata.js');\n"
                "export const GEO = mod.GEO;\n"
            )
        elif name == "bcn-metro.js":
            src = (
                "// Dynamically streamed from biko8/slop-barcelona at runtime (never bundled into static output)\n"
                "const loadRemote = new Function('u', 'return import(u)');\n"
                f"const mod = await loadRemote('{BCN_BASE}js/bcn-metro.js');\n"
                "export const METRO_BUILDINGS = mod.METRO_BUILDINGS;\n"
            )
        else:
            src = rewrite_shared_imports(src, SHARED_MODULES)
        (bcn_out / name).write_text(src, encoding="utf-8")
        bcn_count += 1

    print(f"Wrote {bcn_count} Barcelona city-pack modules to {bcn_out}")


if __name__ == "__main__":
    main()
