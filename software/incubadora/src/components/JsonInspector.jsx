import { useState } from 'react';
import { CheckIcon, ChevronDownIcon, CodeIcon, CopyIcon } from './icons';

function JsonBlock({ title, method, value }) {
  const [copied, setCopied] = useState(false);
  const text = value ? JSON.stringify(value, null, 2) : null;

  async function copy() {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* portapapeles no disponible */
    }
  }

  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-xs font-medium text-muted">
          <span className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold ${method === 'GET' ? 'bg-ok-soft text-ok' : 'bg-brand-soft text-brand'}`}>
            {method}
          </span>
          {title}
        </p>
        <button
          type="button"
          onClick={copy}
          disabled={!text}
          className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-surface-2 hover:text-ink disabled:opacity-40"
        >
          {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
          {copied ? 'Copiado' : 'Copiar'}
        </button>
      </div>
      <pre className="code-block">{text ?? 'Sin datos todavía.'}</pre>
    </div>
  );
}

export default function JsonInspector({ lastReceived, lastSent }) {
  const [open, setOpen] = useState(false);

  return (
    <section className="card">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full cursor-pointer items-center gap-3 p-5 text-left"
      >
        <span className="grid size-10 place-items-center rounded-xl bg-surface-2 text-muted">
          <CodeIcon size={20} />
        </span>
        <span className="flex-1">
          <span className="block text-base font-semibold">Inspector JSON</span>
          <span className="block text-xs text-muted">Último payload recibido y enviado a la placa</span>
        </span>
        <ChevronDownIcon size={18} className={`text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open ? (
        <div className="fade-up grid gap-4 border-t border-line p-5 md:grid-cols-2">
          <JsonBlock method="GET" title="/status · recibido" value={lastReceived} />
          <JsonBlock method="POST" title="/control · enviado" value={lastSent} />
        </div>
      ) : null}
    </section>
  );
}
