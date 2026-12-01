import { useEffect } from 'react';
import AlertBanner from './components/AlertBanner';
import ConnectionBar from './components/ConnectionBar';
import ControlPanel from './components/ControlPanel';
import JsonInspector from './components/JsonInspector';
import MetricCard from './components/MetricCard';
import TemperatureChart from './components/TemperatureChart';
import TemperatureGauge from './components/TemperatureGauge';
import {
  ClockIcon,
  DownloadIcon,
  FanIcon,
  FlameIcon,
  MoonIcon,
  PauseIcon,
  SnowflakeIcon,
  SunIcon,
  ThermometerIcon,
  WifiIcon,
} from './components/icons';
import { useIncubator } from './hooks/useIncubator';
import { useTheme } from './hooks/useTheme';
import { computeAlerts, overheatLevel } from './lib/alerts';
import { downloadCsv, formatRssi, formatUptime } from './lib/format';
import { modeStyle, normalizeMode } from './lib/modes';

const RSSI_BARS = { excellent: 4, good: 3, fair: 2, poor: 1, offline: 0 };

function SignalBars({ quality }) {
  const level = RSSI_BARS[quality] ?? 0;
  const color = level >= 3 ? 'bg-ok' : level === 2 ? 'bg-warn' : 'bg-danger';
  return (
    <div className="flex h-5 items-end gap-1" aria-hidden="true">
      {[1, 2, 3, 4].map((bar) => (
        <span
          key={bar}
          className={`w-1.5 rounded-sm ${bar <= level ? color : 'bg-line'}`}
          style={{ height: `${bar * 25}%` }}
        />
      ))}
    </div>
  );
}

