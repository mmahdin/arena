import { useState } from 'react';

// Preserve the verification credentials already supplied for the existing site.
const code = 'YoJ2YjLGahzGc49x47hx9ukhgegRXwAe';
const query = `id=9000410&Code=${code}`;

export default function TrustSeal() {
  const [failed, setFailed] = useState(false);
  return (
    <a
      className="trust-seal"
      href={`https://trustseal.enamad.ir/?${query}`}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="origin"
      aria-label="مشاهدهٔ نماد اعتماد الکترونیکی تیا"
    >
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
      <span>استعلام نماد اعتماد</span>
    </a>
  );
}
