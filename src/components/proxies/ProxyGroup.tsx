import cx from 'clsx';
import * as React from 'react';
import { ChevronDown, Zap } from 'react-feather';
import { useQuery } from 'react-query';

import * as proxiesAPI from '~/api/proxies';
import { fetchVersion } from '~/api/version';
import { useFilteredAndSorted } from '~/modules/proxies/hooks';
import { fetchProxies, switchProxy } from '~/store/proxies';
import { DelayMapping, DispatchFn, ProxiesMapping, ProxyItem } from '~/store/types';
import { ClashAPIConfig } from '~/types';

import Button from '../Button';
import Collapsible from '../Collapsible';
import CollapsibleSectionHeader from '../CollapsibleSectionHeader';
import { useStoreActions } from '../StateProvider';

import s0 from './ProxyGroup.module.scss';
import { ProxyList } from './ProxyList';

const { memo, useCallback, useMemo, useState } = React;

function countAvailableProxies(names: string[], delay: DelayMapping): number {
  return names.filter((name) => {
    const d = delay[name];
    return d && typeof d.number === 'number' && d.number > 0;
  }).length;
}

function ZapWrapper() {
  return (
    <div className={s0.zapWrapper}>
      <Zap size={16} />
    </div>
  );
}

type Props = {
  name: string;
  delay: DelayMapping;
  hideUnavailableProxies: boolean;
  proxySortBy: string;
  proxies: ProxiesMapping;
  isOpen: boolean;
  latencyTestUrl: string;
  apiConfig: ClashAPIConfig;
  dispatch: DispatchFn;
};

export const ProxyGroup = memo(function ProxyGroup({
  name,
  delay,
  hideUnavailableProxies,
  proxySortBy,
  proxies,
  isOpen,
  latencyTestUrl,
  apiConfig,
  dispatch,
}: Props) {
  const group = proxies[name] as ProxyItem & { all?: string[]; now?: string };
  const { all: allItems = [], type, now } = group || {};
  const all = useFilteredAndSorted(allItems, delay, hideUnavailableProxies, proxySortBy, proxies);

  const availableCount = useMemo(() => countAvailableProxies(allItems, delay), [allItems, delay]);
  const qtyLabel = `${availableCount}/${allItems.length}`;

  const { data: version } = useQuery(['/version', apiConfig], () =>
    fetchVersion('/version', apiConfig)
  );

  const isSelectable = useMemo(
    () => ['Selector', version.meta && 'Fallback', version.meta && 'URLTest'].includes(type),
    [type, version.meta]
  );

  const {
    app: { updateCollapsibleIsOpen },
    proxies: { requestDelayForProxies },
  } = useStoreActions();

  const toggle = useCallback(() => {
    updateCollapsibleIsOpen('proxyGroup', name, !isOpen);
  }, [isOpen, updateCollapsibleIsOpen, name]);

  const itemOnTapCallback = useCallback(
    (proxyName) => {
      if (!isSelectable) return;
      dispatch(switchProxy(apiConfig, name, proxyName));
    },
    [apiConfig, dispatch, name, isSelectable]
  );
  const [isTestingLatency, setIsTestingLatency] = useState(false);

  const testLatency = useCallback(async () => {
    setIsTestingLatency(true);
    try {
      if (version.meta === true) {
        await proxiesAPI.requestDelayForProxyGroup(apiConfig, name, latencyTestUrl);
        await dispatch(fetchProxies(apiConfig));
      } else {
        await requestDelayForProxies(apiConfig, all);
        await dispatch(fetchProxies(apiConfig));
      }
    } catch (err) {}
    setIsTestingLatency(false);
  }, [all, apiConfig, dispatch, name, version.meta, latencyTestUrl, requestDelayForProxies]);

  return (
    <div className={s0.group}>
      <div className={s0.groupHeader}>
        <CollapsibleSectionHeader name={name} type={type} toggle={toggle} qty={qtyLabel} />
        <div className={s0.btnGroup}>
          <Button
            kind="minimal"
            onClick={toggle}
            className={s0.btn}
            title="Toggle collapsible section"
          >
            <span className={cx(s0.arrow, { [s0.isOpen]: isOpen })}>
              <ChevronDown size={20} />
            </span>
          </Button>
          <Button
            title="Test latency"
            kind="minimal"
            onClick={testLatency}
            isLoading={isTestingLatency}
          >
            <ZapWrapper />
          </Button>
        </div>
      </div>
      <Collapsible isOpen={isOpen}>
        <ProxyList
          apiConfig={apiConfig}
          all={all}
          delay={delay}
          dispatch={dispatch}
          latencyTestUrl={latencyTestUrl}
          now={now}
          isSelectable={isSelectable}
          itemOnTapCallback={itemOnTapCallback}
          proxies={proxies}
        />
      </Collapsible>
    </div>
  );
});
