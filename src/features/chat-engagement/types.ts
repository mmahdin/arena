/** UI-only shapes, not a wire/API contract. IDs are opaque and ordering is supplied by the host. */
export interface Alternative {
  id: string;
  content: string;
}
export interface Comparison {
  id: string;
  alternatives: readonly [Alternative, Alternative];
  resolving?: { alternativeId: string; mode: 'chosen' | 'settled' };
}
