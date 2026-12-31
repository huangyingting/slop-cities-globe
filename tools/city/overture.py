#!/usr/bin/env python3
"""Heights of OpenStreetMap's buildings from Overture Maps (https://overturemaps.org/, ODbL), which in the United States has them
from the Geological Survey's lidar: writes <data>/<city>/measured.json, by OpenStreetMap's ids.

    pip install duckdb
    python3 tools/city/overture.py <release, such as 2026-12-16.0> <city> ..."""
import json, os, sys
from collections import Counter
import duckdb

release, *cities = sys.argv[1:]
root = os.environ.get('GEO_DATA') or os.path.join(os.path.dirname(__file__), 'data')
db = duckdb.connect()
db.execute("install httpfs; load httpfs; set s3_region='us-west-2'")
for city in cities:
    elements = json.load(open(os.path.join(root, city, 'osm_buildings.json')))['elements']
    points = [p for e in elements for p in e.get('geometry') or []]
    south, north = min(p['lat'] for p in points), max(p['lat'] for p in points)
    west, east = min(p['lon'] for p in points), max(p['lon'] for p in points)
    rows = db.execute(f"""select sources, height from read_parquet('s3://overturemaps-us-west-2/release/{release}/theme=buildings/type=building/*')
        where bbox.xmin between {west} and {east} and bbox.ymin between {south} and {north} and height is not null""").fetchall()
    heights, origins = {}, Counter()
    for sources, height in rows:
        ids = [s['record_id'] for s in sources if s['dataset'] == 'OpenStreetMap' and s['record_id']]
        if not ids:
            continue
        origins[next((s['dataset'] for s in sources if (s['property'] or '').endswith('height')), sources[0]['dataset'])] += 1
        heights[ids[0].split('@')[0]] = round(height, 1)
    json.dump(heights, open(os.path.join(root, city, 'measured.json'), 'w'))
    print(f'[{city}] {len(heights)} buildings with heights:', dict(origins))
