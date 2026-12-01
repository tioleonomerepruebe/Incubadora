import { useMemo, useState } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatNumber, peltierLabel } from '../lib/format';
import { ChartIcon } from './icons';

const RANGES = [
  { id: '1m', label: '1 min', points: 30 },
  { id: '3m', label: '3 min', points: 90 },
  { id: 'all', label: 'Todo', points: Infinity },
];

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const point = payload[0].payload;
  return (
    <div className="card min-w-44 rounded-xl px-3 py-2.5 text-xs">
      <p className="mb-1.5 font-semibold text-muted">{point.time}</p>
      <div className="space-y-1">
        <Row color="var(--brand)" label="Temperatura" value={`${formatNumber(point.temperature)} °C`} />
        <Row color="var(--heat)" label="Objetivo" value={`${formatNumber(point.target)} °C`} />
        <Row color="var(--ok)" label="Banda" value={`${formatNumber(point.bandLow)}–${formatNumber(point.bandHigh)}`} />
        <Row color="var(--subtle)" label="Peltier" value={`${peltierLabel(point.mode)} · ${point.pwm}`} />
      </div>
    </div>
  );
}

function Row({ color, label, value }) {
  return (
    <p className="flex items-center gap-2">
      <span className="size-2 rounded-full" style={{ background: color }} />
      <span className="text-muted">{label}</span>
      <span className="num ml-auto font-semibold text-ink">{value}</span>
    </p>
  );
}

function Legend({ color, label, dashed }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted">
      <span
        className="h-0.5 w-4 rounded-full"
        style={
          dashed
            ? { backgroundImage: `linear-gradient(to right, ${color} 60%, transparent 0)`, backgroundSize: '6px 2px' }
            : { background: color }
        }
      />
      {label}
    </span>
  );
}

export default function TemperatureChart({ history }) {
  const [range, setRange] = useState('3m');

  const data = useMemo(() => {
    const limit = RANGES.find((r) => r.id === range)?.points ?? Infinity;
    return history.slice(-limit).map((point) => ({
      ...point,
      temperature: point.temperature ?? null,
      band: [point.bandLow, point.bandHigh],
    }));
  }, [history, range]);

  const stats = useMemo(() => {
    const temps = data.map((d) => d.temperature).filter(Number.isFinite);
    if (temps.length === 0) return null;
    const sum = temps.reduce((a, b) => a + b, 0);
    return { min: Math.min(...temps), max: Math.max(...temps), avg: sum / temps.length };
  }, [data]);

  return (
    <section className="card p-5 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
            <ChartIcon size={20} />
          </span>
          <div>
            <h2 className="text-base font-semibold">Curva térmica</h2>
            <p className="text-xs text-muted">Temperatura medida frente a la consigna</p>
          </div>
        </div>
        <div className="segmented sm" role="group" aria-label="Rango de tiempo">
          {RANGES.map((r) => (
            <button key={r.id} type="button" aria-pressed={range === r.id} onClick={() => setRange(r.id)}>
              {r.label}
            </button>
          ))}
        </div>
      </header>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-4">
          <Legend color="var(--brand)" label="Temperatura" />
          <Legend color="var(--heat)" label="Objetivo" dashed />
          <Legend color="var(--ok)" label="Banda de histéresis" />
        </div>
        {stats ? (
          <dl className="num flex gap-4 text-xs">
            <div className="flex gap-1"><dt className="text-muted">Mín</dt><dd className="font-semibold">{formatNumber(stats.min)}°</dd></div>
            <div className="flex gap-1"><dt className="text-muted">Máx</dt><dd className="font-semibold">{formatNumber(stats.max)}°</dd></div>
            <div className="flex gap-1"><dt className="text-muted">Prom</dt><dd className="font-semibold">{formatNumber(stats.avg)}°</dd></div>
          </dl>
        ) : null}
      </div>

      <div className="mt-3 h-72 w-full sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="tempFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--brand)" stopOpacity={0.22} />
                <stop offset="100%" stopColor="var(--brand)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 4" vertical={false} />
            <XAxis
              dataKey="time"
              tick={{ fill: 'var(--subtle)', fontSize: 11 }}
              tickLine={false}
              axisLine={{ stroke: 'var(--border)' }}
              minTickGap={40}
            />
            <YAxis
              domain={[(min) => Math.floor(min - 1), (max) => Math.ceil(max + 1)]}
              allowDecimals={false}
              tick={{ fill: 'var(--subtle)', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `${v}°`}
              width={44}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--border-strong)', strokeWidth: 1 }} />
            <Area
              type="stepAfter"
              dataKey="band"
              stroke="none"
              fill="var(--ok)"
              fillOpacity={0.14}
              isAnimationActive={false}
              activeDot={false}
            />
            <Area
              type="monotone"
              dataKey="temperature"
              stroke="none"
              fill="url(#tempFill)"
              baseValue="dataMin"
              isAnimationActive={false}
              activeDot={false}
              connectNulls={false}
            />
            <Line
              type="stepAfter"
              dataKey="target"
              stroke="var(--heat)"
              strokeDasharray="6 5"
              strokeWidth={1.75}
              dot={false}
              activeDot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="temperature"
              stroke="var(--brand)"
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, strokeWidth: 3, stroke: 'var(--surface)', fill: 'var(--brand)' }}
              isAnimationActive={false}
              connectNulls={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
