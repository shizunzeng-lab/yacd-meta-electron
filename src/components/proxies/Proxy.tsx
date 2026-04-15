import cx from 'clsx';
import * as React from 'react';

import { keyCodes } from '~/misc/keycode';
import { DispatchFn, ProxyItem } from '~/store/types';
import { ClashAPIConfig } from '~/types';

import { healthcheckProxy } from '../../store/proxies';

import s0 from './Proxy.module.scss';

const { memo, useMemo } = React;

const colorMap = {
  // green
  good: '#67c23a',
  // yellow
  normal: '#d4b75c',
  // orange
  bad: '#e67f3c',
  // bad: '#F56C6C',
  na: '#909399',
};

function getLabelColor(
  {
    number,
  }: {
    number?: number;
  } = {},
  httpsTest: boolean
) {
  const delayMap = {
    good: httpsTest ? 800 : 200,
    normal: httpsTest ? 1500 : 500,
  };
  if (number === 0) {
    return colorMap.na;
  } else if (number < delayMap.good) {
    return colorMap.good;
  } else if (number < delayMap.normal) {
    return colorMap.normal;
  } else if (typeof number === 'number') {
    return colorMap.bad;
  }
  return colorMap.na;
}

function getProxyDotBackgroundColor(
  latency: {
    number?: number;
  },
  // proxyType: string,
  httpsTest: boolean
) {
  // if (NonProxyTypes.indexOf(proxyType) > -1) {
  //   return 'linear-gradient(135deg, white 15%, #999 15% 30%, white 30% 45%, #999 45% 60%, white 60% 75%, #999 75% 90%, white 90% 100%)';
  // }
  return getLabelColor(latency, httpsTest);
}

type ProxyProps = {
  name: string;
  now?: boolean;
  proxy: ProxyItem;
  latency: { number?: number; error?: string; testing?: boolean };
  httpsLatencyTest: boolean;
  isSelectable?: boolean;
  onClick?: (proxyName: string) => unknown;
  apiConfig: ClashAPIConfig;
  dispatch: DispatchFn;
};

export const ProxySmall = memo(function ProxySmall({
  now,
  name,
  proxy,
  latency,
  httpsLatencyTest,
  isSelectable,
  onClick,
}: ProxyProps) {
  const delay = proxy.history[proxy.history.length - 1]?.delay;
  const latencyNumber = latency?.number ?? delay;
  const color = useMemo(
    () => getProxyDotBackgroundColor({ number: latencyNumber }, httpsLatencyTest),
    [latencyNumber, httpsLatencyTest]
  );

  const title = useMemo(() => {
    let ret = name;
    if (latency && typeof latency.number === 'number') {
      ret += ' ' + latency.number + ' ms';
    }
    return ret;
  }, [name, latency]);

  const doSelect = React.useCallback(() => {
    isSelectable && onClick && onClick(name);
  }, [name, onClick, isSelectable]);

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (e.keyCode === keyCodes.Enter) {
        doSelect();
      }
    },
    [doSelect]
  );

  return (
    <div
      title={title}
      className={cx(s0.proxySmall, {
        [s0.selectable]: isSelectable,
      })}
      style={{ background: color, scale: now ? '1.2' : '1' }}
      onClick={doSelect}
      onKeyDown={handleKeyDown}
      role={isSelectable ? 'menuitem' : ''}
    >
      {now && <div className={s0.now} />}
    </div>
  );
});

const STRIP_LEADING_ICONS = /^[\p{Extended_Pictographic}\p{Regional_Indicator}\u200d\uFE0F]+\s*/u;
function stripLeadingIcons(name: string): string {
  return name.replace(STRIP_LEADING_ICONS, '').trim() || name;
}

export const Proxy = memo(function Proxy({
  now,
  name,
  proxy,
  latency,
  httpsLatencyTest,
  isSelectable,
  onClick,
  apiConfig,
  dispatch,
}: ProxyProps) {
  const delay = proxy.history[proxy.history.length - 1]?.delay;
  const latencyNumber =
    typeof latency?.number === 'number'
      ? latency.number
      : typeof delay === 'number'
      ? delay
      : undefined;
  const hasLatencyNumber = typeof latencyNumber === 'number' && latencyNumber > 0;
  const color = useMemo(
    () => getLabelColor({ number: hasLatencyNumber ? latencyNumber : undefined }, httpsLatencyTest),
    [hasLatencyNumber, latencyNumber, httpsLatencyTest]
  );
  const isTestingLatency = Boolean(latency?.testing);
  const isDead = !isTestingLatency && !hasLatencyNumber;

  const doSelect = React.useCallback(() => {
    isSelectable && onClick && onClick(name);
  }, [name, onClick, isSelectable]);

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent) => {
      if (e.keyCode === keyCodes.Enter) doSelect();
    },
    [doSelect]
  );

  const runLatencyTest = React.useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (isTestingLatency) return;
      dispatch(healthcheckProxy(apiConfig, name));
    },
    [apiConfig, dispatch, isTestingLatency, name]
  );

  const displayName = useMemo(() => stripLeadingIcons(name), [name]);

  const className = cx(s0.proxyRow, {
    [s0.now]: now,
    [s0.selectable]: isSelectable,
    [s0.dead]: isDead,
  });

  const latencyLabel = isTestingLatency
    ? '…'
    : hasLatencyNumber
    ? `${latencyNumber}`
    : '–';

  return (
    <div
      tabIndex={0}
      className={className}
      onClick={doSelect}
      onKeyDown={handleKeyDown}
      role={isSelectable ? 'menuitem' : ''}
    >
      <span className={s0.proxyRowName}>{displayName}</span>
      <span
        className={s0.proxyRowLatency}
        style={{ color: hasLatencyNumber ? color : undefined }}
        onClick={runLatencyTest}
      >
        {latencyLabel}
        {hasLatencyNumber && <span className={s0.proxyRowLatencyUnit}>ms</span>}
      </span>
    </div>
  );
});
