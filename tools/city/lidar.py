#!/usr/bin/env python3
"""Measures every building of OpenStreetMap in a surface and a terrain model: writes <data>/<city>/measured.json, the heights by
OpenStreetMap's ids. For London, from the Environment Agency's LIDAR Composite, 1 m (Open Government Licence v3.0), as downloaded
from https://environment.data.gov.uk/survey:

    pip install rasterio pyproj shapely
    python3 tools/city/lidar.py london <folder with the zipped tiles> --surface dsm --terrain dtm --crs 27700

`--surface` & `--terrain` are what the names of the tiles of each contain."""
import argparse, glob, json, os, zipfile
import numpy as np
import rasterio
from rasterio.features import geometry_mask
from rasterio.merge import merge
from pyproj import Transformer
from shapely.geometry import Polygon

parser = argparse.ArgumentParser()
parser.add_argument('city')
parser.add_argument('folder')
parser.add_argument('--surface', required=True)
parser.add_argument('--terrain', required=True)
parser.add_argument('--crs', type=int, required=True)
args = parser.parse_args()
data = os.path.join(os.environ.get('GEO_DATA') or os.path.join(os.path.dirname(__file__), 'data'), args.city)
elements = json.load(open(os.path.join(data, 'osm_buildings.json')))['elements']
project = Transformer.from_crs(4326, args.crs, always_xy=True).transform


def shape_of(e):
    ring = lambda way: [project(p['lon'], p['lat']) for p in way]
    if e['type'] == 'way':
        return Polygon(ring(e['geometry'])) if len(e.get('geometry') or []) > 3 else None
    outer = [ring(m['geometry']) for m in e.get('members', []) if m.get('role') != 'inner' and len(m.get('geometry') or []) > 3]
    inner = [ring(m['geometry']) for m in e.get('members', []) if m.get('role') == 'inner' and len(m.get('geometry') or []) > 3]
    return Polygon(max(outer, key=lambda r: Polygon(r).area), inner) if outer and outer[0][0] == outer[0][-1] else None


shapes = {}
for e in elements:
    tags = e.get('tags') or {}
    if not (tags.get('building') or tags.get('building:part')):
        continue
    shape = shape_of(e)
    if shape is not None and shape.is_valid and shape.area > 12:
        shapes[e['type'][0] + str(e['id'])] = (shape, tags)
bounds = np.array([s.bounds for s, _ in shapes.values()])
box = (*np.floor(bounds[:, :2].min(0) - 5), *np.ceil(bounds[:, 2:].max(0) + 5))


def model(kind):
    files = []
    for path in glob.glob(os.path.join(args.folder, f'*{kind}*.zip')):
        files += [f'/vsizip/{path}/{name}' for name in zipfile.ZipFile(path).namelist() if name.lower().endswith('.tif')]
    grid, transform = merge([rasterio.open(f) for f in files], bounds=box, res=1, nodata=-9999)
    return np.where(grid[0] < -500, np.nan, grid[0]), transform


surface, transform = model(args.surface)
terrain, _ = model(args.terrain)
above = surface - terrain
out = {}
for key, (shape, tags) in shapes.items():
    # Clear of its edges, where the walls and the street mix in, and of the trees that lean over it
    for inset in (1.5, 0.7, 0):
        core = shape.buffer(-inset)
        if not core.is_empty and core.area > 8:
            break
    x0, y0, x1, y1 = core.bounds
    c0, r0 = (int(v) for v in ~transform * (x0, y1))
    c1, r1 = (int(v) + 1 for v in ~transform * (x1, y0))
    window = above[max(0, r0):r1, max(0, c0):c1]
    if not window.size:
        continue
    inside = ~geometry_mask([core], window.shape, transform * rasterio.Affine.translation(max(0, c0), max(0, r0)))
    values = window[inside]
    values = values[np.isfinite(values)]
    if values.size < 6 or values.size < inside.sum() * 0.6:
        continue
    height = float(np.percentile(values, 80))
    if height > 2.2:
        out[key] = round(height, 1)
json.dump(out, open(os.path.join(data, 'measured.json'), 'w'))
print(f'[{args.city}] {len(out)} of {len(shapes)} buildings and parts measured')

for name, tag, scale in (('height', 'height', 1), ('levels', 'building:levels', 3.2)):
    pairs = []
    for key, (_, tags) in shapes.items():
        try:
            value = float(tags.get(tag, '').split()[0]) * scale
        except (ValueError, IndexError):
            continue
        if value > 0 and key in out and not tags.get('min_height') and (name == 'height' or 'height' not in tags):
            pairs.append((value, out[key]))
    for low, high in ((0, 12), (12, 30), (30, 60), (60, 1000), (0, 1000)):
        errors = np.array([b - a for a, b in pairs if low <= a < high])
        if errors.size > 4:
            print(f'  by {name}, {low}-{high} m: {errors.size}, off by {np.abs(errors).mean():.1f} m on average, {np.median(np.abs(errors)):.1f} m in the middle, {errors.mean():.1f} m too tall')
