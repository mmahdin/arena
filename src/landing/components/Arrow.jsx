export default function Arrow({ className = "" }) {
  return <svg
    className={className}
    width="22"
    height="14"
    viewBox="0 0 22 14"
    fill="none"
    aria-hidden="true"
  >
      <path
    d="M21 7H1.5M7 1.5 1.5 7 7 12.5"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  />
    </svg>;
}
