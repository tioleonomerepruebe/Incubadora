import { useState } from 'react';
import { FanIcon, PowerIcon, ResetIcon, SlidersIcon } from './icons';

function valuesFromStatus(status) {
  return {
    target_temp_c: Number(status.control.target_temp_c),
    hysteresis_c: Number(status.control.hysteresis_c),
    max_pwm: Number(status.control.max_pwm),
    fan_enabled: Boolean(
      status.control.fan_enabled ?? status.actuators.fan?.is_on ?? status.actuators.fan_mosfet?.is_on,
    ),
  };
}

function sameValues(a, b) {
  return (
    Math.abs(a.target_temp_c - b.target_temp_c) < 0.001 &&
    Math.abs(a.hysteresis_c - b.hysteresis_c) < 0.001 &&
    a.max_pwm === b.max_pwm &&
    a.fan_enabled === b.fan_enabled
  );
}

function round(value, step) {
  const decimals = String(step).split('.')[1]?.length ?? 0;
  return Number(value.toFixed(decimals));
}

function SliderField({ id, label, value, display, min, max, step, onChange, color, scale, children }) {
  const pct = `${((value - min) / (max - min)) * 100}%`;
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {children ?? <span className="num text-sm font-semibold">{display}</span>}
      </div>
      <input
        id={id}
        type="range"
        className="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--pct': pct, '--range-color': color }}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {scale ? (
        <div className="num flex justify-between text-[11px] text-subtle">
          {scale.map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function ControlPanel({ status, busy, onApply, onEmergency }) {
  // Firmware actual: ventilador conectado directo a 12 V (no se puede apagar desde la app).
  const fanDirect = Boolean(status.actuators.fan?.direct_power);
  const [draft, setDraft] = useState(null);
  const current = valuesFromStatus(status);
  const form = draft ?? current;
  const dirty = draft !== null && !sameValues(draft, current);
  const enabled = Boolean(status.control.system_enabled);

  function update(field, value) {
    setDraft({ ...form, [field]: value });
  }

  function stepTarget(delta) {
    update('target_temp_c', round(Math.min(45, Math.max(20, form.target_temp_c + delta)), 0.1));
  }

  async function apply() {
    const ok = await onApply({ system_enabled: enabled, ...form });
    if (ok !== false) setDraft(null);
  }

  async function togglePower() {
    const ok = await onEmergency(!enabled, form);
    if (ok !== false) setDraft(null);
  }

  const pwmPct = Math.round((form.max_pwm / 255) * 100);

  return (
    <section className="card overflow-hidden">
      <header className="flex items-center gap-3 p-5 pb-4">
        <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
          <SlidersIcon size={20} />
        </span>
        <div>
          <h2 className="text-base font-semibold">Control</h2>
          <p className="text-xs text-muted">Consignas del lazo térmico</p>
        </div>
      </header>

      {/* Encendido */}
      <div className="px-5">
        <div
          className={`flex items-center gap-4 rounded-2xl border p-4 transition-colors ${
            enabled ? 'border-ok/30 bg-ok-soft' : 'border-danger/30 bg-danger-soft'
          }`}
        >
          <button
            type="button"
            onClick={togglePower}
            disabled={busy}
            aria-label={enabled ? 'Apagar placa' : 'Encender placa'}
            className={`grid size-12 flex-none cursor-pointer place-items-center rounded-full text-white shadow-lg transition-transform hover:scale-105 active:scale-95 disabled:opacity-50 ${
              enabled ? 'bg-ok shadow-ok/30' : 'bg-danger shadow-danger/30'
            }`}
          >
            <PowerIcon size={22} />
          </button>
          <div className="min-w-0 flex-1">
            <p className={`text-sm font-semibold ${enabled ? 'text-ok' : 'text-danger'}`}>
              Placa {enabled ? 'encendida' : 'apagada'}
            </p>
            <p className="text-xs text-ink/65">
              {enabled
                ? 'Lazo térmico activo. Tocá para cortar la salida.'
                : 'Salida térmica en 0. Tocá para reactivar.'}
            </p>
          </div>
        </div>
      </div>

      {/* Parámetros */}
      <div className="space-y-6 p-5">
        <SliderField
          id="target"
          label="Temperatura objetivo"
          value={form.target_temp_c}
          min={20}
          max={45}
          step={0.1}
          color="var(--heat)"
          scale={['20 °C', '32,5', '45 °C']}
          onChange={(v) => update('target_temp_c', v)}
        >
          <div className="flex items-center gap-1">
            <button type="button" className="icon-btn size-7 rounded-lg text-base" onClick={() => stepTarget(-0.1)} aria-label="Bajar 0,1 °C">
              −
            </button>
            <span className="num w-16 text-center text-sm font-semibold">
              {form.target_temp_c.toFixed(1)} °C
            </span>
            <button type="button" className="icon-btn size-7 rounded-lg text-base" onClick={() => stepTarget(0.1)} aria-label="Subir 0,1 °C">
              +
            </button>
          </div>
        </SliderField>

        <SliderField
          id="hysteresis"
          label="Histéresis"
          value={form.hysteresis_c}
          display={`± ${form.hysteresis_c.toFixed(1)} °C`}
          min={0.1}
          max={3}
          step={0.1}
          color="var(--ok)"
          onChange={(v) => update('hysteresis_c', v)}
        />

        <SliderField
          id="pwm"
          label="Potencia máxima PWM"
          value={form.max_pwm}
          min={0}
          max={255}
          step={1}
          color="var(--brand)"
          onChange={(v) => update('max_pwm', v)}
        >
          <span className="num text-sm font-semibold">
            {form.max_pwm}
            <span className="text-muted"> / 255 · {pwmPct}%</span>
          </span>
        </SliderField>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2 p-3.5">
          <div className="flex items-center gap-3">
            <span className={`grid size-9 place-items-center rounded-lg ${form.fan_enabled ? 'bg-brand-soft text-brand' : 'bg-surface text-muted'}`}>
              <FanIcon size={18} className={form.fan_enabled && enabled ? 'spin-slow' : ''} />
            </span>
            <div>
              <p className="text-sm font-medium">Ventilador interno</p>
              <p className="text-xs text-muted">
                {fanDirect ? 'Directo a 12 V' : 'MOSFET · 12 V'}
              </p>
            </div>
          </div>
          {fanDirect ? (
            <span className="flex-none whitespace-nowrap rounded-full bg-ok-soft px-2.5 py-1 text-xs font-semibold text-ok">
              Siempre encendido
            </span>
          ) : (
          <button
            type="button"
            role="switch"
            aria-checked={form.fan_enabled}
            aria-label="Ventilador interno"
            className="switch"
            onClick={() => update('fan_enabled', !form.fan_enabled)}
          />
          )}
        </div>
      </div>

      {/* Acciones */}
      <footer className="flex items-center gap-2 border-t border-line bg-surface-2 px-5 py-4">
        <p className="mr-auto flex items-center gap-2 text-xs text-muted">
          <span className={`size-2 rounded-full ${dirty ? 'bg-warn' : 'bg-ok'}`} />
          {dirty ? 'Cambios sin aplicar' : 'Sincronizado'}
        </p>
        {dirty ? (
          <button type="button" className="icon-btn" onClick={() => setDraft(null)} title="Descartar cambios" aria-label="Descartar cambios">
            <ResetIcon size={16} />
          </button>
        ) : null}
        <button type="button" className="btn btn-primary" disabled={!dirty || busy} onClick={apply}>
          {busy ? 'Enviando…' : 'Aplicar'}
        </button>
      </footer>
    </section>
  );
}
