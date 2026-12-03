import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/estedad';
import '@fontsource-variable/vazirmatn';
import '@fontsource-variable/noto-naskh-arabic';
import App from './App';
import { followBrowserFavicon } from './features/appearance/favicon.js';
import './styles.css';

const devAppOrigin = import.meta.env.VITE_THEIA_DEV_APP_ORIGIN;

if (import.meta.env.DEV && devAppOrigin && window.location.origin !== devAppOrigin) {
  const appUrl = new URL(devAppOrigin);
  appUrl.pathname = window.location.pathname;
  appUrl.search = window.location.search;
  appUrl.hash = window.location.hash;
  window.location.replace(appUrl.href);
} else {
  followBrowserFavicon();
  createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
