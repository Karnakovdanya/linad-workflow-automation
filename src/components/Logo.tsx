/**
 * LINAD mark: a geometric "L" with an angled foot, in a cool silver-blue.
 * 26px (the previous 22px mark +20%). No glow or other effects.
 */
export function Logo() {
  return (
    <span
      className="flex size-[26px] shrink-0 items-center justify-center rounded-[7px] border border-[#33415A] bg-gradient-to-b from-[#1B2433] to-[#0F141D]"
      aria-hidden="true"
    >
      <svg width="18" height="18" viewBox="0 0 24 24">
        <defs>
          <linearGradient id="logo-silver" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#EEF3FB" />
            <stop offset="1" stopColor="#8EA9D3" />
          </linearGradient>
        </defs>
        <path d="M6 3.5h4.5v12H17.5l2 5H6z" fill="url(#logo-silver)" />
      </svg>
    </span>
  );
}
