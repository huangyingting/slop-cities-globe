"""Turns the passes that bake.py renders into the two textures of a surface, as PNGs that build.sh compresses:

  <name>-a  the square root of its colour over four times its mean (what the shaders multiply a building's own colour with), and in
            alpha the mask (brick: where the mortar is)
  <name>-b  the normal's x & y, the roughness and the ambient occlusion

    python3 pack.py <folder with the exr files> <folder for the png files> [preview.jpg]"""
import os
import sys

import numpy as np
import OpenEXR
from PIL import Image

source, target, *preview = sys.argv[1:]
os.makedirs(target, exist_ok=True)
looks = []
for name in ('brick', 'stone', 'asphalt', 'concrete'):
    with OpenEXR.File(os.path.join(source, name + '.exr'), separate_channels=True) as file:
        channels = {key: channel for part in file.parts for key, channel in part.channels.items()}
        read = lambda end: next(np.array(c.pixels, np.float64) for key, c in channels.items() if key.endswith(end))
        colour = np.stack([read(f'Diffuse Color.{c}') if any(k.endswith(f'Diffuse Color.{c}') for k in channels) else read(f'DiffCol.{c}') for c in 'RGB'], -1)
        normal = np.stack([read(f'Normal.{c}') for c in 'XYZ'], -1)
        height = read('Position.Z')
        occlusion = read('Ambient Occlusion.R') if any(k.endswith('Ambient Occlusion.R') for k in channels) else read('AO.R')
        first = lambda word: next(np.array(c.pixels, np.float64) for key, c in channels.items() if f'.{word}.' in key or key.startswith(f'{word}.'))
        rough, mask = first('Rough'), first('Mask')
    normal /= np.maximum(np.linalg.norm(normal, axis=-1, keepdims=True), 1e-6)
    occlusion = np.clip(occlusion / np.quantile(occlusion, 0.98), 0, 1)
    face = mask < 0.5
    mean = colour[face].mean()
    detail = colour / (mean * 4)
    if (~face).any():  # the mortar around its own mean: it has a colour of its own
        detail[~face] = colour[~face] / (colour[~face].mean() * 4)
    a = np.concatenate([np.sqrt(np.clip(detail, 0, 1)), mask[..., None]], -1)
    b = np.stack([normal[..., 0] * 0.5 + 0.5, normal[..., 1] * 0.5 + 0.5, rough, occlusion], -1)
    for part, image in (('a', a), ('b', b)):
        Image.fromarray((np.clip(image, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(target, f'{name}-{part}.png'))
    seam = max(np.abs(height[:, 0] - height[:, -1]).mean(), np.abs(height[0] - height[-1]).mean()) / np.abs(np.diff(height, axis=1)).mean()
    print(f'{name}: relief {np.ptp(height) * 1000:.1f} mm, mean slope {np.hypot(normal[..., 0], normal[..., 1]).mean():.2f}, occlusion {occlusion.mean():.2f}, step across the seam {seam:.1f} x that between pixels')
    if preview:
        tint = {'brick': (0.36, 0.15, 0.1), 'stone': (0.55, 0.48, 0.37), 'asphalt': (0.12, 0.125, 0.13), 'concrete': (0.36, 0.34, 0.31)}[name]
        base = detail * 4 * np.array(tint)
        base[mask > 0.5] = detail[mask > 0.5] * 4 * np.array((0.36, 0.34, 0.3))
        sun = np.array((-0.55, 0.5, 0.67)) / np.linalg.norm((-0.55, 0.5, 0.67))
        lit = base * (np.clip(normal @ sun, 0, None)[..., None] * 1.9 + occlusion[..., None] * 0.45)
        picture = np.clip(lit, 0, 1) ** (1 / 2.2)
        looks.append(np.tile(picture, (2, 2, 1))[::2, ::2] if len(sys.argv) < 5 else picture)
        looks.append(picture[:512, :512].repeat(2, 0).repeat(2, 1))
if preview:
    rows = [np.concatenate(looks[i:i + 4], 1) for i in range(0, len(looks), 4)]
    Image.fromarray((np.concatenate(rows) * 255).astype(np.uint8)).save(preview[0], quality=90)
