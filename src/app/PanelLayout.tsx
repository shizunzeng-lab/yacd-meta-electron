import * as React from 'react';

import Loading2 from '~/components/Loading2';
import { ProviderSection } from '~/components/proxies/ProviderSection';
import { connect } from '~/components/StateProvider';
import { getClashAPIConfig } from '~/store/app';
import { fetchConfigs } from '~/store/configs';
import { getProxyProviders } from '~/store/proxies';
import { FormattedProxyProvider, State } from '~/store/types';
import { ClashAPIConfig } from '~/types';

import ConnectionsOverlay from './ConnectionsOverlay';
import s from './PanelLayout.module.scss';
import PanelOverview from './PanelOverview';

const ProxiesPage = React.lazy(() => import('~/pages/ProxiesPage'));

type Tab = 'nodes' | 'subscriptions';

type Props = {
  apiConfig: ClashAPIConfig;
  dispatch: any;
  proxyProviders: FormattedProxyProvider[];
};

function PanelLayout({ apiConfig, dispatch, proxyProviders }: Props) {
  const [tab, setTab] = React.useState<Tab>(() => {
    const saved = localStorage.getItem('yacd.panel.tab');
    return saved === 'subscriptions' ? 'subscriptions' : 'nodes';
  });

  const [showConnections, setShowConnections] = React.useState(false);

  const switchTab = React.useCallback((next: Tab) => {
    setTab(next);
    try {
      localStorage.setItem('yacd.panel.tab', next);
    } catch {}
  }, []);

  const providers = React.useMemo(() => proxyProviders ?? [], [proxyProviders]);

  // Kick off config + proxy data fetching (replaces removed APIDiscovery)
  React.useEffect(() => {
    dispatch(fetchConfigs(apiConfig));
  }, [apiConfig, dispatch]);

  return (
    <div className={s.panel}>
      <PanelOverview
        apiConfig={apiConfig}
        onOpenConnections={() => setShowConnections(true)}
      />
      <div className={s.main}>
        <div className={s.tabBar}>
          <button
            className={tab === 'nodes' ? `${s.tab} ${s.tabActive}` : s.tab}
            onClick={() => switchTab('nodes')}
          >
            节点选择
          </button>
          <button
            className={tab === 'subscriptions' ? `${s.tab} ${s.tabActive}` : s.tab}
            onClick={() => switchTab('subscriptions')}
          >
            订阅更新
          </button>
        </div>
        <div className={s.body}>
          <React.Suspense fallback={<Loading2 />}>
            <div style={{ display: tab === 'nodes' ? 'block' : 'none', height: '100%' }}>
              <ProxiesPage />
            </div>
          </React.Suspense>
          {tab === 'subscriptions' && (
            <ProviderSection
              providers={providers}
              dispatch={dispatch}
              apiConfig={apiConfig}
            />
          )}
        </div>
        <ConnectionsOverlay
          isOpen={showConnections}
          onClose={() => setShowConnections(false)}
          apiConfig={apiConfig}
        />
      </div>
    </div>
  );
}

const mapState = (s: State) => ({
  apiConfig: getClashAPIConfig(s),
  proxyProviders: getProxyProviders(s),
});
export default connect(mapState)(PanelLayout);
