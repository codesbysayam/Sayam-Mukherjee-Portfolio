import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './styles/seamless-animations.css';
import { initUtmTracking } from './utils/utm';

// Initialize privacy-respecting UTM parameter attribution
if (typeof window !== 'undefined') {
  initUtmTracking();
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('React mount failed: HTML element with id="root" was not found.');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
