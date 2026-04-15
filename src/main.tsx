import '~/styles/main.scss';
import './misc/i18n';

import React from 'react';
import { createRoot } from 'react-dom/client';
import Modal from 'react-modal';

import App from './App';
import { registerAppBootstrap } from './app/bootstrap';
import { loadExternalConfig } from './app/loadExternalConfig';
import * as swRegistration from './swRegistration';

const rootEl = document.getElementById('app');
const root = createRoot(rootEl);

Modal.setAppElement(rootEl);

loadExternalConfig().finally(() => {
  root.render(<App />);
  // Skip ServiceWorker in file:// or embedded contexts
  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    swRegistration.register();
  }
  registerAppBootstrap(rootEl);
});
