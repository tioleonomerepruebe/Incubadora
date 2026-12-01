// Normaliza el modo del Peltier y define su presentación visual.

const MODE_ALIASES = {
  HEATING: 'CALENTANDO',
  COOLING: 'ENFRIANDO',
};

export function normalizeMode(raw) {
  return MODE_ALIASES[raw] ?? raw ?? 'IDLE';
}

export const MODE_STYLES = {
  CALENTANDO: {
    label: 'Calentando',
    tone: 'heat',
    text: 'text-heat',
    soft: 'bg-heat-soft',
    description: 'Peltier en modo calor (RPWM)',
  },
  ENFRIANDO: {
    label: 'Enfriando',
    tone: 'cold',
    text: 'text-cold',
    soft: 'bg-cold-soft',
    description: 'Peltier en modo frío (LPWM)',
  },
  IDLE: {
    label: 'En reposo',
    tone: 'ok',
    text: 'text-ok',
    soft: 'bg-ok-soft',
    description: 'Dentro de la banda de histéresis',
  },
};

export function modeStyle(mode) {
  return MODE_STYLES[mode] ?? MODE_STYLES.IDLE;
}
