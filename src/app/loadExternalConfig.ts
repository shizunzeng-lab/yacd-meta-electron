// Load external config for the panel at startup.
// Precedence: window.__YACD_CONFIG__  >  ./config.jsonc  >  null

const StorageKey = 'yacd.metacubex.one';

type ExternalConfig = {
  baseURL?: string;
  secret?: string;
  panelWidth?: number;
};

declare global {
  interface Window {
    __YACD_CONFIG__?: ExternalConfig;
  }
}

function stripJsonc(src: string): string {
  let out = '';
  let i = 0;
  const n = src.length;
  let inStr = false;
  let strCh = '';
  while (i < n) {
    const c = src[i];
    const c2 = src[i + 1];
    if (inStr) {
      out += c;
      if (c === '\\' && i + 1 < n) {
        out += c2;
        i += 2;
        continue;
      }
      if (c === strCh) inStr = false;
      i++;
      continue;
    }
    if (c === '"' || c === "'") {
      inStr = true;
      strCh = c;
      out += c;
      i++;
      continue;
    }
    if (c === '/' && c2 === '/') {
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    if (c === '/' && c2 === '*') {
      i += 2;
      while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++;
      i += 2;
      continue;
    }
    out += c;
    i++;
  }
  // strip trailing commas before } or ]
  return out.replace(/,(\s*[}\]])/g, '$1');
}

async function fetchConfigFile(): Promise<ExternalConfig | null> {
  try {
    const res = await fetch('./config.jsonc', { cache: 'no-cache' });
    if (!res.ok) return null;
    const text = await res.text();
    return JSON.parse(stripJsonc(text));
  } catch {
    return null;
  }
}

function applyPanelWidth(px: number) {
  if (typeof px !== 'number' || !Number.isFinite(px) || px < 160) return;
  document.documentElement.style.setProperty('--panel-width', `${Math.round(px)}px`);
}

function persistClashAPIConfig(baseURL: string, secret: string) {
  let state: any = {};
  try {
    const raw = localStorage.getItem(StorageKey);
    if (raw) state = JSON.parse(raw) || {};
  } catch {
    state = {};
  }
  const entry = { baseURL, secret: secret ?? '', addedAt: Date.now() };
  const list = Array.isArray(state.clashAPIConfigs) ? state.clashAPIConfigs : [];
  const idx = list.findIndex((x: any) => x && x.baseURL === baseURL && x.secret === entry.secret);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...entry, addedAt: list[idx].addedAt ?? entry.addedAt };
    state.selectedClashAPIConfigIndex = idx;
  } else {
    list.unshift(entry);
    state.selectedClashAPIConfigIndex = 0;
  }
  state.clashAPIConfigs = list;
  try {
    localStorage.setItem(StorageKey, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export async function loadExternalConfig(): Promise<void> {
  const injected = typeof window !== 'undefined' ? window.__YACD_CONFIG__ : undefined;
  const cfg = injected ?? (await fetchConfigFile());
  if (!cfg) return;

  if (cfg.panelWidth) applyPanelWidth(cfg.panelWidth);

  if (cfg.baseURL && typeof cfg.baseURL === 'string') {
    persistClashAPIConfig(cfg.baseURL, cfg.secret || '');
  }
}
