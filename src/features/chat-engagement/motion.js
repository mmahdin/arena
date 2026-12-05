// Reduced-motion check shared by the engagement components.
// Honors the OS setting and an explicit [data-motion='reduce'] ancestor (used by the demo lab).
export function prefersReducedMotion(element) {
  if (typeof window === 'undefined') return false;
  if (element && element.closest && element.closest('[data-motion="reduce"]')) return true;
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export function haptic(ms = 8) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(ms);
  } catch {
    /* haptics are a nicety, never a requirement */
  }
}
