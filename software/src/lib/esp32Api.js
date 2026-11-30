function normalizeBaseUrl(ipOrUrl) {
  const raw = (ipOrUrl || '').trim();
  if (!raw) throw new Error('Ingresá la IP local del ESP32-C3.');
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw.replace(/\/+$/, '');
  }
  return `http://${raw.replace(/\/+$/, '')}`;
}

async function parseJsonResponse(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('La placa respondió con un cuerpo que no es JSON válido.');
  }
}

export async function fetchStatus(ipOrUrl, { signal } = {}) {
  const base = normalizeBaseUrl(ipOrUrl);
  const response = await fetch(`${base}/status`, {
    method: 'GET',
    signal,
  });
  if (!response.ok) {
    throw new Error(`GET /status falló (${response.status} ${response.statusText}).`);
  }
  return parseJsonResponse(response);
}

export async function postControl(ipOrUrl, payload, { signal } = {}) {
  const base = normalizeBaseUrl(ipOrUrl);
  const response = await fetch(`${base}/control`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });
  if (!response.ok) {
    throw new Error(`POST /control falló (${response.status} ${response.statusText}).`);
  }
  return parseJsonResponse(response);
}

export function describeNetworkError(error) {
  if (error?.name === 'AbortError') return 'La solicitud se canceló.';
  const message = error?.message || String(error);
  if (message.includes('Failed to fetch') || message.includes('NetworkError')) {
    return 'No se pudo conectar con el ESP32-C3. Verificá la IP, que la placa esté en la misma red Wi-Fi y que CORS siga habilitado.';
  }
  return message;
}
