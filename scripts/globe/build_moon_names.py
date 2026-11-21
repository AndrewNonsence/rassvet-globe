"""Build the lunar name index from the IAU/USGS nightly centre-point export."""

import argparse
import json
from pathlib import Path
from xml.etree import ElementTree
from zipfile import ZipFile


SOURCE = "https://asc-planetarynames-data.s3.us-west-2.amazonaws.com/MOON_nomenclature_center_pts.kmz"
OUTPUT = Path(__file__).resolve().parents[2] / "web/static/assets/moon/terrain/names.json"


def build(archive, output):
    rows = []
    with ZipFile(archive) as files:
        with files.open("MOON_nomenclature_center_pts.kml") as kml:
            for _, point in ElementTree.iterparse(kml, events=("end",)):
                if not point.tag.endswith("}Placemark"):
                    continue
                values = {field.get("name"): field.text for field in point.findall(".//{*}SimpleData")}
                if values.get("approval") == "Adopted by IAU":
                    feature_id = int(values["link"].rsplit("/", 1)[1])
                    code = values["code"]
                    # Integer units keep the public JSON small without losing the
                    # centre coordinates' precision (1e-4 degrees, about 3 m).
                    lat = round(float(values["center_lat"]) * 10000)
                    lon = round(float(values["center_lon"]) * 10000)
                    lon = (lon + 1800000) % 3600000 - 1800000
                    diameter = round(float(values["diameter"]) * 1000)
                    row = [feature_id, point.findtext("{*}name"), code, lat, lon, diameter]
                    if code not in ("AA", "SF"):
                        for field in ("min_lat", "max_lat", "min_lon", "max_lon"):
                            row.append(round(float(values[field]) * 10000))
                    rows.append(row)
                point.clear()
    rows.sort(key=lambda row: row[0])
    if len(rows) != len({row[0] for row in rows}) or not rows:
        raise ValueError("Invalid IAU feature IDs")
    data = {
        "source": SOURCE,
        "schema": "IAU lunar centres v1: id, name, code, latitudeE4, eastLongitudeE4, diameterMetres[, southE4, northE4, westE4, eastE4]",
        "rows": rows,
    }
    output.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(rows)} named features, {output.stat().st_size:,} bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kmz", type=Path, help=f"Archive from {SOURCE}")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    build(args.kmz, args.output)
