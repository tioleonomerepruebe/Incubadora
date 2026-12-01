const TONES = {
  brand: 'bg-brand-soft text-brand',
  heat: 'bg-heat-soft text-heat',
  cold: 'bg-cold-soft text-cold',
  ok: 'bg-ok-soft text-ok',
  warn: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger',
  muted: 'bg-surface-2 text-muted',
};

export default function MetricCard({ label, value, unit, hint, icon: IconCmp, tone = 'brand', children }) {
  return (
    <article className="card flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">{label}</p>
        {IconCmp ? (
          <span className={`grid size-8 place-items-center rounded-lg ${TONES[tone] ?? TONES.brand}`}>
            <IconCmp size={16} />
          </span>
        ) : null}
      </div>
      <div>
        <p className="num flex items-baseline gap-1 text-2xl font-semibold text-ink">
          <span className="truncate">{value}</span>
          {unit ? <span className="text-sm font-medium text-muted">{unit}</span> : null}
        </p>
        {hint ? <p className="mt-0.5 truncate text-xs text-muted">{hint}</p> : null}
      </div>
      {children ? <div className="mt-auto">{children}</div> : null}
    </article>
  );
}
