import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
import { pwa } from './lib/pwa';
import { drive } from './lib/drive';
pwa.start(); drive.boot();
createRoot(document.getElementById('root')!).render(<App />);
