import { useState } from 'react';
import { LINKS } from '../content/site';

// Preserve the verification credentials already supplied for the existing site.
const code = 'YoJ2YjLGahzGc49x47hx9ukhgegRXwAe';
const query = `id=9000410&Code=${code}`;

export default function TrustSeal() {
  const [failed, setFailed] = useState(false);
  const isPublicLanding = window.location.origin === new URL(LINKS.site).origin;
  return (
    <a
      className="trust-seal"
      href={isPublicLanding ? `https://trustseal.enamad.ir/?${query}` : `${LINKS.site}enamad.html`}
      target="_blank"
      rel="noopener"
      referrerPolicy="origin"
      aria-label="مشاهدهٔ نماد اعتماد الکترونیکی تیا"
    >
      {isPublicLanding && (
        <img
          data-trust-seal
          hidden={failed}
          onError={() => setFailed(true)}
          src={`https://trustseal.enamad.ir/logo.aspx?${query}`}
          referrerPolicy="origin"
          alt="نماد اعتماد الکترونیکی"
          width="72"
          height="80"
          code={code}
          loading="lazy"
        />
      )}
      <span>استعلام نماد اعتماد</span>
    </a>
  );
}
