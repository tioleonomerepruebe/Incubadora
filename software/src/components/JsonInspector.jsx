import { useState } from 'react';

function JsonBlock({ title, value }) {
  return (
    <div>
      <p className="app-kicker">{title}</p>
      <pre className="json-view">
        {value ? JSON.stringify(value, null, 2) : 'Sin datos todavía.'}
      </pre>
    </div>
  );
}

export default function JsonInspector({ lastReceived, lastSent }) {
  const [open, setOpen] = useState(false);

  return (
    <section className="panel">
      <button type="button" className="json-toggle" onClick={() => setOpen((value) => !value)}>
        <span>
          <strong className="panel-title">Inspector JSON</strong>
          <span className="hint" style={{ display: 'block' }}>
            Último payload recibido y enviado.
          </span>
        </span>
        <span>{open ? 'Ocultar' : 'Mostrar'}</span>
      </button>
      {open ? (
        <div className="json-grid">
          <JsonBlock title="GET /status · recibido" value={lastReceived} />
          <JsonBlock title="POST /control · enviado" value={lastSent} />
        </div>
      ) : null}
    </section>
  );
}
