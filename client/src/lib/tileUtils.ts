/**
 * Tile math utilities for converting between lat/lng and tile coordinates.
 */

export function lngLatToTile(lng: number, lat: number, z: number): { x: number; y: number } {
  const n = Math.pow(2, z);
  const x = Math.floor(((lng + 180) / 360) * n);
  const latRad = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { x, y };
}

export function tileToLngLat(x: number, y: number, z: number): { lng: number; lat: number } {
  const n = Math.pow(2, z);
  const lng = (x / n) * 360 - 180;
  const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
  const lat = (latRad * 180) / Math.PI;
  return { lng, lat };
}

/**
 * Decode Terrarium RGB elevation.
 * Formula: elevation = R*256 + G + B/256 - 32768
 */
export function decodeTerrariumElevation(r: number, g: number, b: number): number {
  return r * 256 + g + b / 256 - 32768;
}

/**
 * Get all tile coords covering a bounding box at zoom level z.
 */
export function tileCoordsForBbox(
  minLng: number,
  minLat: number,
  maxLng: number,
  maxLat: number,
  z: number
): Array<{ x: number; y: number; z: number }> {
  const topLeft = lngLatToTile(minLng, maxLat, z);
  const bottomRight = lngLatToTile(maxLng, minLat, z);
  const tiles = [];
  for (let x = topLeft.x; x <= bottomRight.x; x++) {
    for (let y = topLeft.y; y <= bottomRight.y; y++) {
      tiles.push({ x, y, z });
    }
  }
  return tiles;
}

/**
 * AWS Terrarium tile URL.
 */
export function terrariumUrl(z: number, x: number, y: number): string {
  return `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`;
}

/**
 * ESRI World Imagery tile URL.
 * Note: ESRI uses {z}/{row}/{col} = {z}/{y}/{x}
 */
export function esriSatelliteUrl(z: number, x: number, y: number): string {
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
}
