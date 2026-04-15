// Bridge to QuickShell QML via QtWebChannel.
// When running inside a QuickShell WebEngineView with a WebChannel,
// `qt.webChannelTransport` is available and we can call QML functions.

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

export async function openConnectionDetail(data: Record<string, string>): Promise<boolean> {
  const b = bridge ?? (await init());
  if (!b) return false;
  b.openConnectionDetail(JSON.stringify(data));
  return true;
}
