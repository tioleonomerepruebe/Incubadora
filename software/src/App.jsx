import AlertBanner from './components/AlertBanner';
import ConnectionBar from './components/ConnectionBar';
import ControlPanel from './components/ControlPanel';
import JsonInspector from './components/JsonInspector';
import MetricCard from './components/MetricCard';
import TemperatureChart from './components/TemperatureChart';
import { useIncubator } from './hooks/useIncubator';
import { downloadCsv, formatNumber, formatRssi, formatUptime, peltierLabel } from './lib/format';

const MODE_ALIASES = {
  HEATING: 'CALENTANDO',
  COOLING: 'ENFRIANDO',
};

export default function App() {
  const incubator = useIncubator();
  const { status } = incubator;
  const rawMode = status.actuators.peltier_bts7960.mode;
  const mode = MODE_ALIASES[rawMode] ?? rawMode;
  const rssi = formatRssi(status.device.wifi_rssi);

  function exportHistory() {
    const rows = [
      ['timestamp', 'temperatura_c', 'objetivo_c', 'modo_peltier', 'pwm'],
      ...incubator.history.map((point) => [
        point.timestamp,
        point.temperature ?? '',
        point.target,
        point.mode,
        point.pwm,
      ]),
    ];
    downloadCsv(`incubadora-historial-${new Date().toISOString().slice(0, 19).replaceAll(':', '-')}.csv`, rows);
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-sky-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-sky-600">
              Laboratorio · incubación
            </p>
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              Incubadora ESP32-C3
            </h1>
            <p className="text-sm text-slate-500">
              {status.device.board} · {status.device.id}
            </p>
          </div>
          <button
            type="button"
            onClick={exportHistory}
            className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2 text-sm font-medium text-sky-800 hover:bg-sky-100"
          >
            Exportar historial CSV
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-4 px-4 py-6 lg:grid-cols-[1.7fr_1fr]">
        <div className="space-y-4">
          <ConnectionBar
            simulationMode={incubator.simulationMode}
            onToggleSimulation={incubator.setSimulationMode}
            deviceIp={incubator.deviceIp}
            onIpChange={incubator.persistIp}
            connected={incubator.connected}
            connectionLabel={incubator.connectionLabel}
            connectionError={incubator.connectionError}
            onSimulateFault={incubator.simulateDhtFault}
            sensorFault={status.alerts.dht22_fault}
          />

          <AlertBanner alerts={status.alerts} />

          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <MetricCard
              label="Temperatura"
              value={formatNumber(status.sensors.dht22.temperature_c)}
              unit="°C"
              hint={status.sensors.dht22.sensor_ok ? 'DHT22 IO4' : 'Sensor no válido'}
              accent={mode === 'CALENTANDO' ? 'rose' : 'sky'}
            />
            <MetricCard
              label="Objetivo"
              value={formatNumber(status.control.target_temp_c)}
              unit="°C"
              hint={`Histéresis ±${formatNumber(status.control.hysteresis_c)} °C`}
              accent="rose"
            />
            <MetricCard
              label="Puente H BTS7960"
              value={peltierLabel(mode)}
              hint={`PWM ${status.actuators.peltier_bts7960.current_pwm} · RPWM IO2 / LPWM IO3`}
              accent={mode === 'CALENTANDO' ? 'rose' : mode === 'ENFRIANDO' ? 'sky' : 'slate'}
            />
          </section>

          <section className="grid gap-3 sm:grid-cols-3">
            <MetricCard
              label="Ventilador MOSFET"
              value={status.actuators.fan_mosfet.is_on ? 'Encendido' : 'Apagado'}
              hint="SIG IO10 · 12 V"
            />
            <MetricCard
              label="Wi-Fi RSSI"
              value={`${status.device.wifi_rssi} dBm`}
              hint={rssi.label}
            />
            <MetricCard
              label="Tiempo de actividad"
              value={formatUptime(status.device.uptime_sec)}
              hint="uptime_sec"
              accent="slate"
            />
          </section>

          <TemperatureChart history={incubator.history} />
          <JsonInspector lastReceived={incubator.lastReceived} lastSent={incubator.lastSent} />
        </div>

        <ControlPanel
          status={status}
          busy={incubator.busy}
          onApply={async (params) => {
            try {
              await incubator.sendCommand(params);
            } catch {
              /* El error de red ya se muestra en la barra de conexión. */
            }
          }}
          onEmergency={async (enabled, form) => {
            try {
              await incubator.sendCommand({
                system_enabled: enabled,
                target_temp_c: Number(form?.target_temp_c ?? status.control.target_temp_c),
                hysteresis_c: Number(form?.hysteresis_c ?? status.control.hysteresis_c),
                max_pwm: Number(form?.max_pwm ?? status.control.max_pwm),
                fan_enabled: form?.fan_enabled ?? status.actuators.fan_mosfet.is_on,
              });
            } catch {
              /* El error de red ya se muestra en la barra de conexión. */
            }
          }}
        />
      </main>
    </div>
  );
}
