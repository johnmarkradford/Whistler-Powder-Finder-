import { useEffect, useRef, useState, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { ZONES, FULL_EXTENT_CENTER, type Zone } from '../lib/zones';
import { DANGER_COLORS, parseDangerLevel } from '../lib/constants';
import type { ForecastData } from '../hooks/useForecast';

interface TerrainMapProps {
  selectedZone: Zone | null;
  onZoneSelect: (zone: Zone) => void;
  forecast: ForecastData | null;
  satellite: boolean;
  showPistes: boolean;
  routeGeoJson?: GeoJSON.FeatureCollection | null;
  zoneOpacity?: number;
}

const WHISTLER_BOUNDS: maplibregl.LngLatBoundsLike = [
  [-123.02, 50.03],
  [-122.83, 50.13],
];

// Danger fill colors with explicit rgba for map fill layer (more vibrant)
const DANGER_FILL_COLORS = [
  'rgba(71,85,105,0.0)',      // 0 - no rating
  'rgba(22,163,74,1)',        // 1 - LOW - green
  'rgba(202,138,4,1)',        // 2 - MODERATE - amber
  'rgba(234,88,12,1)',        // 3 - CONSIDERABLE - orange
  'rgba(220,38,38,1)',        // 4 - HIGH - red
  'rgba(127,29,29,1)',        // 5 - EXTREME - dark red
];

/** Create a GeoJSON circle polygon around a center point. */
function makeCirclePolygon(
  lng: number,
  lat: number,
  radiusKm: number,
  properties: Record<string, unknown>,
  steps = 48,
): GeoJSON.Feature<GeoJSON.Polygon> {
  const coords: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (i / steps) * 2 * Math.PI;
    const dLat = (radiusKm / 111.32) * Math.cos(angle);
    const dLng = (radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180))) * Math.sin(angle);
    coords.push([lng + dLng, lat + dLat]);
  }
  return {
    type: 'Feature',
    geometry: { type: 'Polygon', coordinates: [coords] },
    properties,
  };
}

/** Build zone GeoJSON FeatureCollection colored by danger level. */
function buildZoneFeatures(forecast: ForecastData | null): GeoJSON.FeatureCollection {
  const features = ZONES.map(zone => {
    // Use elevation-appropriate danger level based on zone span (proxy for altitude)
    let dangerLevel = 0;
    if (forecast) {
      if (zone.span >= 0.035) {
        dangerLevel = forecast.dangerAlp;   // alpine zones
      } else if (zone.span >= 0.022) {
        dangerLevel = forecast.dangerTln;   // treeline zones
      } else {
        dangerLevel = forecast.dangerBtl;   // below treeline zones
      }
    }

    const dangerColor = DANGER_FILL_COLORS[dangerLevel] || DANGER_FILL_COLORS[0];
    const outlineColor = zone.mountain === 'whistler' ? '#38bdf8' : '#a78bfa';
    const radiusKm = zone.span * 111 / 2;

    return makeCirclePolygon(zone.lng, zone.lat, radiusKm, {
      id: zone.id,
      mountain: zone.mountain,
      dangerLevel,
      dangerColor,
      outlineColor,
    });
  });

  return { type: 'FeatureCollection', features };
}

