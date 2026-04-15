import * as React from 'react';
import { RefreshCw } from 'react-feather';

import { useUpdateProviderItem } from '~/modules/proxies/hooks';
import { DispatchFn, FormattedProxyProvider } from '~/store/types';
import { ClashAPIConfig } from '~/types';

import s from './ProviderSection.module.scss';

function formatRelative(ts?: string | number | Date): string {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return '';
  const diff = Date.now() - d.getTime();
  if (diff < 0) return '刚刚';
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return `${sec}s 前`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m 前`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h 前`;
  const day = Math.floor(hr / 24);
  return `${day}d 前`;
}

function ProviderRow({
  name,
  updatedAt,
  dispatch,
  apiConfig,
}: {
  name: string;
  updatedAt?: string;
  dispatch: DispatchFn;
  apiConfig: ClashAPIConfig;
}) {
  const [spinning, setSpinning] = React.useState(false);
  const update = useUpdateProviderItem({ dispatch, apiConfig, name });
  const onClick = React.useCallback(async () => {
    if (spinning) return;
    setSpinning(true);
    try {
      await update();
    } finally {
      setTimeout(() => setSpinning(false), 400);
    }
  }, [update, spinning]);

  return (
    <div className={s.row}>
      <span className={s.name} title={name}>
        {name}
      </span>
      <span className={s.time}>{formatRelative(updatedAt)}</span>
      <button className={s.btn} onClick={onClick} title="Update">
        <RefreshCw size={12} className={spinning ? s.spin : undefined} />
      </button>
    </div>
  );
}

type Props = {
  providers: FormattedProxyProvider[];
  dispatch: DispatchFn;
  apiConfig: ClashAPIConfig;
};

export function ProviderSection({ providers, dispatch, apiConfig }: Props) {
  if (!providers || providers.length === 0) return null;
  return (
    <div className={s.wrap}>
      <div className={s.heading}>订阅</div>
      {providers.map((p) => (
        <ProviderRow
          key={p.name}
          name={p.name}
          updatedAt={p.updatedAt as unknown as string}
          dispatch={dispatch}
          apiConfig={apiConfig}
        />
      ))}
    </div>
  );
}
