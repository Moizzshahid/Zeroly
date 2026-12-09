// Placeholder logo. Replace this file (and app/icon.svg) with your own artwork when it is ready.
export default function Logo({ size = 22 }) {
  return (
    <span className="logo-lock">
      <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
        <path d="M9 9h14L9 23h14" fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="21" y="6.5" width="5.5" height="5.5" rx="1.2" fill="#b8f03a" />
        <circle cx="8.6" cy="23.4" r="3.1" fill="#b8f03a" />
      </svg>
      <span className="wordmark">zeroly</span>
    </span>
  );
}
