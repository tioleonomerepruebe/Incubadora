export function formatUptime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function formatRssi(rssi) {
  const value = Number(rssi);
  if (!Number.isFinite(value)) return { label: 'Sin señal', quality: 'offline' };
  if (value >= -50) return { label: 'Excelente', quality: 'excellent' };
  if (value >= -60) return { label: 'Buena', quality: 'good' };
  if (value >= -70) return { label: 'Regular', quality: 'fair' };
  return { label: 'Débil', quality: 'poor' };
}

export function formatNumber(value, digits = 1) {
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  return n.toFixed(digits);
}

export function peltierLabel(mode) {
  switch (mode) {
    case 'HEATING':
    case 'CALENTANDO':
      return 'Calentando';
    case 'COOLING':
    case 'ENFRIANDO':
      return 'Enfriando';
    default:
      return 'Estable / inactivo';
  }
}

export function downloadCsv(filename, rows) {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell ?? '');
          if (/[",\n]/.test(text)) return `"${text.replaceAll('"', '""')}"`;
          return text;
        })
        .join(','),
    )
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
