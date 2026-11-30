import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export default function TemperatureChart({ history }) {
  const data = history.map((point) => ({
    ...point,
    temperature: point.temperature ?? null,
  }));

  return (
    <section className="panel">
      <div className="mb-3">
        <h2>Curva térmica</h2>
        <p className="panel-copy">Temperatura actual, objetivo y banda de histéresis.</p>
      </div>
      <div className="h-72 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={data} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" />
            <XAxis dataKey="time" tick={{ fill: '#64748b', fontSize: 11 }} minTickGap={24} />
            <YAxis
              domain={['auto', 'auto']}
              tick={{ fill: '#64748b', fontSize: 11 }}
              unit="°C"
              width={48}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 12,
                borderColor: '#bae6fd',
                fontSize: 12,
              }}
            />
            <Legend />
            <Area
              type="monotone"
              dataKey="bandHigh"
              name="Tope histéresis"
              stroke="#fda4af"
              strokeDasharray="3 3"
              fill="#fecdd3"
              fillOpacity={0.25}
              dot={false}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="bandLow"
              name="Piso histéresis"
              stroke="#7dd3fc"
              strokeDasharray="3 3"
              fill="#e0f2fe"
              fillOpacity={0.2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="target"
              name="Objetivo"
              stroke="#fb7185"
              strokeDasharray="5 4"
              dot={false}
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="temperature"
              name="Temperatura"
              stroke="#0ea5e9"
              dot={false}
              strokeWidth={2.4}
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
