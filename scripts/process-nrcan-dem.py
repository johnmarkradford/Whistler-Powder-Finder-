#!/usr/bin/env python3
"""
NRCan HRDEM 1m LiDAR → terrain-RGB tile pipeline for Whistler Blackcomb.

Requirements:
  pip install requests rasterio numpy gdal2tiles

Source data:
  https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995

Usage:
  python scripts/process-nrcan-dem.py [--download] [--output client/public/tiles]

The script:
1. Downloads the relevant HRDEM GeoTIFF tiles from NRCan STAC API
2. Reprojects to WGS84 if needed
3. Clips to Whistler/Blackcomb bounds
4. Encodes as terrain-RGB PNG tiles (Terrarium format)
5. Tiles at z16 and z17 using gdal2tiles
6. Outputs to client/public/tiles/terrain/ for local serving
"""

import argparse
import json
import math
import os
import subprocess
import sys
from pathlib import Path

try:
    import numpy as np
    import requests
    import rasterio
    from rasterio.crs import CRS
    from rasterio.warp import calculate_default_transform, reproject, Resampling
    from rasterio.mask import mask
    import rasterio.transform
    HAS_DEPS = True
except ImportError:
    HAS_DEPS = False

# Coverage areas
BOUNDS = {
    'whistler': {'minLat': 50.04, 'maxLat': 50.10, 'minLng': -122.97, 'maxLng': -122.89},
    'blackcomb': {'minLat': 50.08, 'maxLat': 50.12, 'minLng': -122.92, 'maxLng': -122.86},
}

# Combined bbox with margin
FULL_BBOX = {
    'minLat': 50.03, 'maxLat': 50.13,
    'minLng': -122.99, 'maxLng': -122.83,
}

NRCAN_STAC_API = 'https://datacube.services.geo.ca/api/collections/elevation-hrdem-lidar/items'


