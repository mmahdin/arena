/** Official Theia brand asset, shared with the application frontend. */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/brand/theia-logo-cream.png"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`official-logo-mark ${className}`.trim()}
    />
  );
}

export default function Logo() {
  return (
    <span className="logo">
      {/* The full-color mark is painted separately from the blended nav. */}
      <span className="logo-mark-space" aria-hidden="true" />
      <span className="logo-word">تیا</span>
    </span>
  );
}
