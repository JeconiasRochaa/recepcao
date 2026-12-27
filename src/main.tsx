import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import './index.css';

// Endereço público só em HTTPS (localhost e redes internas ficam de fora, para desenvolvimento e uso na intranet)
const interno = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/.test(window.location.hostname) || !window.location.hostname.includes('.');
if (window.location.protocol === 'http:' && !interno) window.location.replace(window.location.href.replace(/^http:/, 'https:'));

createRoot(document.getElementById('root')!).render(<StrictMode><ErrorBoundary><App /></ErrorBoundary></StrictMode>);
