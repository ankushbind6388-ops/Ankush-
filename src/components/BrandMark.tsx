export function BrandMark({ className = 'w-7 h-7', light = false }: { className?: string; light?: boolean }) {
  const strokeColor = light ? '#D6A85F' : '#24140F';
  const accentColor = '#D6A85F';
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="20" cy="20" r="18.5" stroke={accentColor} strokeWidth="1.25" />
      <path
        d="M12 17H26V23C26 26.866 22.866 30 19 30C15.134 30 12 26.866 12 23V17Z"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M26 18.5H28.25C29.7688 18.5 31 19.7312 31 21.25C31 22.7688 29.7688 24 28.25 24H26"
        stroke={strokeColor}
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M15.5 13C15.5 11.5 16.5 10.5 16.5 9M19 13C19 11.2 20.2 10.2 20.2 8.5M22.5 13C22.5 11.5 23.5 10.5 23.5 9"
        stroke={accentColor}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <path d="M11 32.5H27" stroke={accentColor} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
