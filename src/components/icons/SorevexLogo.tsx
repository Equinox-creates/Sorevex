export function SorevexLogo({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sorevex-wheel" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3daee9" />
          <stop offset="52%" stopColor="#d94f9c" />
          <stop offset="100%" stopColor="#f5c644" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="27" fill="#232629" stroke="url(#sorevex-wheel)" strokeWidth="4.5" />
      <path
        d="M19 20.5C24 15.5 34 15.5 39 20.5C43 24.5 40 30 32.5 32.2C25 34.4 22 39.2 26 43.2C31 48 41 47.5 45.5 42.5"
        stroke="#eff0f1"
        strokeWidth="5.2"
        strokeLinecap="round"
      />
      <circle cx="45.5" cy="42.5" r="3.4" fill="#3daee9" />
    </svg>
  );
}
