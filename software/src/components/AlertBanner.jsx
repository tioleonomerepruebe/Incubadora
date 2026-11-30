export default function AlertBanner({ alerts }) {
  const items = [];
  if (alerts?.dht22_fault) {
    items.push({
      title: 'Fallo del sensor DHT22',
      detail: 'Lectura inválida. El firmware corta la salida térmica por seguridad.',
    });
  }
  if (alerts?.emergency_cutoff) {
    items.push({
      title: 'Corte de emergencia activo',
      detail: 'La placa está apagada o el sensor falló. PWM en 0.',
    });
  }

  if (items.length === 0) return null;

  return (
    <section className="panel alert-panel">
      <p className="app-kicker">Alertas</p>
      <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>
        {items.map((item) => (
          <li key={item.title} style={{ marginBottom: 8 }}>
            <strong>{item.title}</strong>
            <p className="hint" style={{ margin: '2px 0 0' }}>
              {item.detail}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