function ProgressBar({ value, max, className }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
      <div className={`h-full rounded-full transition-[width] duration-500 ${className}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export default function App() {
  const incubator = useIncubator();
  const { theme, toggleTheme } = useTheme();
  const { status } = incubator;
  const mode = normalizeMode(status.actuators.peltier_bts7960.mode);
  const style = modeStyle(mode);
  const pwm = status.actuators.peltier_bts7960.current_pwm;
  const rssi = formatRssi(status.device.wifi_rssi);
  const fanOn = Boolean(status.actuators.fan?.is_on ?? status.actuators.fan_mosfet?.is_on);
  const fanDirect = Boolean(status.actuators.fan?.direct_power);
  const peltierPins = status.actuators.peltier_bts7960;
  const systemEnabled = status.control.system_enabled;
  const stale = !incubator.simulationMode && !incubator.connected;
  const overheat = stale ? null : overheatLevel(status);

  const alerts = computeAlerts({
    status,
    simulationMode: incubator.simulationMode,
    connected: incubator.connected,
    connectionError: incubator.connectionError,
    deviceIp: incubator.deviceIp,
  });
  const urgent = alerts.filter((a) => a.severity !== 'info');

  // Muestra los avisos también en el título de la pestaña.
  const tabTitle = urgent.length ? `⚠ ${urgent[0].title} · Incubadora` : 'Incubadora ESP32-C3';
  useEffect(() => {
    document.title = tabTitle;
  }, [tabTitle]);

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

  async function send(params) {
    try {
      await incubator.sendCommand(params);
      return true;
    } catch {
      /* El error de red ya se muestra en la tarjeta de conexión. */
      return false;
    }
  }

  const alertActions = {
    'esp-offline': { label: 'Usar simulación', onClick: () => incubator.setSimulationMode(true) },
    ...(incubator.simulationMode && {
      'sensor-missing': { label: 'Restaurar sensor', onClick: () => incubator.simulateDhtFault(false) },
    }),
    ...(overheat === 'critical' && systemEnabled && {
      overheat: { label: 'Apagar placa', onClick: () => send({ system_enabled: false }) },
    }),
  };

  const ModeIcon = mode === 'CALENTANDO' ? FlameIcon : mode === 'ENFRIANDO' ? SnowflakeIcon : PauseIcon;
  const liveTone = incubator.simulationMode ? 'text-brand' : incubator.connected ? 'text-ok' : 'text-danger';
  const headerLabel = stale ? 'ESP32-C3 no detectada' : incubator.connectionLabel;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="grid size-10 flex-none place-items-center rounded-xl bg-gradient-to-br from-brand to-cold text-white shadow-md shadow-brand/25">
            <ThermometerIcon size={20} />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-semibold tracking-tight sm:text-lg">
              Incubadora de laboratorio
            </h1>
            <p className="truncate text-xs text-muted">
              {status.device.board} · <span className="font-mono">{status.device.id}</span>
            </p>
          </div>

          <span className={`hidden items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium md:inline-flex ${liveTone}`}>
            <span className="live-dot" />
            <span className={stale ? 'text-danger' : 'text-ink'}>{headerLabel}</span>
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            className="icon-btn"
            aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro'}
            title={theme === 'dark' ? 'Tema claro' : 'Tema oscuro'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
          <button type="button" onClick={exportHistory} className="btn btn-ghost" title="Exportar historial CSV">
            <DownloadIcon size={16} />
            <span className="hidden sm:inline">Exportar CSV</span>
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="min-w-0 space-y-5">
          <AlertBanner alerts={alerts} actions={alertActions} />

          <div
            className={`relative space-y-5 transition-[opacity,filter] duration-300 ${stale ? 'pointer-events-none opacity-45 grayscale' : ''}`}
            aria-hidden={stale || undefined}
          >
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
            <TemperatureGauge
              temperature={status.sensors.dht22.temperature_c}
              target={status.control.target_temp_c}
              hysteresis={status.control.hysteresis_c}
              mode={mode}
              sensorOk={status.sensors.dht22.sensor_ok}
              systemEnabled={systemEnabled}
              overheat={overheat}
              sensorPin={status.sensors.dht22.pin}
            />

            <div className="grid grid-cols-2 gap-4">
              <MetricCard
                label="Peltier"
                value={style.label}
                hint={`BTS7960 · ${mode === 'ENFRIANDO' ? `LPWM IO${peltierPins.lpwm_pin}` : `RPWM IO${peltierPins.rpwm_pin}`}`}
                icon={ModeIcon}
                tone={style.tone}
              >
                <div className="mb-1.5 flex justify-between text-[11px] text-muted">
                  <span>PWM</span>
                  <span className="num font-semibold text-ink">{pwm} / 255</span>
                </div>
                <ProgressBar
                  value={pwm}
                  max={255}
                  className={mode === 'CALENTANDO' ? 'bg-heat' : mode === 'ENFRIANDO' ? 'bg-cold' : 'bg-ok'}
                />
              </MetricCard>

              <MetricCard
                label="Ventilador"
                value={fanOn ? 'Encendido' : 'Apagado'}
                hint={fanDirect ? 'Conexión directa · 12 V' : 'MOSFET · 12 V'}
                icon={FanIcon}
                tone={fanOn ? 'brand' : 'muted'}
              >
                <div className="flex items-center gap-2 text-[11px] text-muted">
                  <span className={`size-2 rounded-full ${fanOn ? 'bg-ok' : 'bg-subtle'}`} />
                  {fanOn ? 'Circulación de aire activa' : 'Sin circulación'}
                </div>
              </MetricCard>

              <MetricCard
                label="Wi-Fi"
                value={Number.isFinite(Number(status.device.wifi_rssi)) ? status.device.wifi_rssi : '—'}
                unit="dBm"
                hint={`Señal ${rssi.label.toLowerCase()}`}
                icon={WifiIcon}
                tone={RSSI_BARS[rssi.quality] >= 3 ? 'ok' : RSSI_BARS[rssi.quality] === 2 ? 'warn' : 'danger'}
              >
                <SignalBars quality={rssi.quality} />
              </MetricCard>

              <MetricCard
                label="Actividad"
                value={formatUptime(status.device.uptime_sec)}
                hint="Desde el último reinicio"
                icon={ClockIcon}
                tone="muted"
              >
                <div className="flex items-center gap-2 text-[11px] text-muted">
                  <span className={`size-2 rounded-full ${systemEnabled ? 'bg-ok' : 'bg-danger'}`} />
                  {systemEnabled ? 'Sistema operativo' : 'Sistema detenido'}
                </div>
              </MetricCard>
            </div>
          </div>

          <TemperatureChart history={incubator.history} />
          </div>
          <JsonInspector lastReceived={incubator.lastReceived} lastSent={incubator.lastSent} />
        </div>

        <aside className="space-y-5 lg:sticky lg:top-[5.25rem] lg:self-start">
          <ControlPanel
            status={status}
            busy={incubator.busy}
            onApply={send}
            onEmergency={(enabled, form) =>
              send({
                system_enabled: enabled,
                target_temp_c: Number(form?.target_temp_c ?? status.control.target_temp_c),
                hysteresis_c: Number(form?.hysteresis_c ?? status.control.hysteresis_c),
                max_pwm: Number(form?.max_pwm ?? status.control.max_pwm),
                fan_enabled: form?.fan_enabled ?? fanOn,
              })
            }
          />
          <ConnectionBar
            simulationMode={incubator.simulationMode}
            onToggleSimulation={incubator.setSimulationMode}
            deviceIp={incubator.deviceIp}
            onIpChange={incubator.persistIp}
            connected={incubator.connected}
            onSimulateFault={incubator.simulateDhtFault}
            onSimulateOverheat={incubator.simulateOverheat}
            sensorFault={status.alerts.dht22_fault}
          />
        </aside>
      </main>

      <footer className="mx-auto max-w-7xl px-4 pb-8 text-center text-xs text-subtle sm:px-6">
        ESP32-C3 SuperMini · DHT22 · Peltier con puente H BTS7960
      </footer>
    </div>
  );
}
