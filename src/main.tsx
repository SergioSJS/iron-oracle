import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/metamorphous/latin.css';
import '@fontsource/metamorphous/latin-ext.css';
import '@fontsource-variable/alegreya/wght.css';
import '@fontsource-variable/alegreya/wght-italic.css';
import '@fontsource-variable/exo-2/wght.css';
import '@fontsource-variable/orbitron/wght.css';
import './styles.css';
import App from './App.tsx';
import { keepUpdated } from './pwa.ts';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

keepUpdated();
