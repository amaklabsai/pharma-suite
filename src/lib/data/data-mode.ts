/**
 * Dev-only dataset selector (`?data=worst|empty|one|huge`).
 * Production always resolves to 'demo', so stress fixtures never ship or load.
 */
export const DATA_MODES = [
  { key: 'demo', label: 'Demo data' },
  { key: 'worst', label: 'Worst case' },
  { key: 'empty', label: 'Empty' },
  { key: 'one', label: 'One' },
  { key: 'huge', label: '1,000 rows' },
] as const;

export type DataMode = (typeof DATA_MODES)[number]['key'];

export const DATA_MODE_EVENT = 'dev:data-mode-change';

let currentMode: DataMode | null = null;

export function getDataMode(): DataMode {
  if (process.env.NODE_ENV === 'production' || typeof window === 'undefined') return 'demo';
  if (currentMode === null) {
    const param = new URLSearchParams(window.location.search).get('data');
    currentMode = DATA_MODES.find((m) => m.key === param)?.key ?? 'demo';
  }
  return currentMode;
}

/** Mirrors the active mode into the URL so a reload or a route change keeps it. */
export function syncDataModeToUrl(): void {
  const url = new URL(window.location.href);
  const mode = getDataMode();
  if (mode === 'demo') url.searchParams.delete('data');
  else url.searchParams.set('data', mode);
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url);
}

export function setDataMode(mode: DataMode): void {
  currentMode = mode;
  syncDataModeToUrl();
  window.dispatchEvent(new Event(DATA_MODE_EVENT));
}
