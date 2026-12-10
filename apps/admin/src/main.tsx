import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { z } from 'zod';
import { App } from './App';
import { applyStoredTheme } from './lib/theme';
import './styles.css';

// zod's speed-up probes `new Function`, which the Content-Security-Policy forbids (docs/DEPLOY.md).
z.config({ jitless: true });

applyStoredTheme();

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('Missing #root element');

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
