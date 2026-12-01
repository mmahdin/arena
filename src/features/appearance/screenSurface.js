/** Keep route transitions on the active app theme, with a quiet secondary surface
 * for the beige onboarding moments in light mode.
 */
const BEIGE_ROUTES = new Set(['testimonials', 'interests', 'approach']);

export function screenSurfaceForRoute(route, theme = 'light') {
  if (theme === 'dark') return 'dark';
  if (BEIGE_ROUTES.has(route)) return 'beige';
  return 'light';
}
