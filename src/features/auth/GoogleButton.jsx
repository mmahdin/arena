/** Keycloak owns OAuth; this control only starts a top-level BFF handoff. */
export default function GoogleButton({ children = <>ادامه با <bdi>Google</bdi></>, className = '', ...props }) {
  return (
    <button type="button" className={`auth-google-button ${className}`.trim()} {...props}>
      <span className="auth-google-icon" aria-hidden="true"><img src="/brand/google-g.svg" width="20" height="20" alt="" /></span>
      <span>{children}</span>
    </button>
  );
}
