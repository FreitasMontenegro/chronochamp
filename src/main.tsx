// Prevent React 19 dev mode userTiming prop diffing from traversing
// cross-origin iframe Window objects and throwing SecurityError
try {
  if (typeof console !== 'undefined') {
    delete (console as any).timeStamp;
    Object.defineProperty(console, 'timeStamp', {
      value: undefined,
      writable: false,
      configurable: true,
    });
  }
} catch (e) {}

import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);
