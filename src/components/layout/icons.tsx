const OUTLINE = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

const NAV_ICON_SIZE = 22;
const NAV_STROKE = 1.8;

type IconProps = Readonly<{ size?: number }>;

export function SearchIcon({ size = 18, strokeWidth = 2 }: IconProps & { strokeWidth?: number }) {
  return (
    <svg {...OUTLINE} width={size} height={size} strokeWidth={strokeWidth}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

export function PlusIcon({ size = 16 }: IconProps) {
  return (
    <svg {...OUTLINE} width={size} height={size} strokeWidth={2.4}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function LibraryNavIcon() {
  return (
    <svg {...OUTLINE} width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} strokeWidth={NAV_STROKE}>
      <rect x="3" y="4" width="4.5" height="16" rx="1" />
      <rect x="9.5" y="4" width="4.5" height="16" rx="1" />
      <path d="M15.6 5.4l3.9-1 3.6 14.5-3.9 1z" />
    </svg>
  );
}

export function CheckNavIcon() {
  return <SearchIcon size={NAV_ICON_SIZE} strokeWidth={NAV_STROKE} />;
}

export function SubscriptionsNavIcon() {
  return (
    <svg {...OUTLINE} width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} strokeWidth={NAV_STROKE}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18" />
      <path d="M7 15h4" />
    </svg>
  );
}

export function ImportNavIcon() {
  return (
    <svg {...OUTLINE} width={NAV_ICON_SIZE} height={NAV_ICON_SIZE} strokeWidth={NAV_STROKE}>
      <path d="M12 3v12M7 10l5 5 5-5" />
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}

export function GearIcon({ size = 20 }: IconProps) {
  return (
    <svg {...OUTLINE} width={size} height={size} strokeWidth={2}>
      <path d="M18.99 10.26 L21.48 10.50 L21.48 13.50 L18.99 13.74 L18.17 15.71 L19.77 17.64 L17.64 19.77 L15.71 18.17 L13.74 18.99 L13.50 21.48 L10.50 21.48 L10.26 18.99 L8.29 18.17 L6.36 19.77 L4.23 17.64 L5.83 15.71 L5.01 13.74 L2.52 13.50 L2.52 10.50 L5.01 10.26 L5.83 8.29 L4.23 6.36 L6.36 4.23 L8.29 5.83 L10.26 5.01 L10.50 2.52 L13.50 2.52 L13.74 5.01 L15.71 5.83 L17.64 4.23 L19.77 6.36 L18.17 8.29 Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
