import { formatNumber } from '../lib/format';
import { modeStyle } from '../lib/modes';
import { AlertIcon, FlameIcon, PauseIcon, SnowflakeIcon, ThermometerIcon } from './icons';

const MIN_C = 15;
const MAX_C = 45;
const SWEEP = 120; // grados a cada lado de la vertical
const CX = 130;
const CY = 128;
const R = 100;

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function angleFor(temp) {
  const ratio = (clamp(temp, MIN_C, MAX_C) - MIN_C) / (MAX_C - MIN_C);
  return -SWEEP + ratio * SWEEP * 2;
}

function point(angle, radius = R) {
  const rad = (angle * Math.PI) / 180;
  return [CX + radius * Math.sin(rad), CY - radius * Math.cos(rad)];
}

function arc(fromAngle, toAngle, radius = R) {
  const [x1, y1] = point(fromAngle, radius);
  const [x2, y2] = point(toAngle, radius);
  const large = toAngle - fromAngle > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
}

const TONE_STROKE = {
  heat: 'stroke-heat',
  cold: 'stroke-cold',
  ok: 'stroke-ok',
};

function ModeIcon({ mode, ...props }) {
  if (mode === 'CALENTANDO') return <FlameIcon {...props} className="flicker" />;
  if (mode === 'ENFRIANDO') return <SnowflakeIcon {...props} className="spin-slow" />;
  return <PauseIcon {...props} />;
}

export default function TemperatureGauge({
  temperature,
  target,
  hysteresis,
  mode,
  sensorOk,
  systemEnabled,
  overheat,
  sensorPin,
}) {
  const hasReading = sensorOk && Number.isFinite(temperature);
  const style = modeStyle(mode);
  const low = target - hysteresis;
  const high = target + hysteresis;
  const delta = hasReading ? temperature - target : null;
  const inBand = hasReading && temperature >= low && temperature <= high;

  const valueAngle = hasReading ? angleFor(temperature) : -SWEEP;
  const [dotX, dotY] = point(valueAngle);
  const [tIn1, tIn2] = point(angleFor(target), R - 15);
  const [tOut1, tOut2] = point(angleFor(target), R + 15);

  let badge;
  if (!sensorOk) {
    badge = { text: 'Sensor no detectado', cls: 'bg-danger-soft text-danger' };
  } else if (overheat) {
    badge = { text: overheat === 'critical' ? 'Sobrecalentada' : 'Temperatura alta', cls: overheat === 'critical' ? 'bg-danger text-white' : 'bg-warn-soft text-warn' };
  } else if (!systemEnabled) {
    badge = { text: 'Placa apagada', cls: 'bg-warn-soft text-warn' };
  } else if (inBand) {
    badge = { text: 'En rango', cls: 'bg-ok-soft text-ok' };
  } else {
    badge = { text: 'Fuera de rango', cls: 'bg-warn-soft text-warn' };
  }

  const ticks = [15, 20, 25, 30, 35, 40, 45];

  return (
    <section className="card flex h-full flex-col p-5 sm:p-6">
      <header className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
            <ThermometerIcon size={20} />
          </span>
          <div>
            <p className="eyebrow">Temperatura interna</p>
            <p className="text-sm text-muted">Sensor DHT22 · IO{sensorPin ?? '—'}</p>
          </div>
        </div>
        <span className={`flex-none whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${badge.cls}`}>
          {badge.text}
        </span>
      </header>

      <div className="relative mx-auto mt-2 w-full max-w-[19rem]">
        <svg viewBox="0 0 260 230" className="w-full overflow-visible" role="img"
          aria-label={hasReading ? `Temperatura ${formatNumber(temperature)} grados` : 'Sin lectura'}>
          {/* pista */}
          <path d={arc(-SWEEP, SWEEP)} className="stroke-line" strokeWidth="14" strokeLinecap="round" fill="none" />
          {/* banda de histéresis */}
          <path
            d={arc(angleFor(low), angleFor(high), R + 15)}
            className="stroke-ok"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
            opacity="0.85"
          />
          {/* valor */}
          {hasReading ? (
            <path
              d={arc(-SWEEP, valueAngle)}
              className={TONE_STROKE[style.tone]}
              strokeWidth="14"
              strokeLinecap="round"
              fill="none"
              style={{ transition: 'd 0.6s ease' }}
            />
          ) : null}
          {/* marca de objetivo */}
          <line x1={tIn1} y1={tIn2} x2={tOut1} y2={tOut2} className="stroke-ink" strokeWidth="2.5" strokeLinecap="round" />
          {/* marcas cada 5 °C */}
          {ticks.map((t) => {
            const [x1, y1] = point(angleFor(t), R - 13);
            const [x2, y2] = point(angleFor(t), R - 19);
            return <line key={t} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-line-strong" strokeWidth="2" strokeLinecap="round" />;
          })}
          {[MIN_C, MAX_C].map((t) => {
            const [x, y] = point(angleFor(t), R);
            return (
              <text key={t} x={x} y={y + 26} textAnchor="middle" className="fill-subtle num text-[11px] font-medium">
                {t}°
              </text>
            );
          })}
          {/* indicador */}
          {hasReading ? (
            <circle cx={dotX} cy={dotY} r="9" className={`fill-surface ${TONE_STROKE[style.tone]}`} strokeWidth="4"
              style={{ transition: 'cx 0.6s ease, cy 0.6s ease' }} />
          ) : null}
        </svg>

        <div className="pointer-events-none absolute inset-x-0 top-[30%] flex flex-col items-center">
          {hasReading ? (
            <p className="num flex items-start font-semibold text-ink">
              <span className="text-5xl">{formatNumber(temperature)}</span>
              <span className="mt-2 ml-1 text-lg text-muted">°C</span>
            </p>
          ) : (
            <div className="flex flex-col items-center text-danger">
              <AlertIcon size={32} />
              <p className="mt-1 text-sm font-semibold">Sin lectura</p>
            </div>
          )}
          <span className={`mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${style.soft} ${style.text}`}>
            <ModeIcon mode={mode} size={14} />
            {style.label}
          </span>
        </div>
      </div>

      <dl className="mt-auto grid grid-cols-3 divide-x divide-line rounded-2xl border border-line bg-surface-2 py-3 text-center">
        <div>
          <dt className="text-[11px] font-medium text-muted">Objetivo</dt>
          <dd className="num mt-0.5 text-base font-semibold">{formatNumber(target)} °C</dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium text-muted">Diferencia</dt>
          <dd className={`num mt-0.5 text-base font-semibold ${delta == null ? '' : inBand ? 'text-ok' : delta < 0 ? 'text-cold' : 'text-heat'}`}>
            {delta == null ? '—' : `${delta > 0 ? '+' : ''}${formatNumber(delta)} °C`}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium text-muted">Banda</dt>
          <dd className="num mt-0.5 text-base font-semibold">
            {formatNumber(low)}–{formatNumber(high)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
