// Íconos SVG inline (trazo 1.75, estilo lineal) para no sumar dependencias.

function Icon({ children, size = 18, className = '', ...props }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export const ThermometerIcon = (p) => (
  <Icon {...p}>
    <path d="M14 14.76V4.5a2 2 0 0 0-4 0v10.26a4 4 0 1 0 4 0Z" />
    <path d="M12 9v8" />
  </Icon>
);

export const FlameIcon = (p) => (
  <Icon {...p}>
    <path d="M12 3c.5 3-2 4.5-2 7a2 2 0 0 0 4 0c0-.6-.2-1.2-.5-1.7C16 9.5 18 12 18 15a6 6 0 0 1-12 0c0-4.5 4-6.5 6-12Z" />
  </Icon>
);

export const SnowflakeIcon = (p) => (
  <Icon {...p}>
    <path d="M12 2v20M4.9 6l14.2 12M19.1 6 4.9 18" />
    <path d="m9.5 3.5 2.5 2 2.5-2M9.5 20.5l2.5-2 2.5 2" />
  </Icon>
);

export const PauseIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M10 9v6M14 9v6" />
  </Icon>
);

export const FanIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="1.6" />
    <path d="M12 10.4c-1-3.4.2-6.4 2.6-6.4 2.3 0 2.7 3.6-1.1 6.2" />
    <path d="M13.4 12.8c3.4.9 5.4 3.4 4.2 5.5-1.2 2-4.4.6-4.8-3.9" />
    <path d="M10.6 12.8c-2.5 2.5-5.7 3-6.9.9-1.1-2 1.8-4.2 5.9-2.4" />
  </Icon>
);

export const WifiIcon = (p) => (
  <Icon {...p}>
    <path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" />
    <path d="M2 9a14.5 14.5 0 0 1 20 0" />
    <circle cx="12" cy="19.5" r="0.6" fill="currentColor" />
  </Icon>
);

export const ClockIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Icon>
);

export const PowerIcon = (p) => (
  <Icon {...p}>
    <path d="M12 3v8" />
    <path d="M6.3 7.2a8 8 0 1 0 11.4 0" />
  </Icon>
);

export const DownloadIcon = (p) => (
  <Icon {...p}>
    <path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" />
  </Icon>
);

export const SunIcon = (p) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Icon>
);

export const MoonIcon = (p) => (
  <Icon {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
  </Icon>
);

export const AlertIcon = (p) => (
  <Icon {...p}>
    <path d="M10.3 3.9 2.4 17.5A2 2 0 0 0 4.1 20.5h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
    <path d="M12 9v4M12 17h.01" />
  </Icon>
);

export const ChevronDownIcon = (p) => (
  <Icon {...p}>
    <path d="m6 9 6 6 6-6" />
  </Icon>
);

export const CopyIcon = (p) => (
  <Icon {...p}>
    <rect x="9" y="9" width="11" height="11" rx="2" />
    <path d="M5 15V6a2 2 0 0 1 2-2h8" />
  </Icon>
);

export const CheckIcon = (p) => (
  <Icon {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
);

export const CpuIcon = (p) => (
  <Icon {...p}>
    <rect x="6" y="6" width="12" height="12" rx="2" />
    <rect x="9.5" y="9.5" width="5" height="5" rx="1" />
    <path d="M9 2.5V6M15 2.5V6M9 18v3.5M15 18v3.5M2.5 9H6M2.5 15H6M18 9h3.5M18 15h3.5" />
  </Icon>
);

export const CodeIcon = (p) => (
  <Icon {...p}>
    <path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
  </Icon>
);

export const SlidersIcon = (p) => (
  <Icon {...p}>
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </Icon>
);

export const PlugIcon = (p) => (
  <Icon {...p}>
    <path d="M9 3v4M15 3v4M7 7h10v4a5 5 0 0 1-10 0V7ZM12 16v5" />
  </Icon>
);

export const BeakerIcon = (p) => (
  <Icon {...p}>
    <path d="M9 3h6M10 3v6.5L4.6 18.4A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.4-2.6L14 9.5V3" />
    <path d="M7.5 15h9" />
  </Icon>
);

export const ChartIcon = (p) => (
  <Icon {...p}>
    <path d="M4 4v16h16" />
    <path d="m7.5 14.5 3.5-4 3 2.5 4.5-6" />
  </Icon>
);

export const ResetIcon = (p) => (
  <Icon {...p}>
    <path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5" />
    <path d="M4 4v4.5h4.5" />
  </Icon>
);

export const WifiOffIcon = (p) => (
  <Icon {...p}>
    <path d="M3 3l18 18" />
    <path d="M8.5 16a5 5 0 0 1 6-.8M5 12.5a10 10 0 0 1 4.2-2.4M14.5 10.1A10 10 0 0 1 19 12.5" />
    <path d="M2 9a14.5 14.5 0 0 1 4.3-2.9M10.7 4.6A14.5 14.5 0 0 1 22 9" />
    <circle cx="12" cy="19.5" r="0.6" fill="currentColor" />
  </Icon>
);

export const ThermometerAlertIcon = (p) => (
  <Icon {...p}>
    <path d="M12 14.76V4.5a2 2 0 0 0-4 0v10.26a4 4 0 1 0 4 0Z" />
    <path d="M18 7v5M18 16h.01" />
  </Icon>
);
