"""Build the two optional Gaia bands from NASA SVS #4851. See docs/sky-sources.md."""
import hashlib
import sys
from pathlib import Path

import numpy as np
import OpenEXR
from PIL import Image, ImageFilter


def build(source):
    with source.open("rb") as stream:
        digest = hashlib.file_digest(stream, "sha256").hexdigest()
    if digest != "ee023f03e99466b3829117c15a001269ba32a3fecb6012d0b2d41f201c955351":
        raise ValueError("Expected milkyway_2020_16k_gal.exr from NASA SVS #4851")
    root = Path(__file__).resolve().parents[2]
    dest = (root / "web/static" if (root / "web/static").is_dir() else root) / "assets/sky"
    dest.mkdir(parents=True, exist_ok=True)

    # Galactic longitude +120 to -30, latitude +22.5 to -22.5 (middle 30% of HYG).
    with OpenEXR.File(str(source)) as exr:
        rgb = exr.channels()["RGB"].pixels[3072:5120, 2731:9558].astype("f")
    # Compress stellar peaks before resampling. Fade to black for additive blending.
    rgb *= np.array([34, 41, 52], dtype="f")
    rgb = (1 - np.exp(-rgb.clip(min=0))) ** .86
    lat = np.abs(np.linspace(-22.5, 22.5, len(rgb), dtype="f"))
    t = np.clip((22.5 - lat) / 10, 0, 1)
    rgb *= (t * t * (3 - 2 * t))[:, None, None]
    original = Image.fromarray(np.uint8(rgb * 255))
    for width in (2560, 5120):
        image = original.resize((width, width * 3 // 10), Image.Resampling.LANCZOS)
        # Limit single-pixel scintillation while retaining the fine dust lanes.
        image = Image.blend(image, image.filter(ImageFilter.GaussianBlur(.85)), .50)
        image = image.filter(ImageFilter.UnsharpMask(radius=6, percent=45, threshold=4))
        out = dest / f"galaxy-v1-{width}.webp"
        image.save(out, quality=70 if width == 2560 else 56, method=5)
        print(out.name, out.stat().st_size, "bytes")


if __name__ == "__main__":
    build(Path(sys.argv[1]))
