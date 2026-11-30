import { useEffect, useState } from 'react';

export default function ControlPanel({ status, busy, onApply, onEmergency }) {
  const [form, setForm] = useState({
    target_temp_c: 37,
    hysteresis_c: 0.5,
    max_pwm: 180,
    fan_enabled: true,
  });

  useEffect(() => {
    if (!status) return;
    setForm({
      target_temp_c: status.control.target_temp_c,
      hysteresis_c: status.control.hysteresis_c,
      max_pwm: status.control.max_pwm,
      fan_enabled: status.actuators.fan_mosfet.is_on,
    });
  }, [
    status?.control.target_temp_c,
    status?.control.hysteresis_c,
    status?.control.max_pwm,
    status?.actuators.fan_mosfet.is_on,
  ]);

  const enabled = Boolean(status?.control.system_enabled);

  function applyValues(nextForm) {
    onApply({
      system_enabled: enabled,
      target_temp_c: Number(nextForm.target_temp_c),
      hysteresis_c: Number(nextForm.hysteresis_c),
      max_pwm: Number(nextForm.max_pwm),
      fan_enabled: nextForm.fan_enabled,
    });
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function commitField(field, value) {
    const next = { ...form, [field]: value };
    setForm(next);
    applyValues(next);
  }

  function handleSubmit(event) {
    event.preventDefault();
    applyValues(form);
  }

  return (
    <section className="panel">
      <h2>Control</h2>
      <p className="panel-copy">Ajuste de consignas y encendido de la placa.</p>

      <div className={`control-status ${enabled ? 'is-on' : 'is-off'}`}>
        <strong>Estado de la placa: {enabled ? 'encendida' : 'apagada'}</strong>
        <span className="hint">
          {enabled
            ? 'El lazo térmico está activo y responde a la temperatura objetivo.'
            : 'Corte de seguridad: la salida térmica permanece en 0.'}
        </span>
      </div>

      <button type="button" onClick={() => onEmergency(!enabled, form)} style={{ width: '100%' }}>
        {enabled ? 'Apagar placa' : 'Encender placa'}
      </button>

      <form className="stack" style={{ marginTop: 16 }} onSubmit={handleSubmit}>
        <label className="field">
          <span className="row-between">
            Temperatura objetivo
            <b>{Number(form.target_temp_c).toFixed(1)} °C</b>
          </span>
          <input
            type="range"
            min="20"
            max="45"
            step="0.1"
            value={form.target_temp_c}
            onChange={(event) => update('target_temp_c', event.target.value)}
            onPointerUp={(event) => commitField('target_temp_c', event.target.value)}
            onKeyUp={(event) => commitField('target_temp_c', event.target.value)}
          />
          <input
            type="number"
            min="10"
            max="50"
            step="0.1"
            value={form.target_temp_c}
            onChange={(event) => update('target_temp_c', event.target.value)}
            onBlur={(event) => commitField('target_temp_c', event.target.value)}
          />
        </label>

        <label className="field">
          <span className="row-between">
            Histéresis
            <b>±{Number(form.hysteresis_c).toFixed(1)} °C</b>
          </span>
          <input
            type="range"
            min="0.1"
            max="3"
            step="0.1"
            value={form.hysteresis_c}
            onChange={(event) => update('hysteresis_c', event.target.value)}
            onPointerUp={(event) => commitField('hysteresis_c', event.target.value)}
            onKeyUp={(event) => commitField('hysteresis_c', event.target.value)}
          />
        </label>

        <label className="field">
          <span className="row-between">
            Potencia máxima PWM
            <b>{form.max_pwm} / 255</b>
          </span>
          <input
            type="range"
            min="0"
            max="255"
            step="1"
            value={form.max_pwm}
            onChange={(event) => update('max_pwm', event.target.value)}
            onPointerUp={(event) => commitField('max_pwm', event.target.value)}
            onKeyUp={(event) => commitField('max_pwm', event.target.value)}
          />
        </label>

        <label className="row-between field" style={{ marginTop: 0 }}>
          <span>Ventilador interno</span>
          <input
            type="checkbox"
            checked={form.fan_enabled}
            onChange={(event) => commitField('fan_enabled', event.target.checked)}
          />
        </label>

        <button type="submit" disabled={busy}>
          {busy ? 'Enviando…' : 'Aplicar parámetros'}
        </button>
      </form>
    </section>
  );
}
