"""Bake tangent-space slopes for interactive lighting from NASA's LOLA elevation grid."""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

from build_moon_elevation import source_grid


def bake(grid, width, dest, rise=False):
    # Box filter before differentiation. Longitude wraps, latitude does not.
    height = width if rise else width // 2
    if rise:
        # 72..136 E, 40 N..24 S, the foreground of the Earthrise flight.
        grid = grid[50*64:114*64, 252*64:316*64]
    bounds = np.rint(np.arange(width + 1) * grid.shape[1] / width).astype(int)
    h = np.empty((height, width), dtype=np.float32)
    for row in range(height):
        y, stop = bounds[row:row+2]
        line = grid[y:stop, :].mean(axis=0, dtype=np.float32)
        h[row] = np.add.reduceat(line, bounds[:-1]) * 0.5 / np.diff(bounds)
    span = 64 if rise else 180
    step = 1737400 * np.deg2rad(span) / height
    lat = (40 if rise else 90) - span * (np.arange(height) + 0.5) / height
    cosine = np.cos(np.deg2rad(lat)).astype(np.float32)
    east = (np.roll(h, 1, axis=1) - np.roll(h, -1, axis=1)) / (2 * step * cosine[:, None].clip(0.13))
    north = np.gradient(h, axis=0) / step
    data = np.empty((height, width, 3), dtype=np.uint8)
    for i, slope in enumerate((east, north)):
        data[:, :, i] = np.rint(128 + 290 * slope).clip(0, 255)
    data[:, :, 2] = 128
    file = dest / ('lola-slope-v1-rise.jpg' if rise else f'lola-slope-v1-{width}.jpg')
    Image.fromarray(data).save(file, quality=87, subsampling=0, optimize=True)
    print(file, file.stat().st_size)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('terrain', type=Path)
    args = parser.parse_args()
    meta = json.loads((args.terrain / 'dem-atlas.json').read_text())
    with args.source.open('rb') as src:
        if hashlib.file_digest(src, 'sha256').hexdigest() != meta['sourceSha256']:
            raise ValueError('Expected the NASA LOLA 64 ppd grid recorded in dem-atlas.json')
    grid = source_grid(args.source)
    for size in (2048, 4096):
        bake(grid, size, args.terrain)
    bake(grid, 2048, args.terrain, rise=True)
