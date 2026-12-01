// Calcula los avisos que se muestran en el panel.

/** Grados por encima del tope de la banda para avisar sobrecalentamiento. */
export const OVERHEAT_WARN_MARGIN_C = 1.5;
/** Grados por encima del tope de la banda para considerarlo crítico. */
export const OVERHEAT_CRITICAL_MARGIN_C = 3;

export function overheatLevel(status) {
  const temp = status.sensors.dht22.temperature_c;
  if (!status.sensors.dht22.sensor_ok || !Number.isFinite(temp)) return null;
  const top = status.control.target_temp_c + status.control.hysteresis_c;
  if (temp >= top + OVERHEAT_CRITICAL_MARGIN_C) return 'critical';
  if (temp >= top + OVERHEAT_WARN_MARGIN_C) return 'warning';
  return null;
}

/**
 * Devuelve la lista de avisos ordenada por severidad.
 * Cada aviso: { id, severity: 'critical' | 'warning' | 'info', title, detail }
 */
export function computeAlerts({ status, simulationMode, connected, connectionError, deviceIp }) {
  const alerts = [];

  // 1. ESP32 no detectada: si no hay enlace, el resto de los datos está desactualizado.
  if (!simulationMode && !connected) {
    alerts.push({
      id: 'esp-offline',
      severity: 'critical',
      title: 'No se detecta la ESP32-C3',
      detail:
        connectionError ??
        `Buscando la placa en ${deviceIp || 'la IP indicada'}… Verificá que esté encendida y en la misma red Wi-Fi.`,
    });
    return alerts;
  }

  // 2. Sensor DHT22 no detectado.
  if (status.alerts?.dht22_fault || !status.sensors.dht22.sensor_ok) {
    alerts.push({
      id: 'sensor-missing',
      severity: 'critical',
      title: 'No se detecta el sensor DHT22',
      detail:
        `La placa no recibe lectura del sensor (IO${status.sensors.dht22.pin ?? '?'}). Revisá el cableado y la alimentación. El Peltier queda apagado por seguridad.`,
    });
  }

  // 3. Sobrecalentamiento.
  const level = overheatLevel(status);
  if (level) {
    const temp = status.sensors.dht22.temperature_c;
    const top = status.control.target_temp_c + status.control.hysteresis_c;
    alerts.push({
      id: 'overheat',
      severity: level,
      title: level === 'critical' ? 'Sobrecalentamiento crítico' : 'Temperatura elevada',
      detail: `La cámara está a ${temp.toFixed(1)} °C, ${(temp - top).toFixed(1)} °C por encima del tope de la banda (${top.toFixed(1)} °C). ${
        status.control.system_enabled
          ? 'El Peltier está enfriando; si no baja, apagá la placa.'
          : 'La placa está apagada: el Peltier no puede enfriar.'
      }`,
    });
  }

  // Informativo: placa apagada desde el panel.
  if (!status.control.system_enabled) {
    alerts.push({
      id: 'system-off',
      severity: 'info',
      title: 'Placa apagada desde el panel',
      detail: 'El lazo térmico está detenido y el PWM del Peltier en 0.',
    });
  }

  return alerts;
}
