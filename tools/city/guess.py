#!/usr/bin/env python3
"""Guesses the heights of the buildings that nobody has measured from those that are mapped around them, for a city where many are:
writes <data>/<city>/guessed.json, the heights by OpenStreetMap's ids. It learns from the mapped ones (a random forest over the
building's area and shape, the heights of its neighbours and the radar survey of heights.json), and says how far off it is for
buildings it has not seen, next to simpler guesses.

    pip install scikit-learn shapely numpy
    python3 tools/city/guess.py sydney"""
import json, math, os, sys
import numpy as np
from shapely.geometry import Polygon
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import KFold

LEVEL = 3.2  # m, as in build.mjs
city = sys.argv[1]
data = os.path.join(os.environ.get('GEO_DATA') or os.path.join(os.path.dirname(__file__), 'data'), city)
elements = json.load(open(os.path.join(data, 'osm_buildings.json')))['elements']
grid = json.load(open(os.path.join(data, 'heights.json')))


def number(text):
    try:
        return float(str(text).split()[0])
    except (ValueError, IndexError):
        return 0


buildings = []
for e in elements:
    tags = e.get('tags') or {}
    ring = e.get('geometry') or max((m.get('geometry') or [] for m in e.get('members', []) if m.get('role') != 'inner'), key=len, default=[])
    if not tags.get('building') or tags['building'] in ('no', 'roof') or len(ring) < 4:
        continue
    height = number(tags.get('height')) or number(tags.get('building:levels')) * LEVEL
    buildings.append((e['type'][0] + str(e['id']), ring, tags, height))
lat0, lon0 = buildings[0][1][0]['lat'], buildings[0][1][0]['lon']
kx = 111320 * math.cos(math.radians(lat0))
flat = lambda lon, lat: ((lon - lon0) * kx, (lat - lat0) * 110900)
outlines = [Polygon([flat(p['lon'], p['lat']) for p in ring]).buffer(0) for _, ring, _, _ in buildings]
centres = np.array([(o.centroid.x, o.centroid.y) if not o.is_empty else flat(b[1][0]['lon'], b[1][0]['lat']) for o, b in zip(outlines, buildings)])
areas = np.array([max(o.area, 1) for o in outlines])
heights = np.array([b[3] for b in buildings])

KINDS = {'house': 1, 'terrace': 1, 'detached': 1, 'semidetached_house': 1, 'residential': 2, 'apartments': 3, 'commercial': 4, 'office': 4, 'retail': 5, 'hotel': 6, 'industrial': 7, 'warehouse': 7}
radar = [grid['dm'][int((grid['n'] - (y / 110900 + lat0)) / grid['step']) * grid['wide'] + int((x / kx + lon0 - grid['w']) / grid['step'])] / 10 for x, y in centres]
fixed = np.column_stack([np.log(areas), [o.length / math.sqrt(a) for o, a in zip(outlines, areas)], radar, [KINDS.get(b[2]['building'], 0) for b in buildings], centres])


def neighbours(rows, known):
    """What stands around: the heights of the nearest known buildings, and of the nearest ones about as large"""
    out = np.zeros((len(rows), 5))
    for n, i in enumerate(rows):
        others = known[known != i]
        d = np.hypot(*(centres[others] - centres[i]).T)
        near = np.argsort(d)[:12]
        w = 1 / (d[near] + 8)
        alike = w * np.exp(-np.abs(np.log(areas[others[near]] / areas[i])) * 1.5)
        h = heights[others[near]]
        out[n] = (w @ h) / w.sum(), (alike @ h) / alike.sum(), h.max(), h.min(), d[near[0]]
    return out


mapped = np.flatnonzero(heights > 0)
learn = lambda x, y: RandomForestRegressor(400, min_samples_leaf=2, max_features=0.5, n_jobs=8, random_state=1).fit(x, np.log(y))
seen = np.zeros(len(buildings))
around = np.zeros(len(buildings))
for train, test in KFold(8, shuffle=True, random_state=1).split(mapped):
    train, test = mapped[train], mapped[test]
    model = learn(np.hstack([fixed[train], neighbours(train, train)]), heights[train])
    beside = neighbours(test, train)
    seen[test] = np.exp(model.predict(np.hstack([fixed[test], beside])))
    around[test] = beside[:, 1]
print(f'[{city}] {len(mapped)} of {len(buildings)} buildings mapped; for those it has not seen, it is off by')
for low, high in ((0, 12), (12, 30), (30, 60), (60, 1000), (0, 1000)):
    k = mapped[(heights[mapped] >= low) & (heights[mapped] < high)]
    say = lambda guess: f'{np.abs(guess[k] - heights[k]).mean():5.1f} m on average, {np.median(np.abs(guess[k] - heights[k])):4.1f} in the middle, {(guess[k] - heights[k]).mean():+5.1f}'
    print(f'  {low:3}-{high:<4} m ({k.size:5}): {say(seen)}   | its neighbours alone: {say(around)}   | radar alone: {say(np.array(radar))}')
rest = np.flatnonzero(heights <= 0)
model = learn(np.hstack([fixed[mapped], neighbours(mapped, mapped)]), heights[mapped])
guess = np.exp(model.predict(np.hstack([fixed[rest], neighbours(rest, mapped)])))
json.dump({buildings[i][0]: round(float(g), 1) for i, g in zip(rest, guess)}, open(os.path.join(data, 'guessed.json'), 'w'))
print(f'  {rest.size} guessed')
