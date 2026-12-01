import { BeakerIcon, CpuIcon, FlameIcon, PlugIcon, ThermometerAlertIcon } from './icons';

export default function ConnectionBar({
  simulationMode,
  onToggleSimulation,
  deviceIp,
  onIpChange,
  connected,
  onSimulateFault,
  onSimulateOverheat,
  sensorFault,
}) {
  const statusTone = simulationMode
    ? { text: 'Simulación', cls: 'text-brand bg-brand-soft' }
    : connected
      ? { text: 'Conectado', cls: 'text-ok bg-ok-soft' }
      : { text: 'Sin conexión', cls: 'text-danger bg-danger-soft' };

  return (
    <section className="card p-5">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand">
            <PlugIcon size={20} />
          </span>
          <div>
            <h2 className="text-base font-semibold">Conexión</h2>
            <p className="text-xs text-muted">Origen de los datos</p>
          </div>
        </div>
        <span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold ${statusTone.cls}`}>
          <span className="live-dot" />
          {statusTone.text}
        </span>
      </header>

      <div className="segmented mt-4" role="group" aria-label="Origen de datos">
        <button type="button" aria-pressed={simulationMode} onClick={() => onToggleSimulation(true)}>
          <span className="inline-flex items-center gap-1.5">
            <BeakerIcon size={15} /> Simulación
          </span>
        </button>
        <button type="button" aria-pressed={!simulationMode} onClick={() => onToggleSimulation(false)}>
          <span className="inline-flex items-center gap-1.5">
            <CpuIcon size={15} /> Placa real
          </span>
        </button>
      </div>

      {simulationMode ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-muted">
            Modelo térmico local con la misma lógica de histéresis que el firmware.
          </p>
          <p className="eyebrow pt-1">Probar avisos</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onSimulateFault(!sensorFault)}
              className={`btn btn-ghost h-auto min-h-10 py-2 text-xs whitespace-normal ${sensorFault ? '' : 'text-danger'}`}
            >
              <ThermometerAlertIcon size={15} className="flex-none" />
              {sensorFault ? 'Restaurar sensor' : 'Sensor no detectado'}
            </button>
            <button
              type="button"
              onClick={onSimulateOverheat}
              disabled={sensorFault}
              className="btn btn-ghost h-auto min-h-10 py-2 text-xs whitespace-normal text-heat"
            >
              <FlameIcon size={15} className="flex-none" />
              Sobrecalentar
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <label htmlFor="device-ip" className="text-sm font-medium">
            IP local del ESP32-C3
          </label>
          <div className="relative">
            <input
              id="device-ip"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              spellCheck={false}
              className="input num pr-10 font-mono"
              value={deviceIp}
              onChange={(event) => onIpChange(event.target.value)}
              placeholder="192.168.1.45"
            />
            <span
              className={`absolute top-1/2 right-3.5 size-2.5 -translate-y-1/2 rounded-full ${connected ? 'bg-ok' : 'bg-danger'}`}
              title={connected ? 'Conectado' : 'Desconectado'}
            />
          </div>
          <p className="text-xs text-muted">
            Consulta <code className="font-mono text-ink">GET /status</code> cada 2 s y envía
            comandos por <code className="font-mono text-ink">POST /control</code>.
          </p>
        </div>
      )}

    </section>
  );
}
