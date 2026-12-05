import { useId } from 'react';

// One native, keyboard-accessible switch treatment for both preferences.
// A setting is controlled by its server/browser state, not by an optimistic flip.
export default function LetterSetting({ title, description, descriptionRole, checked, disabled, busy, onChange, children }) {
  const titleId = useId();
  const descriptionId = useId();
  return (
    <div className="letter-setting" aria-busy={busy || undefined}>
      <label className="letter-setting-row">
        <span className="letter-setting-copy">
          <span id={titleId} className="letter-setting-title">{title}</span>
          {description && <span id={descriptionId} className="letter-setting-description" role={descriptionRole}>{description}</span>}
        </span>
        <span className="letter-setting-switch">
          <input type="checkbox" role="switch" aria-labelledby={titleId}
            aria-describedby={description ? descriptionId : undefined}
            checked={checked} disabled={disabled} onChange={event => onChange?.(event.target.checked)} />
          <span className="letter-setting-track" aria-hidden="true" />
        </span>
      </label>
      {children && <div className="letter-setting-extra">{children}</div>}
    </div>
  );
}