export default function TerrainMap({
  selectedZone,
  onZoneSelect,
  forecast,
  satellite,
  showPistes,
  routeGeoJson,
  zoneOpacity = 0.32,
}: TerrainMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [mapReady, setMapReady] = useState(false);

  // Initialize map
  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: {
        version: 8,
        glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
        sources: {
          'terrain-dem': {
            type: 'raster-dem',
            tiles: ['/api/tiles/terrain/{z}/{x}/{y}'],
            tileSize: 256,
            encoding: 'terrarium',
            maxzoom: 16,
          },
          'osm-raster': {
            type: 'raster',
            tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© OpenStreetMap contributors',
          },
          'esri-satellite': {
            type: 'raster',
            // ESRI tile URL: z/y/x (row/col)
            tiles: ['/api/tiles/satellite/{z}/{y}/{x}'],
            tileSize: 256,
            attribution: 'Tiles © Esri',
          },
        },
        layers: [
          {
            id: 'osm-base',
            type: 'raster',
            source: 'osm-raster',
            paint: { 'raster-opacity': 1 },
          },
          {
            id: 'satellite-layer',
            type: 'raster',
            source: 'esri-satellite',
            paint: { 'raster-opacity': 0 },
          },
        ],
      },
      center: [FULL_EXTENT_CENTER.lng, FULL_EXTENT_CENTER.lat],
      zoom: 11.5,
      pitch: 55,
      bearing: -20,
      maxBounds: [[-123.1, 49.95], [-122.75, 50.18]],
    });

    map.on('load', () => {
      // Set terrain 3D
      map.setTerrain({ source: 'terrain-dem', exaggeration: 1.8 });

      // Sky layer
      map.addLayer({
        id: 'sky',
        type: 'sky',
        paint: {
          'sky-type': 'atmosphere',
          'sky-atmosphere-sun': [0, 90],
          'sky-atmosphere-sun-intensity': 10,
          'sky-atmosphere-color': 'rgba(4, 8, 15, 1)',
          'sky-atmosphere-halo-color': 'rgba(56, 189, 248, 0.1)',
        },
      });

      // Zone polygon source (danger-level shading)
      map.addSource('zone-polygons', {
        type: 'geojson',
        data: buildZoneFeatures(null),
      });

      // Zone fill layer — semi-transparent danger color
      map.addLayer({
        id: 'zone-fills',
        type: 'fill',
        source: 'zone-polygons',
        paint: {
          'fill-color': ['get', 'dangerColor'],
          'fill-opacity': zoneOpacity,
        },
      });

      // Zone outline layer — mountain accent color
      map.addLayer({
        id: 'zone-outlines',
        type: 'line',
        source: 'zone-polygons',
        paint: {
          'line-color': ['get', 'outlineColor'],
          'line-width': 1.5,
          'line-opacity': 0.7,
        },
      });

      // Add zone circle sources (interactive markers)
      map.addSource('zones', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: ZONES.map(z => ({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [z.lng, z.lat] },
            properties: { id: z.id, name: z.name },
          })),
        },
      });

      // Route source (empty initially)
      map.addSource('route', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      // Route line
      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        paint: {
          'line-color': '#38bdf8',
          'line-width': 3,
          'line-opacity': 0.9,
        },
      });

      // Piste data source (Overpass)
      map.addSource('pistes', {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: 'piste-lines',
        type: 'line',
        source: 'pistes',
        layout: { 'line-cap': 'round', 'line-join': 'round', 'visibility': 'none' },
        paint: {
          'line-color': [
            'match',
            ['get', 'piste:difficulty'],
            'easy', '#22c55e',
            'intermediate', '#3b82f6',
            'advanced', '#1f2937',
            'expert', '#1f2937',
            'freeride', '#a78bfa',
            '#94a3b8',
          ],
          'line-width': 1.5,
          'line-opacity': 0.8,
        },
      });

      map.addLayer({
        id: 'lift-lines',
        type: 'line',
        source: 'pistes',
        filter: ['has', 'aerialway'],
        layout: { 'line-cap': 'round', 'visibility': 'none' },
        paint: { 'line-color': '#f59e0b', 'line-width': 2, 'line-opacity': 0.9 },
      });

      // Zone label layer (on top of fills)
      map.addLayer({
        id: 'zone-labels',
        type: 'symbol',
        source: 'zones',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Bold'],
          'text-size': 10,
          'text-offset': [0, -1.5],
          'text-anchor': 'bottom',
        },
        paint: {
          'text-color': '#f1f5f9',
          'text-halo-color': 'rgba(4, 8, 15, 0.9)',
          'text-halo-width': 2,
        },
      });

      mapRef.current = map;
      setMapReady(true);
    });

    map.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: 'metric' }), 'bottom-right');

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update satellite visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.setPaintProperty('satellite-layer', 'raster-opacity', satellite ? 1 : 0);
    map.setPaintProperty('osm-base', 'raster-opacity', satellite ? 0 : 1);
  }, [satellite, mapReady]);

  // Update piste visibility
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const vis = showPistes ? 'visible' : 'none';
    if (map.getLayer('piste-lines')) map.setLayoutProperty('piste-lines', 'visibility', vis);
    if (map.getLayer('lift-lines')) map.setLayoutProperty('lift-lines', 'visibility', vis);

    if (showPistes) {
      fetchPisteData(map);
    }
  }, [showPistes, mapReady]);

  // Update zone polygon fills when forecast changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('zone-polygons') as maplibregl.GeoJSONSource | undefined;
    if (src) {
      src.setData(buildZoneFeatures(forecast));
    }
  }, [forecast, mapReady]);

  // Update zone fill opacity when prop changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    if (map.getLayer('zone-fills')) {
      map.setPaintProperty('zone-fills', 'fill-opacity', zoneOpacity);
    }
  }, [zoneOpacity, mapReady]);

  // Update zone markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;

    // Remove old markers
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];

    ZONES.forEach(zone => {
      const el = document.createElement('div');
      el.className = 'zone-marker';

      let dangerLevel = 0;
      if (forecast) {
        if (zone.span >= 0.035) dangerLevel = forecast.dangerAlp;
        else if (zone.span >= 0.022) dangerLevel = forecast.dangerTln;
        else dangerLevel = forecast.dangerBtl;
      }

      const isSelected = selectedZone?.id === zone.id;
      const accentColor = zone.mountain === 'whistler' ? '#38bdf8' : '#a78bfa';
      const borderColor = dangerLevel > 0 ? (DANGER_COLORS[dangerLevel] || accentColor) : accentColor;

      el.style.cssText = `
        width: ${isSelected ? '34px' : '28px'};
        height: ${isSelected ? '34px' : '28px'};
        border-radius: 50%;
        border: 2px solid ${borderColor};
        background: rgba(8,14,28,0.88);
        cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        transition: all 0.15s;
        font-family: 'Space Mono', monospace;
        font-size: 9px;
        color: ${dangerLevel > 0 ? DANGER_COLORS[dangerLevel] : accentColor};
        font-weight: bold;
        box-shadow: 0 0 ${isSelected ? '10px 2px' : '6px 0'} ${borderColor}55;
        z-index: ${isSelected ? 10 : 1};
      `;

      el.textContent = dangerLevel > 0 ? String(dangerLevel) : '?';

      el.addEventListener('click', () => onZoneSelect(zone));

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([zone.lng, zone.lat])
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [mapReady, forecast, selectedZone, onZoneSelect]);

  // Fly to selected zone with mountain-appropriate bearing
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !selectedZone) return;

    // Adjust bearing based on mountain to show terrain face correctly
    const bearing = selectedZone.mountain === 'blackcomb' ? 15 : -20;

    map.flyTo({
      center: [selectedZone.lng, selectedZone.lat],
      zoom: 14,
      pitch: 62,
      bearing,
      duration: 1400,
    });
  }, [selectedZone, mapReady]);

  // Update route
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    const src = map.getSource('route') as maplibregl.GeoJSONSource | undefined;
    if (!src) return;
    src.setData(routeGeoJson ?? { type: 'FeatureCollection', features: [] });
  }, [routeGeoJson, mapReady]);

  return (
    <div ref={containerRef} className="w-full h-full" />
  );
}

async function fetchPisteData(map: maplibregl.Map) {
  try {
    const query = `[out:json][timeout:30];
(
  way["piste:type"](50.04,-122.98,50.12,-122.84);
  way["aerialway"](50.04,-122.98,50.12,-122.84);
);
out geom;`;

    const res = await fetch('https://overpass-api.de/api/interpreter', {
      method: 'POST',
      body: query,
    });
    const data = await res.json();

    const features = data.elements
      .filter((el: { type: string; geometry?: unknown[] }) => el.type === 'way' && el.geometry)
      .map((el: {
        tags?: Record<string, string>;
        geometry: Array<{ lat: number; lon: number }>;
      }) => ({
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: el.geometry.map((p: { lat: number; lon: number }) => [p.lon, p.lat]),
        },
        properties: el.tags ?? {},
      }));

    const src = map.getSource('pistes') as maplibregl.GeoJSONSource | undefined;
    if (src) src.setData({ type: 'FeatureCollection', features });
  } catch {
    // Silently fail — piste overlay is optional
  }
}
