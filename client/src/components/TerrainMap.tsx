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
}

const WHISTLER_BOUNDS: maplibregl.LngLatBoundsLike = [
  [-123.02, 50.03],
  [-122.83, 50.13],
];

export default function TerrainMap({
  selectedZone,
  onZoneSelect,
  forecast,
  satellite,
  showPistes,
  routeGeoJson,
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

      // Add zone circle sources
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

      // Zone label layer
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
      el.style.cssText = `
        width: 28px; height: 28px; border-radius: 50%;
        border: 2px solid ${zone.mountain === 'whistler' ? '#38bdf8' : '#a78bfa'};
        background: rgba(8,14,28,0.85);
        cursor: pointer;
        display: flex; align-items: center; justify-content: center;
        transition: all 0.15s;
        font-family: 'Space Mono', monospace;
        font-size: 9px;
        color: ${zone.mountain === 'whistler' ? '#38bdf8' : '#a78bfa'};
        font-weight: bold;
      `;

      // Show danger level if forecast available
      if (forecast) {
        const level = forecast.dangerAlp;
        el.style.borderColor = DANGER_COLORS[level] || '#475569';
        el.textContent = String(level || '?');
      }

      if (selectedZone?.id === zone.id) {
        el.style.transform = 'scale(1.4)';
        el.style.zIndex = '10';
      }

      el.addEventListener('click', () => onZoneSelect(zone));

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([zone.lng, zone.lat])
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [mapReady, forecast, selectedZone, onZoneSelect]);

  // Fly to selected zone
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady || !selectedZone) return;
    map.flyTo({
      center: [selectedZone.lng, selectedZone.lat],
      zoom: 14,
      pitch: 60,
      duration: 1200,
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
