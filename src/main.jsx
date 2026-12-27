import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './i18n';
import './theme';
import '@fontsource/sail';
import '@fontsource/emilys-candy';
import '@fontsource/quicksand/500.css';
import '@fontsource/quicksand/700.css';
import './styles.css';
// Offline shell and install support (live site only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
// Android offers installing once; keep the offer for our button.
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.installPrompt = e; dispatchEvent(new Event('can-install')); });
createRoot(document.getElementById('root')).render(<BrowserRouter><App /></BrowserRouter>);
