import { useState, useCallback } from 'react';
import { ZONES, FULL_EXTENT_CENTER, type Zone } from './lib/zones';
import { useForecast } from './hooks/useForecast';
import { useWeather } from './hooks/useWeather';
import { useRouteAnalysis } from './hooks/useRouteAnalysis';
import TerrainMap from './components/TerrainMap';
import Sidebar from './components/Sidebar';
import MapLegend from './components/MapLegend';

const DEFAULT_LAT = FULL_EXTENT_CENTER.lat;
const DEFAULT_LNG = FULL_EXTENT_CENTER.lng;

export default function App() {
  const [selectedZone, setSelectedZone] = useState<Zone | null>(ZONES[0]);
  const [satellite, setSatellite] = useState(false);
  const [showPistes, setShowPistes] = useState(false);
  const [zoneOpacity, setZoneOpacity] = useState(0.32);

  const activeLat = selectedZone?.lat ?? DEFAULT_LAT;
  const activeLng = selectedZone?.lng ?? DEFAULT_LNG;

  const forecast = useForecast(activeLat, activeLng);
  const weather = useWeather(activeLat, activeLng);
  const route = useRouteAnalysis();

  const handleZoneSelect = useCallback((zone: Zone) => {
    setSelectedZone(zone);
  }, []);

  const handleRouteUpload = useCallback((file: File) => {
    const windFromDeg = weather.data?.currentWindDir ?? 270;
    const windSpeed = weather.data?.currentWindSpeed ?? 0;
    route.parseGpx(file, windFromDeg, windSpeed);
  }, [weather.data, route]);

  return (
    <div className="flex w-full h-full" style={{ background: 'var(--bg-deep)' }}>
      {/* Sidebar — wider on desktop for better readability */}
      <div
        className="flex-shrink-0 h-full overflow-hidden"
        style={{ width: 'clamp(280px, 22vw, 360px)', minWidth: '280px' }}
      >
        <Sidebar
          selectedZone={selectedZone}
          onZoneSelect={handleZoneSelect}
          forecast={forecast.data}
          forecastLoading={forecast.loading}
          forecastError={forecast.error}
          weather={weather.data}
          weatherLoading={weather.loading}
          weatherError={weather.error}
          satellite={satellite}
          onSatelliteToggle={() => setSatellite(s => !s)}
          showPistes={showPistes}
          onPistesToggle={() => setShowPistes(s => !s)}
          routeAnalysis={route.analysis}
          routeLoading={route.loading}
          routeError={route.error}
          onRouteUpload={handleRouteUpload}
          onRouteClear={route.clear}
        />
      </div>

      {/* Map */}
      <div className="flex-1 h-full relative">
        <TerrainMap
          selectedZone={selectedZone}
          onZoneSelect={handleZoneSelect}
          forecast={forecast.data}
          satellite={satellite}
          showPistes={showPistes}
          routeGeoJson={route.analysis?.geoJson ?? null}
          zoneOpacity={zoneOpacity}
        />

        {/* Floating map legend */}
        <MapLegend zoneOpacity={zoneOpacity} onOpacityChange={setZoneOpacity} />

        {/* Status bar */}
        <div
          className="absolute bottom-0 left-0 right-0 flex items-center gap-4 px-4 py-1.5"
          style={{
            background: 'rgba(4,8,15,0.85)',
            borderTop: '1px solid var(--border)',
            backdropFilter: 'blur(4px)',
          }}
        >
          {selectedZone && (
            <span className="font-mono text-xs" style={{ color: 'var(--accent-w)' }}>
              {selectedZone.name}
            </span>
          )}
          {weather.data && (
            <>
              <span className="font-mono text-xs" style={{ color: 'var(--text-dim)' }}>
                {weather.data.currentTemp > 0 ? '+' : ''}{weather.data.currentTemp.toFixed(1)}°C
              </span>
              <span className="font-mono text-xs" style={{ color: 'var(--text-dim)' }}>
                WIND {Math.round(weather.data.currentWindSpeed)} km/h
              </span>
              <span className="font-mono text-xs" style={{ color: 'var(--text-dim)' }}>
                FL {Math.round(weather.data.currentFreezingLevel)}m
              </span>
            </>
          )}
          {forecast.data && (
            <span
              className="font-oswald text-xs ml-auto"
              style={{
                color: forecast.data.dangerAlp >= 4 ? '#ef4444' :
                  forecast.data.dangerAlp === 3 ? '#ea580c' :
                  forecast.data.dangerAlp === 2 ? '#ca8a04' : '#16a34a',
              }}
            >
              ALP {['—', 'LOW', 'MOD', 'CONSID', 'HIGH', 'EXTREME'][forecast.data.dangerAlp]}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
