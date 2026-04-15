import * as React from 'react';

import { ClosePrevConns } from '~/components/proxies/ClosePrevConns';
import { ProxyGroup } from '~/components/proxies/ProxyGroup';
import BaseModal from '~/components/shared/BaseModal';
import { useStoreActions } from '~/components/StateProvider';
import { useProxiesPage } from '~/modules/proxies/hooks';
import { DelayMapping, DispatchFn, FormattedProxyProvider, ProxiesMapping } from '~/store/types';
import { ClashAPIConfig } from '~/types';

import s0 from './Proxies.module.scss';

type AppConfig = {
  proxySortBy: string;
  hideUnavailableProxies: boolean;
  autoCloseOldConns: boolean;
  proxiesLayout: string;
};

type Props = {
  dispatch: DispatchFn;
  groupNames: string[];
  proxies: ProxiesMapping;
  delay: DelayMapping;
  latencyTestUrl: string;
  collapsibleIsOpen: Record<string, boolean>;
  proxyProviders: FormattedProxyProvider[];
  apiConfig: ClashAPIConfig;
  showModalClosePrevConns: boolean;
  appConfig: AppConfig;
};

export default function Proxies({
  dispatch,
  groupNames,
  proxies,
  delay,
  latencyTestUrl,
  collapsibleIsOpen,
  proxyProviders,
  apiConfig,
  showModalClosePrevConns,
  appConfig,
}: Props) {
  const { proxyGroups } = useProxiesPage({
    dispatch,
    apiConfig,
    groupNames,
    proxyProviders,
    proxiesLayout: appConfig.proxiesLayout,
  });

  const {
    proxies: { closeModalClosePrevConns, closePrevConnsAndTheModal },
  } = useStoreActions();

  const content = (
    <div className={s0.groupsContainer}>
      {proxyGroups.map((column, i) => (
        <div key={i} className={s0.column}>
          {column.map(({ name, i: originalIndex }) => (
            <div className={s0.group} key={name} style={{ order: originalIndex }}>
              <ProxyGroup
                name={name}
                delay={delay}
                apiConfig={apiConfig}
                dispatch={dispatch}
                proxies={proxies}
                hideUnavailableProxies={appConfig.hideUnavailableProxies}
                proxySortBy={appConfig.proxySortBy}
                isOpen={collapsibleIsOpen[`proxyGroup:${name}`] === true}
                latencyTestUrl={latencyTestUrl}
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );

  return (
    <>
      {content}
      <BaseModal isOpen={showModalClosePrevConns} onRequestClose={closeModalClosePrevConns}>
        <ClosePrevConns
          onClickPrimaryButton={() => closePrevConnsAndTheModal(apiConfig)}
          onClickSecondaryButton={closeModalClosePrevConns}
        />
      </BaseModal>
    </>
  );
}
