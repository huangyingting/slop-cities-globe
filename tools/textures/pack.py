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


def spread(image, sigma):
    """Blurred across its edges: it repeats"""
    f = [np.exp(-2 * (np.pi * sigma * np.fft.fftfreq(n)) ** 2) for n in image.shape[:2]]
    return np.fft.ifft2(np.fft.fft2(image, axes=(0, 1)) * f[0][:, None, None] * f[1][None, :, None], axes=(0, 1)).real


for name in ('brick', 'stone', 'asphalt', 'concrete', 'grass'):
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
    if name == 'grass':  # green comes from the shader: here only how blades differ from it
        # (tufts that all lean one way would show as whorls across a lawn in a low sun, and dry ones as a pattern)
        detail = colour / (spread(colour, 30) ** 0.8 * colour.mean((0, 1)) ** 0.2 * 4)
        normal[..., :2] -= spread(normal[..., :2], 14) * 0.9
    if (~face).any():  # the mortar around its own mean: it has a colour of its own
        detail[~face] = colour[~face] / (colour[~face].mean() * 4)
    a = np.concatenate([np.sqrt(np.clip(detail, 0, 1)), mask[..., None]], -1)
    b = np.stack([normal[..., 0] * 0.5 + 0.5, normal[..., 1] * 0.5 + 0.5, rough, occlusion], -1)
    for part, image in (('a', a), ('b', b)):
        # (half as fine where nobody can tell: stone is seen from the street, grass is matt)
        if part == 'b' and name in ('stone', 'grass'):
            image = image.reshape(image.shape[0] // 2, 2, image.shape[1] // 2, 2, -1).mean((1, 3))
        Image.fromarray((np.clip(image, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(target, f'{name}-{part}.png'))
    seam = max(np.abs(height[:, 0] - height[:, -1]).mean(), np.abs(height[0] - height[-1]).mean()) / np.abs(np.diff(height, axis=1)).mean()
    print(f'{name}: relief {np.ptp(height) * 1000:.1f} mm, mean slope {np.hypot(normal[..., 0], normal[..., 1]).mean():.2f}, occlusion {occlusion.mean():.2f}, step across the seam {seam:.1f} x that between pixels')
    if preview:
        tint = {'brick': (0.36, 0.15, 0.1), 'stone': (0.55, 0.48, 0.37), 'asphalt': (0.12, 0.125, 0.13), 'concrete': (0.36, 0.34, 0.31), 'grass': (0.12, 0.17, 0.055)}[name]
        base = detail * 4 * np.array(tint)
        base[mask > 0.5] = detail[mask > 0.5] * 4 * np.array((0.36, 0.34, 0.3))
        sun = np.array((-0.55, 0.5, 0.67)) / np.linalg.norm((-0.55, 0.5, 0.67))
        lit = base * (np.clip(normal @ sun, 0, None)[..., None] * 1.9 + occlusion[..., None] * 0.45)
        picture = np.clip(lit, 0, 1) ** (1 / 2.2)
        looks.append(np.tile(picture, (2, 2, 1))[::2, ::2] if len(sys.argv) < 5 else picture)
        looks.append(picture[:512, :512].repeat(2, 0).repeat(2, 1))
# The folds of the clothes, which cloth.py simulated: one picture of 512 x 256 with the jumper (half of it), the sleeve and the
# trouser leg (a quarter each) side by side. Red & green are the slopes round and down the limb, blue is the height among its
# surroundings. Each has 8 pixels more on either side, as it goes on round the limb.
def blurred(h, sigma):
    reach = int(sigma * 3) + 1
    kernel = np.exp(-np.arange(-reach, reach + 1) ** 2 / (2 * sigma ** 2))
    kernel /= kernel.sum()
    round_ = np.pad(h, ((reach, reach), (reach, reach)), 'wrap')
    round_[:reach], round_[-reach:] = np.pad(h, ((0, 0), (reach, reach)), 'wrap')[0], np.pad(h, ((0, 0), (reach, reach)), 'wrap')[-1]
    down = sum(w * round_[i:i + h.shape[0]] for i, w in enumerate(kernel))
    return sum(w * down[:, i:i + h.shape[1]] for i, w in enumerate(kernel))


cells = []
for name, width, girth, length in (('torso', 256, 0.85, 0.54), ('sleeve', 128, 0.28, 0.54), ('leg', 128, 0.4, 0.8)):
    height = np.load(os.path.join(os.path.dirname(source.rstrip('/')), name + '.npy'))
    height = blurred(height, 1.1)
    height -= blurred(height, 9)
    height -= height.mean(1, keepdims=True)  # (how the limb bends is not a fold)
    columns, size = width - 16, height.shape
    fine = np.asarray(Image.fromarray(np.pad(height, ((0, 0), (16, 16)), 'wrap').astype(np.float32)).resize((round(columns * (size[1] + 32) / size[1]), 256), Image.BICUBIC), np.float64)
    margin = (fine.shape[1] - width) // 2
    fine = fine[:, margin:margin + width]
    round_, down = np.gradient(fine, girth / columns, axis=1), np.gradient(fine, length / 256, axis=0)
    ends = np.clip(np.minimum(np.arange(256), np.arange(256)[::-1]) / 14, 0, 1)[:, None]
    cells.append(np.stack([0.5 + round_ * ends, 0.5 + down * ends, 0.5 + fine * ends / 0.012, np.ones_like(fine)], -1))
    print(f'{name}: folds {np.std(fine) * 1000:.1f} mm, mean slope {np.hypot(round_, down).mean():.2f}')
Image.fromarray((np.clip(np.concatenate(cells, 1), 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(os.path.join(target, 'cloth-b.png'))
if preview:
    looks += [np.zeros_like(looks[0])] * (-len(looks) % 4)
    rows = [np.concatenate(looks[i:i + 4], 1) for i in range(0, len(looks), 4)]
    Image.fromarray((np.concatenate(rows) * 255).astype(np.uint8)).save(preview[0], quality=90)
