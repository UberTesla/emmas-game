import './style.css';
import { startGameApp } from './app';
import { mountDebugUI } from './debug-ui';

const app = startGameApp({ debug: true });
mountDebugUI(app);
