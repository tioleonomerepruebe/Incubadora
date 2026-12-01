import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { describeNetworkError, fetchStatus, postControl } from '../lib/esp32Api';
import {
  applyControl,
  createInitialStatus,
  setSensorFault,
  tickSimulation,
} from '../lib/simulator';

const POLL_MS = 2000;
const HISTORY_LIMIT = 180;
const IP_STORAGE_KEY = 'incubadora_esp32_ip';
const OVERHEAT_SIM_DELTA_C = 5;

function historyPoint(status) {
  return {
    time: new Date().toLocaleTimeString('es-AR', { hour12: false }),
    timestamp: new Date().toISOString(),
    temperature: status.sensors.dht22.temperature_c,
    target: status.control.target_temp_c,
    hysteresis: status.control.hysteresis_c,
    bandLow: status.control.target_temp_c - status.control.hysteresis_c,
    bandHigh: status.control.target_temp_c + status.control.hysteresis_c,
    mode: status.actuators.peltier_bts7960.mode,
    pwm: status.actuators.peltier_bts7960.current_pwm,
  };
}

export function useIncubator() {
  const [simulationMode, setSimulationMode] = useState(true);
  const [deviceIp, setDeviceIp] = useState(
    () => localStorage.getItem(IP_STORAGE_KEY) || '192.168.1.45',
  );
  const [status, setStatus] = useState(() => createInitialStatus());
  const [history, setHistory] = useState([]);
  const [lastReceived, setLastReceived] = useState(null);
  const [lastSent, setLastSent] = useState(null);
  const [connectionError, setConnectionError] = useState(null);
  const [connected, setConnected] = useState(false);
  const [busy, setBusy] = useState(false);
  const [lastSeenAt, setLastSeenAt] = useState(null);
  const hiddenTempRef = useRef(25.4);
  const statusRef = useRef(status);
  const abortRef = useRef(null);
  const pendingRef = useRef(false);

  const persistIp = useCallback((value) => {
    setDeviceIp(value);
    localStorage.setItem(IP_STORAGE_KEY, value);
  }, []);

  const pushStatus = useCallback((nextStatus, { recordHistory = true } = {}) => {
    statusRef.current = nextStatus;
    setStatus(nextStatus);
    setLastReceived(nextStatus);
    if (!recordHistory) return;
    setHistory((prev) => {
      const next = [...prev, historyPoint(nextStatus)];
      return next.slice(-HISTORY_LIMIT);
    });
  }, []);

  const sendCommand = useCallback(
    async (params) => {
      const payload = {
        command: 'SET_PARAMETERS',
        params,
      };
      setLastSent(payload);

      if (simulationMode) {
        pushStatus(applyControl(statusRef.current, params), { recordHistory: false });
        return;
      }

      setBusy(true);
      try {
        const next = await postControl(deviceIp, payload);
        setConnectionError(null);
        setConnected(true);
        setLastSeenAt(Date.now());
        pushStatus(next);
      } catch (error) {
        setConnected(false);
        setConnectionError(describeNetworkError(error));
        throw error;
      } finally {
        setBusy(false);
      }
    },
    [deviceIp, pushStatus, simulationMode],
  );

  const simulateDhtFault = useCallback(
    (fault) => {
      pushStatus(setSensorFault(statusRef.current, fault), { recordHistory: false });
    },
    [pushStatus],
  );

  // Simulación: fuerza un pico de temperatura para probar el aviso de sobrecalentamiento.
  const simulateOverheat = useCallback(() => {
    const { target_temp_c, hysteresis_c } = statusRef.current.control;
    hiddenTempRef.current = target_temp_c + hysteresis_c + OVERHEAT_SIM_DELTA_C;
  }, []);

  useEffect(() => {
    if (!simulationMode) return undefined;

    setConnected(true);
    setConnectionError(null);
    const initial = createInitialStatus();
    hiddenTempRef.current = initial.sensors.dht22.temperature_c;
    pushStatus(initial);
    setHistory([historyPoint(initial)]);

    const id = setInterval(() => {
      const { status: next, hiddenTemp } = tickSimulation(
        statusRef.current,
        hiddenTempRef.current,
      );
      hiddenTempRef.current = hiddenTemp;
      pushStatus(next);
    }, POLL_MS);

    return () => clearInterval(id);
  }, [pushStatus, simulationMode]);

  useEffect(() => {
    if (simulationMode) return undefined;

    setConnected(false);
    setLastSeenAt(null);
    setHistory([]);
    pendingRef.current = false;
    const poll = async () => {
      // Si la consulta anterior sigue colgada, la placa no respondió a tiempo.
      if (pendingRef.current) {
        setConnected(false);
        setConnectionError('La placa no respondió en 2 s. Verificá que esté encendida y en la misma red Wi-Fi.');
      }
      abortRef.current?.abort();
      pendingRef.current = true;
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const next = await fetchStatus(deviceIp, { signal: controller.signal });
        pendingRef.current = false;
        setConnectionError(null);
        setConnected(true);
        setLastSeenAt(Date.now());
        pushStatus(next);
      } catch (error) {
        if (error?.name === 'AbortError') return;
        pendingRef.current = false;
        setConnected(false);
        setConnectionError(describeNetworkError(error));
      }
    };

    poll();
    const id = setInterval(poll, POLL_MS);
    return () => {
      clearInterval(id);
      abortRef.current?.abort();
    };
  }, [deviceIp, pushStatus, simulationMode]);

  const connectionLabel = useMemo(() => {
    if (simulationMode) return 'Simulación local';
    if (connected) return `ESP32-C3 · ${deviceIp}`;
    return 'Sin conexión';
  }, [connected, deviceIp, simulationMode]);

  return {
    simulationMode,
    setSimulationMode,
    deviceIp,
    persistIp,
    status,
    history,
    lastReceived,
    lastSent,
    connectionError,
    connected,
    busy,
    sendCommand,
    simulateDhtFault,
    simulateOverheat,
    lastSeenAt,
    connectionLabel,
  };
}
