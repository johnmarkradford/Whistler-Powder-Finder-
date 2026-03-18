import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine
} from 'recharts';
import type { WeatherData } from '../hooks/useWeather';

interface MeteogramProps {
  data: WeatherData;
}

interface DataPoint {
  time: string;
  temp: number;
  snow: number;
  wind: number;
  gusts: number;
  freezingLevel: number;
}

const TICK_STYLE = {
  fill: '#475569',
  fontSize: 9,
  fontFamily: 'Space Mono, monospace',
};

export default function Meteogram({ data }: MeteogramProps) {
  const { hourly } = data;
  if (!hourly?.time?.length) return null;

  // Sample every 3 hours for clarity
  const chartData: DataPoint[] = [];
  for (let i = 0; i < hourly.time.length; i += 3) {
    const date = new Date(hourly.time[i]);
    const label = date.toLocaleDateString('en-CA', { month: 'numeric', day: 'numeric' }) +
      ' ' + String(date.getHours()).padStart(2, '0') + 'h';

    chartData.push({
      time: label,
      temp: hourly.temperature_2m?.[i] ?? 0,
      snow: (hourly.snowfall?.[i] ?? 0) * 3,  // 3h accumulation
      wind: hourly.wind_speed_10m?.[i] ?? 0,
      gusts: hourly.wind_gusts_10m?.[i] ?? 0,
      freezingLevel: (hourly.freezing_level_height?.[i] ?? 0) / 100, // to hundreds of metres
    });
  }

  return (
    <div className="space-y-2">
      {/* Temperature + Snow */}
      <div>
        <div className="label mb-1" style={{ fontSize: '9px' }}>TEMP / SNOWFALL</div>
        <ResponsiveContainer width="100%" height={90}>
          <ComposedChart data={chartData} margin={{ top: 2, right: 2, bottom: 2, left: -10 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="#0f2040" vertical={false} />
            <XAxis
              dataKey="time"
              tick={TICK_STYLE}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
            />
            <YAxis yAxisId="temp" tick={TICK_STYLE} tickLine={false} axisLine={false} width={28} />
            <YAxis yAxisId="snow" orientation="right" tick={TICK_STYLE} tickLine={false} axisLine={false} width={24} />
            <Tooltip
              contentStyle={{
                background: '#080e1c',
                border: '1px solid #0f2040',
                borderRadius: 4,
                fontSize: 10,
                fontFamily: 'Space Mono, monospace',
                color: '#f1f5f9',
              }}
              formatter={(val: number, name: string) => {
                if (name === 'snow') return [`${val.toFixed(1)} cm`, 'Snow 3h'];
                if (name === 'temp') return [`${val.toFixed(1)}°C`, 'Temp'];
                return [val, name];
              }}
            />
            <ReferenceLine yAxisId="temp" y={0} stroke="#38bdf8" strokeDasharray="4 4" strokeOpacity={0.4} />
            <Bar yAxisId="snow" dataKey="snow" fill="#38bdf8" opacity={0.5} radius={[2, 2, 0, 0]} />
            <Line
              yAxisId="temp"
              type="monotone"
              dataKey="temp"
              stroke="#f97316"
              strokeWidth={1.5}
              dot={false}
              activeDot={{ r: 3 }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Wind */}
      <div>
        <div className="label mb-1" style={{ fontSize: '9px' }}>WIND / GUSTS (km/h)</div>
        <ResponsiveContainer width="100%" height={70}>
          <ComposedChart data={chartData} margin={{ top: 2, right: 2, bottom: 2, left: -10 }}>
            <CartesianGrid strokeDasharray="2 4" stroke="#0f2040" vertical={false} />
            <XAxis dataKey="time" tick={TICK_STYLE} tickLine={false} axisLine={false} interval="preserveStartEnd" />
            <YAxis tick={TICK_STYLE} tickLine={false} axisLine={false} width={28} />
            <Tooltip
              contentStyle={{
                background: '#080e1c',
                border: '1px solid #0f2040',
                borderRadius: 4,
                fontSize: 10,
                fontFamily: 'Space Mono, monospace',
                color: '#f1f5f9',
              }}
            />
            <Line type="monotone" dataKey="gusts" stroke="#ef4444" strokeWidth={1} dot={false} strokeDasharray="3 3" />
            <Line type="monotone" dataKey="wind" stroke="#38bdf8" strokeWidth={1.5} dot={false} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
