import { createRoot } from 'react-dom/client';
import App from './App';
import { pwa } from './lib/pwa';
import { drive } from './lib/drive';
import { warmViews } from './lib/lazyView';
pwa.start(); drive.boot();
createRoot(document.getElementById('root')!).render(<App />);
warmViews();
