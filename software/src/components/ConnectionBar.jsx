export default function ConnectionBar({
  simulationMode,
  onToggleSimulation,
  deviceIp,
  onIpChange,
  connected,
  connectionLabel,
  connectionError,
  onSimulateFault,
  sensorFault,
}) {
  return (
    <section className="panel">
      <div className="connection-head">
        <div>
          <p className="app-kicker">Enlace con hardware</p>
          <h2>{connectionLabel}</h2>
          <p className="panel-copy">
            {simulationMode
              ? 'Simulación local de temperatura, histéresis y sensor DHT22.'
              : 'Consulta GET /status cada 2 s y envía comandos por POST /control.'}
          </p>
        </div>

        <label className="toggle">
          <span>Modo simulación</span>
          <input
            type="checkbox"
            checked={simulationMode}
            onChange={(event) => onToggleSimulation(event.target.checked)}
          />
        </label>
      </div>

      {!simulationMode ? (
        <label className="field">
          <span>IP local del ESP32-C3</span>
          <input
            type="text"
            value={deviceIp}
            onChange={(event) => onIpChange(event.target.value)}
            placeholder="192.168.1.45"
          />
          <p className="hint" style={{ marginTop: 8 }}>
            Enlace: {connected ? 'conectado' : 'desconectado'}
          </p>
        </label>
      ) : (
        <div style={{ marginTop: 12 }}>
          <button type="button" onClick={() => onSimulateFault(!sensorFault)}>
            {sensorFault ? 'Restaurar sensor DHT22' : 'Simular fallo DHT22'}
          </button>
        </div>
      )}

      {connectionError ? (
        <p className="alert-panel" style={{ marginTop: 12, padding: 10 }}>
          {connectionError}
        </p>
      ) : null}
    </section>
  );
}
