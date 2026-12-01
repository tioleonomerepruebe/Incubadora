import { FlameIcon, PowerIcon, ThermometerAlertIcon, WifiOffIcon } from './icons';

const ICONS = {
  'esp-offline': WifiOffIcon,
  'sensor-missing': ThermometerAlertIcon,
  overheat: FlameIcon,
  'system-off': PowerIcon,
};

const SEVERITY = {
  critical: {
    box: 'border-danger/35 bg-danger-soft',
    icon: 'bg-danger text-white shadow-lg shadow-danger/30',
    title: 'text-danger',
    tag: 'bg-danger text-white',
    tagText: 'Crítico',
    btn: 'bg-danger text-white hover:brightness-110',
  },
  warning: {
    box: 'border-warn/35 bg-warn-soft',
    icon: 'bg-warn text-white shadow-lg shadow-warn/30',
    title: 'text-warn',
    tag: 'bg-warn text-white',
    tagText: 'Atención',
    btn: 'bg-warn text-white hover:brightness-110',
  },
  info: {
    box: 'border-line bg-surface',
    icon: 'bg-surface-2 text-muted',
    title: 'text-ink',
    tag: 'bg-surface-2 text-muted',
    tagText: 'Info',
    btn: 'btn-ghost',
  },
};

export default function AlertBanner({ alerts, actions = {} }) {
  if (!alerts?.length) return null;

  return (
    <section className="space-y-3" aria-live="assertive">
      {alerts.map((alert) => {
        const s = SEVERITY[alert.severity] ?? SEVERITY.info;
        const IconCmp = ICONS[alert.id] ?? ThermometerAlertIcon;
        const action = actions[alert.id];
        return (
          <article
            key={alert.id}
            role={alert.severity === 'info' ? 'status' : 'alert'}
            className={`fade-up flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${s.box}`}
          >
            <div className="flex min-w-0 flex-1 gap-3.5">
              <span
                className={`relative grid size-11 flex-none place-items-center rounded-xl ${s.icon}`}
              >
                <IconCmp size={20} />
                {alert.severity === 'critical' ? (
                  <span className="absolute -top-1 -right-1 size-3 rounded-full border-2 border-surface bg-danger">
                    <span className="absolute inset-0 animate-ping rounded-full bg-danger" />
                  </span>
                ) : null}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className={`text-sm font-bold ${s.title}`}>{alert.title}</p>
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${s.tag}`}>
                    {s.tagText}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-ink/75">{alert.detail}</p>
              </div>
            </div>
            {action ? (
              <button type="button" onClick={action.onClick} className={`btn h-9 flex-none self-start sm:self-center ${s.btn}`}>
                {action.label}
              </button>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}
