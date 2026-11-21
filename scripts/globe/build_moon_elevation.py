"""Tile the NASA SVS LOLA 64 pixels/degree grid for the Moon viewer.

Usage: python scripts/globe/build_moon_elevation.py ldem_64_uint.tif OUTPUT
Dependencies: NumPy and Pillow. The source is an uncompressed, little-endian
TIFF with contiguous scan lines; memory-map it so a build needs only one tile
in RAM. The .bin wrapper stores per-block height units beside a grayscale JPEG.
Decoded heights are suitable for interactive terrain, not precision altimetry.
"""

import argparse
import hashlib
import io
import json
from pathlib import Path
import struct

import numpy as np
from PIL import Image


SOURCE_URL = "https://svs.gsfc.nasa.gov/vis/a000000/a004700/a004720/ldem_64_uint.tif"
BLOCKS = 6
LEVELS = [(16, 8, 4), (64, 16, 8)]


def source_grid(path):
    # This specific scientific product exceeds Pillow's default pixel limit.
    Image.MAX_IMAGE_PIXELS = 23040 * 11520
    with Image.open(path) as image:
        tags = image.tag_v2
        if image.size != (23040, 11520) or image.mode != "I;16" or tags[259] != 1:
            raise ValueError("Expected NASA's unsigned 64 ppd LOLA product")
        rows = tags[273]
        if tags[278] != 1 or any(offset != rows[0] + i * 46080 for i, offset in enumerate(rows)):
            raise ValueError("Unexpected TIFF scan-line layout")
        return np.memmap(path, "<u2", "r", rows[0], shape=(11520, 23040))


def encode(heights):
    side = heights.shape[0]
    cell = side // BLOCKS
    blocks = heights.reshape(BLOCKS, cell, BLOCKS, cell)
    low = np.floor(blocks.min(axis=(1, 3))).astype("<i2")
    high = np.ceil(blocks.max(axis=(1, 3))).astype("<i2")
    span = np.maximum(1, high.astype(np.float32) - low)[:, None, :, None]
    packed = ((blocks - low[:, None, :, None]) * 255 / span).round().clip(0, 255).astype("u1")
    jpeg = io.BytesIO()
    Image.fromarray(packed.reshape(side, side)).save(jpeg, "JPEG", quality=94, optimize=True)
    image = jpeg.getvalue()
    with Image.open(io.BytesIO(image)) as preview:
        decoded = np.asarray(preview, dtype=np.float32).reshape(blocks.shape)
        difference = decoded * span / 255 + low[:, None, :, None] - blocks
    header = struct.pack("<4sHH", b"LHE1", side, BLOCKS)
    ranges = np.stack((low, high), axis=-1).astype("<i2").tobytes()
    return header + ranges + image, float(np.square(difference).sum(dtype=np.float64)), float(np.abs(difference).max())


def build(path, output):
    source = source_grid(path)
    output.mkdir(parents=True, exist_ok=True)
    with path.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    manifest = {
        "source": SOURCE_URL, "sourceSha256": digest, "credit": "NASA/GSFC, LRO LOLA Science Team",
        "coordinateSystem": "Planetocentric latitude, positive east longitude, north-up, pixel-centred",
        "referenceRadiusKm": 1737.4, "units": "metres above reference sphere", "levels": []
    }
    for ppd, columns, rows in LEVELS:
        side = 360 * ppd // columns
        step = 64 // ppd
        source_side = side * step
        total_error = max_error = byte_count = 0
        for row in range(rows):
            for col in range(columns):
                y = row * source_side
                x = col * source_side
                height = source[y:y+source_side, x:x+source_side].astype(np.float32) * 0.5 - 10000
                if step != 1:
                    height = height.reshape(side, step, side, step).mean(axis=(1, 3))
                data, squared_error, maximum = encode(height)
                (output / f"dem-{ppd}-{row}-{col}.bin").write_bytes(data)
                total_error += squared_error
                max_error = max(max_error, maximum)
                byte_count += len(data)
        stats = dict(pixelsPerDegree=ppd, columns=columns, rows=rows, tilePixels=side,
                     bytes=byte_count, encodingRmsMetres=round((total_error/(side*side*columns*rows))**0.5, 2),
                     encodingMaxMetres=round(max_error, 2))
        manifest["levels"].append(stats)
        print(stats, flush=True)
    (output / "dem-atlas.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(args.source, args.output)