def encode_terrarium(elevation_m: float) -> tuple[int, int, int]:
    """Encode elevation to Terrarium RGB format."""
    val = elevation_m + 32768.0
    r = int(val // 256) & 0xFF
    g = int(val) % 256
    b = int((val - int(val)) * 256) & 0xFF
    return r, g, b


def encode_array_terrarium(elev_array: 'np.ndarray') -> 'np.ndarray':
    """Vectorized Terrarium encoding for a 2D elevation array."""
    shifted = elev_array + 32768.0
    r = (shifted // 256).astype(np.uint8)
    g = (shifted % 256).astype(np.uint8)
    b = ((shifted - shifted.astype(np.int32)) * 256).astype(np.uint8)
    return np.stack([r, g, b], axis=0)


def search_nrcan_tiles(bbox: dict) -> list[dict]:
    """Search NRCan STAC API for HRDEM tiles covering the bbox."""
    params = {
        'bbox': f"{bbox['minLng']},{bbox['minLat']},{bbox['maxLng']},{bbox['maxLat']}",
        'limit': 100,
    }
    print(f"Searching NRCan STAC API for tiles in bbox: {params['bbox']}")
    try:
        r = requests.get(NRCAN_STAC_API, params=params, timeout=30)
        r.raise_for_status()
        data = r.json()
        items = data.get('features', [])
        print(f"Found {len(items)} HRDEM tile(s)")
        return items
    except Exception as e:
        print(f"STAC search failed: {e}")
        return []


def download_tile(item: dict, output_dir: Path) -> Path | None:
    """Download a STAC item's DTM asset."""
    assets = item.get('assets', {})
    # Try DTM (digital terrain model) first, then any tif
    asset = assets.get('dtm') or assets.get('dem') or next(
        (v for v in assets.values() if v.get('type', '').startswith('image/')), None
    )
    if not asset:
        print(f"  No downloadable asset in item {item['id']}")
        return None

    url = asset['href']
    filename = output_dir / Path(url).name
    if filename.exists():
        print(f"  Already downloaded: {filename.name}")
        return filename

    print(f"  Downloading: {filename.name} ...")
    with requests.get(url, stream=True, timeout=300) as r:
        r.raise_for_status()
        with open(filename, 'wb') as f:
            for chunk in r.iter_content(chunk_size=65536):
                f.write(chunk)
    print(f"  Done: {filename}")
    return filename


def merge_and_reproject(tif_files: list[Path], output_path: Path) -> bool:
    """Merge multiple GeoTIFFs and reproject to WGS84."""
    if not tif_files:
        print("No input TIFs to merge.")
        return False

    merged_vrt = output_path.parent / 'merged.vrt'
    file_args = [str(f) for f in tif_files]
    print(f"Building VRT from {len(file_args)} tiles...")
    subprocess.run(['gdalbuildvrt', str(merged_vrt)] + file_args, check=True)

    bbox = FULL_BBOX
    print(f"Reprojecting to WGS84 and clipping to bbox...")
    subprocess.run([
        'gdalwarp',
        '-t_srs', 'EPSG:4326',
        '-te', str(bbox['minLng']), str(bbox['minLat']), str(bbox['maxLng']), str(bbox['maxLat']),
        '-tr', '0.000009', '0.000009',  # ~1m at this latitude
        '-r', 'bilinear',
        '-overwrite',
        str(merged_vrt), str(output_path),
    ], check=True)

    print(f"Merged DEM saved to: {output_path}")
    return True


def convert_to_terrarium_rgb(dem_path: Path, output_path: Path) -> bool:
    """Convert a GeoTIFF DEM to terrain-RGB (Terrarium) format."""
    print(f"Converting to terrain-RGB Terrarium format...")
    with rasterio.open(dem_path) as src:
        elev = src.read(1, masked=True).filled(0.0)
        profile = src.profile.copy()
        transform = src.transform
        crs = src.crs

    rgb = encode_array_terrarium(elev)

    profile.update({
        'count': 3,
        'dtype': 'uint8',
        'driver': 'GTiff',
        'compress': 'deflate',
    })

    with rasterio.open(output_path, 'w', **profile) as dst:
        dst.write(rgb)

    print(f"terrain-RGB GeoTIFF saved to: {output_path}")
    return True


def generate_tiles(tif_path: Path, output_dir: Path, zoom_levels: str = '14-17') -> bool:
    """Use gdal2tiles.py to generate XYZ tile directories."""
    print(f"Generating tiles at zoom {zoom_levels}...")
    output_dir.mkdir(parents=True, exist_ok=True)
    try:
        subprocess.run([
            'gdal2tiles.py',
            '--zoom', zoom_levels,
            '--tiledriver', 'PNG',
            '--resampling', 'bilinear',
            '--webviewer', 'none',
            str(tif_path),
            str(output_dir),
        ], check=True)
        print(f"Tiles saved to: {output_dir}")
        return True
    except FileNotFoundError:
        # Try python -m gdal2tiles
        try:
            subprocess.run([
                sys.executable, '-m', 'gdal2tiles',
                '--zoom', zoom_levels,
                '--tiledriver', 'PNG',
                str(tif_path),
                str(output_dir),
            ], check=True)
            return True
        except Exception as e:
            print(f"gdal2tiles failed: {e}. Install with: pip install gdal2tiles")
            return False


def main():
    parser = argparse.ArgumentParser(description='NRCan HRDEM → terrain-RGB tile pipeline')
    parser.add_argument('--download', action='store_true', help='Download tiles from NRCan')
    parser.add_argument('--output', default='client/public/tiles/nrcan', help='Output directory')
    parser.add_argument('--zoom', default='14-17', help='Zoom levels for tiles (e.g. 14-17)')
    parser.add_argument('--skip-download', action='store_true', help='Skip download, use existing files')
    args = parser.parse_args()

    if not HAS_DEPS:
        print("Missing dependencies. Install with:")
        print("  pip install numpy requests rasterio")
        sys.exit(1)

    output_dir = Path(args.output)
    raw_dir = output_dir / 'raw'
    processed_dir = output_dir / 'processed'
    tiles_dir = output_dir / 'tiles'

    raw_dir.mkdir(parents=True, exist_ok=True)
    processed_dir.mkdir(parents=True, exist_ok=True)

    tif_files = []

    if not args.skip_download:
        items = search_nrcan_tiles(FULL_BBOX)
        if not items:
            print("\nNo NRCan tiles found for the specified bbox.")
            print("Manual download:")
            print("  1. Visit https://open.canada.ca/data/en/dataset/957782bf-847c-4644-a757-e383c0057995")
            print("  2. Download 1m HRDEM GeoTIFF files for BC-Coast covering Whistler/Blackcomb area")
            print("  3. Place .tif files in:", raw_dir)
            print("  4. Re-run with --skip-download")
            return

        for item in items:
            path = download_tile(item, raw_dir)
            if path:
                tif_files.append(path)
    else:
        tif_files = list(raw_dir.glob('*.tif')) + list(raw_dir.glob('*.tiff'))
        print(f"Using {len(tif_files)} existing TIF files from {raw_dir}")

    if not tif_files:
        print("No TIF files available. Exiting.")
        return

    merged_dem = processed_dir / 'whistler_blackcomb_dem.tif'
    rgb_dem = processed_dir / 'whistler_blackcomb_terrarium.tif'

    if not merge_and_reproject(tif_files, merged_dem):
        return

    if not convert_to_terrarium_rgb(merged_dem, rgb_dem):
        return

    generate_tiles(rgb_dem, tiles_dir, zoom_levels=args.zoom)

    print("\n=== Pipeline complete ===")
    print(f"Tiles in: {tiles_dir}")
    print("To serve locally, update vite.config.ts to proxy /tiles/nrcan to this directory,")
    print("or copy the tiles to client/public/tiles/.")
    print("\nUpdate TerrainMap.tsx terrain source:")
    print("  tiles: ['/tiles/nrcan/{z}/{x}/{y}.png'],")


if __name__ == '__main__':
    main()
