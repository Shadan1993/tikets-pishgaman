import { KashiProvider } from '@kashi-ui/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <KashiProvider locale="fa" digits="fa">
      <App />
    </KashiProvider>
  </StrictMode>
);
