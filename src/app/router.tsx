import * as React from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';

import Loading from '~/components/Loading';
import { Head } from '~/components/shared/Head';

import styles from '../App.module.scss';

const PanelLayout = React.lazy(() => import('./PanelLayout'));
const BackendPage = React.lazy(() => import('../pages/BackendPage'));

export function AppRouter() {
  return (
    <div className={styles.app}>
      <Head />
      <React.Suspense fallback={<Loading />}>
        <HashRouter>
          <Routes>
            <Route path="/backend" element={<BackendPage />} />
            <Route path="*" element={<PanelLayout />} />
          </Routes>
        </HashRouter>
      </React.Suspense>
    </div>
  );
}
