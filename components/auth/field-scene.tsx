export function FieldScene() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
      className="absolute inset-0 h-full w-full"
    >
      <defs>
        <linearGradient id="fs-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#0b3d22" />
          <stop offset="45%" stopColor="#2e6b3a" />
          <stop offset="78%" stopColor="#7fa350" />
          <stop offset="100%" stopColor="#f6d27a" />
        </linearGradient>
        <radialGradient id="fs-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff3c4" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#f9d879" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f9d879" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fs-hill-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#356b3e" />
          <stop offset="100%" stopColor="#2a5732" />
        </linearGradient>
        <linearGradient id="fs-hill-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#234c29" />
          <stop offset="100%" stopColor="#1c3f22" />
        </linearGradient>
        <pattern
          id="fs-rows"
          width="46"
          height="46"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-8)"
        >
          <rect width="46" height="46" fill="#153a1c" />
          <rect width="22" height="46" fill="#194420" />
        </pattern>
        <linearGradient id="fs-vignette" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#04140a" stopOpacity="0.35" />
          <stop offset="30%" stopColor="#04140a" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect width="1600" height="900" fill="url(#fs-sky)" />
      <circle cx="1180" cy="430" r="230" fill="url(#fs-sun)" />
      <circle cx="1180" cy="430" r="70" fill="#fff8e1" opacity="0.85" />

      <path
        d="M0,560 C260,500 420,610 700,540 C980,470 1220,560 1600,500 L1600,900 L0,900 Z"
        fill="url(#fs-hill-far)"
      />
      <path
        d="M0,660 C300,600 520,700 820,630 C1120,560 1360,660 1600,600 L1600,900 L0,900 Z"
        fill="url(#fs-hill-mid)"
      />
      <path
        d="M0,760 C320,700 560,800 860,730 C1160,660 1380,760 1600,710 L1600,900 L0,900 Z"
        fill="url(#fs-rows)"
      />

      <rect width="1600" height="900" fill="url(#fs-vignette)" />
    </svg>
  );
}
