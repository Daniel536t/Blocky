import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { installDebugApi } from './systems/debug';
import './index.css';

installDebugApi();

const container = document.getElementById('root');

if (!container) {
  throw new Error('Root element #root is missing.');
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
