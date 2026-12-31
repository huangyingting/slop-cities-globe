"""Simulates the clothes of the people in Blender: a jumper that hangs from the shoulders, a sleeve on a bent elbow and a trouser
leg on a bent knee, and writes how their folds stand out of a smooth body as <part>.npy: for each a grid of heights (m), whose
columns go round the limb from the front over the left and whose rows go down it. pack.py makes a texture of them.

    blender -b --python cloth.py -- <folder> [torso|sleeve|leg ...]"""
import math
import os
import sys
import time

import bpy
import numpy as np

folder = sys.argv[sys.argv.index('--') + 1]
only = sys.argv[sys.argv.index('--') + 2:]
AROUND, DOWN, FRAMES = 128, 160, 80


def tube(radii, length, bend, bend_at, shorter, twist, extra, columns=AROUND, rows=DOWN):
    """Points of a tube down -z, (rows, columns, 3). `radii( t )` gives its half width & depth `t` of the way down, `bend` turns
    what is below `bend_at` forward, `shorter` pushes its end up, `extra` widens it."""
    t = np.linspace(0, 1, rows)[:, None]
    a = np.linspace(0, 2 * math.pi, columns, endpoint=False)[None] + twist * t ** 1.4
    rx, ry = radii(t)
    x, y = np.sin(a) * (rx + extra), -np.cos(a) * (ry + extra)
    z = -t * length * (1 - shorter)
    # The bend is spread over a stretch, as a joint is
    joint = -bend_at * length * (1 - shorter)
    span = 0.16 * length
    s = np.clip((joint + span / 2 - z) / span, 0, 1)
    angle = bend * s * s * (3 - 2 * s)
    below = np.minimum(z - joint, 0)
    near = np.maximum(z - joint, 0)
    return np.stack([np.broadcast_to(x, (rows, columns)), y * np.cos(angle) + below * np.sin(angle), joint + near + below * np.cos(angle) + y * np.sin(angle)], -1)


def grid_faces(rows, columns):
    i, j = np.meshgrid(np.arange(rows - 1), np.arange(columns), indexing='ij')
    n = (j + 1) % columns
    return np.stack([i * columns + j, (i + 1) * columns + j, (i + 1) * columns + n, i * columns + n], -1).reshape(-1, 4)


def add(name, start, end):
    rows, columns, _ = start.shape
    data = bpy.data.meshes.new(name)
    data.from_pydata(start.reshape(-1, 3).tolist(), [], grid_faces(rows, columns).tolist())
    o = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(o)
    o.shape_key_add(name='Start')
    key = o.shape_key_add(name='End')
    key.data.foreach_set('co', end.reshape(-1).astype(np.float32))
    key.value = 0
    key.keyframe_insert('value', frame=4)
    key.value = 1
    key.keyframe_insert('value', frame=50)
    return o


def simulate(name, radii, length, bend, bend_at, shorter, twist, slack, held, stiffness=3.0):
    if only and name not in only:
        return
    began = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.frame_start, s.frame_end = 1, FRAMES
    straight = dict(bend=0, bend_at=bend_at, shorter=0, twist=0)
    bent = dict(bend=bend, bend_at=bend_at, shorter=shorter, twist=twist)
    limb = add('Limb', tube(radii, length, extra=0.0, columns=64, rows=90, **straight), tube(radii, length, extra=0.0, columns=64, rows=90, **bent))
    limb.modifiers.new('Collision', 'COLLISION')
    limb.collision.thickness_outer = 0.0012
    limb.collision.cloth_friction = 12
    ends = tube(radii, length, extra=slack, **bent)
    cloth = add('Cloth', tube(radii, length, extra=slack, **straight), ends)
    pins = cloth.vertex_groups.new(name='Pins')
    for first, last, weight in held:
        for row in range(int(first * (DOWN - 1)), int(last * (DOWN - 1)) + 1):
            pins.add(list(range(row * AROUND, (row + 1) * AROUND)), weight, 'REPLACE')
    settings = cloth.modifiers.new('Cloth', 'CLOTH')
    c = settings.settings
    c.quality = 6
    c.mass = 0.18
    c.tension_stiffness = c.compression_stiffness = 22
    c.shear_stiffness = 8
    c.bending_stiffness = stiffness
    c.vertex_group_mass = 'Pins'
    c.pin_stiffness = 1
    settings.collision_settings.distance_min = 0.0015
    settings.collision_settings.collision_quality = 2
    settings.point_cache.frame_end = FRAMES
    for frame in range(1, FRAMES + 1):
        s.frame_set(frame)
        if frame % 10 == 0:
            print('FRAME', name, frame, f'{time.time() - began:.0f} s', flush=True)
    got = cloth.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
    p = np.empty(len(got.vertices) * 3, np.float32)
    got.vertices.foreach_get('co', p)
    p = p.reshape(DOWN, AROUND, 3)
    # How far it stands out of the smooth tube
    du = np.roll(ends, -1, 1) - np.roll(ends, 1, 1)
    dv = np.gradient(ends, axis=0)
    normal = np.cross(dv, du)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)
    height = ((p - ends) * normal).sum(-1)
    if (normal * (ends - ends.mean(1, keepdims=True))).sum() < 0:
        height = -height
    print('SIMULATED', name, f'{np.ptp(height) * 1000:.0f} mm, moved {np.abs(p - ends).max() * 1000:.0f} mm', flush=True)
    np.save(os.path.join(folder, name + '.npy'), height)


def between(table):
    at, wide, deep = (np.array(c) for c in zip(*table))
    return lambda t: (np.interp(t, at, wide), np.interp(t, at, deep))


# (the shapes of pedestrians.js, from the top of each down)
simulate('torso', between([(0, 0.186, 0.1), (0.2, 0.177, 0.107), (0.5, 0.157, 0.099), (0.68, 0.15, 0.095), (0.85, 0.156, 0.096), (1, 0.165, 0.1)]), 0.54, 0.1, 0.55, 0.07, 0.16, 0.012, [(0, 0.03, 1), (0.965, 1, 0.9)])
simulate('sleeve', between([(0, 0.054, 0.057), (0.3, 0.048, 0.049), (0.55, 0.041, 0.042), (0.72, 0.042, 0.041), (1, 0.034, 0.031)]), 0.54, 0.85, 0.55, 0.09, 0.35, 0.007, [(0, 0.04, 1), (0.95, 1, 1)])
simulate('leg', between([(0, 0.08, 0.088), (0.25, 0.076, 0.08), (0.52, 0.056, 0.059), (0.75, 0.053, 0.058), (1, 0.051, 0.053)]), 0.8, -0.5, 0.52, 0.055, 0.2, 0.01, [(0, 0.03, 1), (0.97, 1, 1)])
