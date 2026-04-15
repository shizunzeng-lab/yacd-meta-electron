// Bridge to native shell (QuickShell QML or Electron).
// Detects the environment and routes calls to the appropriate IPC mechanism.
// Falls back gracefully when running in a plain browser.

type Bridge = {
  openConnectionDetail: (json: string) => void;
};

let bridge: Bridge | null = null;
let initPromise: Promise<Bridge | null> | null = null;

function init(): Promise<Bridge | null> {
  if (initPromise) return initPromise;
  initPromise = new Promise((resolve) => {
    // Not in QuickShell WebEngineView
    if (typeof (window as any).qt === 'undefined') {
      resolve(null);
      return;
    }
    const tryConnect = () => {
      if (typeof (window as any).QWebChannel === 'undefined') {
        setTimeout(tryConnect, 100);
        return;
      }
      new (window as any).QWebChannel(
        (window as any).qt.webChannelTransport,
        (channel: any) => {
          bridge = channel.objects.bridge as Bridge;
          resolve(bridge);
        }
      );
    };
    tryConnect();
  });
  return initPromise;
}

// Auto-init on import
init();

export function isInQuickShell(): boolean {
  return typeof (window as any).qt !== 'undefined';
}

export function isInElectron(): boolean {
  return typeof (window as any).electronAPI !== 'undefined';
}

export function isInNativeShell(): boolean {
  return isInQuickShell() || isInElectron();
}

export async function openConnectionDetail(data: Record<string, string>): Promise<boolean> {
  // QuickShell path
  if (isInQuickShell()) {
    const b = bridge ?? (await init());
    if (b) {
      b.openConnectionDetail(JSON.stringify(data));
      return true;
    }
  }
  // Electron path
  if (isInElectron()) {
    await (window as any).electronAPI.openConnectionDetail(data);
    return true;
  }
  return false;
}
