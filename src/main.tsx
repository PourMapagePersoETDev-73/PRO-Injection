import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import {initAppUpdates} from './utils/appUpdate';

initAppUpdates();

createRoot(document.getElementById('root')!).render(<App />);
