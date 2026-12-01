const AMBIENT_C = 24.0;
const TICK_SEC = 2;

export function createInitialStatus() {
  return {
    device: {
      id: 'incubadora_esp32c3_01',
      board: 'ESP32-C3 SuperMini',
      uptime_sec: 0,
      wifi_rssi: -52,
    },
    sensors: {
      dht22: {
        pin: 9,
        temperature_c: 25.4,
        sensor_ok: true,
      },
    },
    actuators: {
      peltier_bts7960: {
        rpwm_pin: 7,
        lpwm_pin: 8,
        mode: 'IDLE',
        current_pwm: 0,
      },
      fan: {
        direct_power: true,
        is_on: true,
      },
    },
    control: {
      system_enabled: true,
      target_temp_c: 37.0,
      hysteresis_c: 0.5,
      max_pwm: 180,
      fan_enabled: true,
    },
    alerts: {
      dht22_fault: false,
      emergency_cutoff: false,
    },
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function resolveMode(status, actualTemp) {
  const { system_enabled, target_temp_c, hysteresis_c } = status.control;
  if (!system_enabled || status.alerts.dht22_fault) return 'IDLE';
  if (actualTemp < target_temp_c - hysteresis_c) return 'CALENTANDO';
  if (actualTemp > target_temp_c + hysteresis_c) return 'ENFRIANDO';
  return 'IDLE';
}

export function applyControl(status, params) {
  const next = structuredClone(status);
  const target = Number(params.target_temp_c);
  const hysteresis = Number(params.hysteresis_c);
  const maxPwm = Number(params.max_pwm);

  if (typeof params.system_enabled === 'boolean') {
    next.control.system_enabled = params.system_enabled;
  }
  if (Number.isFinite(target)) {
    next.control.target_temp_c = clamp(target, 10, 50);
  }
  if (Number.isFinite(hysteresis)) {
    next.control.hysteresis_c = clamp(hysteresis, 0.1, 5);
  }
  if (Number.isFinite(maxPwm)) {
    next.control.max_pwm = clamp(Math.round(maxPwm), 0, 255);
  }
  // fan_enabled se ignora: el ventilador va conectado directo a 12 V, igual que en el firmware.
  if (!next.control.system_enabled || next.alerts.dht22_fault) {
    next.alerts.emergency_cutoff = true;
    next.actuators.peltier_bts7960.mode = 'IDLE';
    next.actuators.peltier_bts7960.current_pwm = 0;
  } else {
    next.alerts.emergency_cutoff = false;
  }
  return next;
}

export function setSensorFault(status, fault) {
  const next = structuredClone(status);
  next.alerts.dht22_fault = fault;
  next.sensors.dht22.sensor_ok = !fault;
  if (fault) {
    next.sensors.dht22.temperature_c = null;
    next.alerts.emergency_cutoff = true;
    next.actuators.peltier_bts7960.mode = 'IDLE';
    next.actuators.peltier_bts7960.current_pwm = 0;
  } else if (next.control.system_enabled) {
    next.alerts.emergency_cutoff = false;
    if (next.sensors.dht22.temperature_c == null) {
      next.sensors.dht22.temperature_c = AMBIENT_C + 1;
    }
  }
  return next;
}

export function tickSimulation(status, hiddenTemp) {
  const next = structuredClone(status);
  next.device.uptime_sec += TICK_SEC;
  next.device.wifi_rssi = clamp(-48 + Math.round((Math.random() - 0.5) * 8), -72, -40);

  let temp = hiddenTemp;
  const pwmRatio = next.control.max_pwm / 255;
  const fanLeak = next.actuators.fan.is_on ? 1.15 : 1;

  if (next.alerts.dht22_fault || !next.control.system_enabled) {
    next.alerts.emergency_cutoff = true;
    next.actuators.peltier_bts7960.mode = 'IDLE';
    next.actuators.peltier_bts7960.current_pwm = 0;
    temp += (AMBIENT_C - temp) * 0.012 * fanLeak;
  } else {
    next.alerts.emergency_cutoff = false;
    const mode = resolveMode(next, temp);
    next.actuators.peltier_bts7960.mode = mode;
    if (mode === 'CALENTANDO') {
      next.actuators.peltier_bts7960.current_pwm = next.control.max_pwm;
      temp += 0.22 * pwmRatio + (Math.random() - 0.5) * 0.04;
    } else if (mode === 'ENFRIANDO') {
      next.actuators.peltier_bts7960.current_pwm = next.control.max_pwm;
      temp -= 0.18 * pwmRatio * fanLeak + (Math.random() - 0.5) * 0.04;
    } else {
      next.actuators.peltier_bts7960.current_pwm = 0;
      temp += (AMBIENT_C - temp) * 0.006 * fanLeak + (Math.random() - 0.5) * 0.03;
    }
  }

  temp = clamp(temp, 5, 60);
  next.sensors.dht22.sensor_ok = !next.alerts.dht22_fault;
  if (!next.alerts.dht22_fault) {
    next.sensors.dht22.temperature_c = Number(temp.toFixed(1));
  } else {
    next.sensors.dht22.temperature_c = null;
  }

  return { status: next, hiddenTemp: temp };
}
