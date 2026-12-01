export function SJLogo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="8" fill="#0B1D3A" />
        <rect x="1" y="1" width="34" height="34" rx="7" stroke="#C9A227" strokeOpacity="0.65" strokeWidth="1.2" />
        <path
          d="M15.5 11.5C15.5 10.67 14.83 10 14 10H10.5C9.12 10 8 11.12 8 12.5C8 13.88 9.12 15 10.5 15H13.5C14.88 15 16 16.12 16 17.5V22.5C16 24.43 14.43 26 12.5 26H9C8.45 26 8 25.55 8 25V23.5"
          stroke="#FFFFFF"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M27 10V21.5C27 23.99 24.99 26 22.5 26C20.29 26 18.5 24.21 18.5 22V21"
          stroke="#D4AF37"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="27" cy="10" r="1.5" fill="#D4AF37" />
      </svg>
      {!compact && (
        <span className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-base">
          SJ Group
        </span>
      )}
    </span>
  );
}
