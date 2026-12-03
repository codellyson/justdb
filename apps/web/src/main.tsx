import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import './styles/global.css';
import { App } from './App';
import { isTauriRuntime } from './lib/runtime';

// macOS draws the traffic lights over the webview (tauri.macos.conf.json); headers make room for them.
if (isTauriRuntime() && navigator.userAgent.includes('Mac')) document.documentElement.dataset.titlebar = 'overlay';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
