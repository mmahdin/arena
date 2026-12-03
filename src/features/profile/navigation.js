import { FLOW, ONBOARDING_CURSOR_ROUTES, LEGACY_INFO_ROUTES } from '../../data.js';

export const MAIN_ROUTES = Object.freeze(['home', 'survey', 'day', 'letter', 'history', 'saved', 'settings', 'payment', 'mood-trend', 'menu', 'chat', 'insight']);
export const ONBOARDING_ROUTES = ONBOARDING_CURSOR_ROUTES;
export const ACTIVE_ONBOARDING_ROUTES = Object.freeze(FLOW.filter((route) => route !== 'home'));
export const EXCLUDED_ONBOARDING_ROUTES = Object.freeze(ONBOARDING_ROUTES.filter((route) => !ACTIVE_ONBOARDING_ROUTES.includes(route)));
export const VALID_ROUTES = new Set([...ACTIVE_ONBOARDING_ROUTES, ...LEGACY_INFO_ROUTES, ...MAIN_ROUTES]);
export const ONBOARDING_SET = new Set(ACTIVE_ONBOARDING_ROUTES);

export function visibleOnboardingRoute(route) {
  if (ONBOARDING_SET.has(route)) return route;
  const index = ONBOARDING_ROUTES.indexOf(route);
  if (index < 0) return null;
  return ONBOARDING_ROUTES.slice(index + 1).find((candidate) => ONBOARDING_SET.has(candidate)) || null;
}

export function previousOnboardingRoute(route) {
  const index = ACTIVE_ONBOARDING_ROUTES.indexOf(route);
  return index > 0 ? ACTIVE_ONBOARDING_ROUTES[index - 1] : null;
}

export function canOpenRoute(route, onboardingComplete) {
  return VALID_ROUTES.has(route) && (onboardingComplete || ONBOARDING_SET.has(route));
}

export function initialRoute(onboardingComplete) {
  return onboardingComplete ? 'home' : ACTIVE_ONBOARDING_ROUTES[0];
}

export function canVisitOnboarding(route, furthestIndex) {
  const index = ONBOARDING_ROUTES.indexOf(route);
  return ONBOARDING_SET.has(route) && index >= 0 && index <= furthestIndex;
}

// Hidden/tombstoned steps are advanced sequentially on the server, but never shown.
// A user can only move forward to the next visible route; previously reached routes remain revisitable.
export function onboardingMove(from, to, furthestIndex) {
  const current = ONBOARDING_ROUTES.indexOf(from);
  const target = ONBOARDING_ROUTES.indexOf(to);
  if (current < 0 || target < 0 || !ONBOARDING_SET.has(from) || !ONBOARDING_SET.has(to)) return null;
  if (target > furthestIndex) {
    const nextVisible = ACTIVE_ONBOARDING_ROUTES[ACTIVE_ONBOARDING_ROUTES.indexOf(from) + 1];
    if (nextVisible !== to) return null;
  }
  return Math.max(furthestIndex, target);
}
