"""Build the low-zoom Moon image from the same NASA WAC pyramid used for close views."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
from time import sleep
import argparse

from PIL import Image

WMTS = ("https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/"
        "1.0.0/default/default028mm")


def build(cache, output):
    level = 3
    cache.mkdir(parents=True, exist_ok=True)
    mosaic = Image.new("L", (4096, 2048))

    def tile(xy):
        x, y = xy
        file = cache / f"wac-{level}-{y}-{x}.jpg"
        for attempt in range(3):
            try:
                data = file.read_bytes() if file.exists() else urlopen(
                    f"{WMTS}/{level}/{y}/{x}.jpg", timeout=30).read()
                with Image.open(BytesIO(data)) as src:
                    assert src.size == (256, 256)
                    image = src.convert("L")
                if not file.exists():
                    file.write_bytes(data)
                return x, y, image
            except OSError:
                if attempt == 2:
                    raise
                sleep(1 + attempt)

    with ThreadPoolExecutor(max_workers=4) as pool:
        for x, y, image in pool.map(tile, ((x, y) for y in range(8) for x in range(16))):
            mosaic.paste(image, (x*256, y*256))
    mosaic.save(output / "wac-overview.jpg", quality=91)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("cache", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    build(args.cache, args.output)
