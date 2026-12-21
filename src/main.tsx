import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@radix-ui/themes/styles.css';
import './styles/warm/tokens.css';
import './styles/tokens.css';
import './styles/fonts.css';
import './styles/globals.css';
import './styles/library.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
