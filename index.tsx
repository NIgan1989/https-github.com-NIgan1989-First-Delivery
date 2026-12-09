import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './style.css';

// Suppress Vercel Toolbar/Zustand/Extension warnings
const originalWarn = console.warn;
console.warn = (...args) => {
  if (typeof args[0] === 'string') {
     if (args[0].includes('Default export is deprecated') && args[0].includes('zustand')) return;
     if (args[0].includes('message channel closed')) return;
  }
  originalWarn(...args);
};

// Suppress specific extension errors that clutter console but don't affect app
const originalError = console.error;
console.error = (...args) => {
  if (typeof args[0] === 'string') {
      if (args[0].includes('message channel closed')) return;
      if (args[0].includes('A listener indicated an asynchronous response')) return;
  }
  if (args[0] instanceof Error) {
      if (args[0].message.includes('message channel closed')) return;
  }
  originalError(...args);
};

// Catch unhandled rejections for the same error
window.addEventListener('unhandledrejection', (event) => {
  if (event.reason && event.reason.message && (
      event.reason.message.includes('message channel closed') || 
      event.reason.message.includes('A listener indicated an asynchronous response')
  )) {
      event.preventDefault(); // Prevent logging to console
  }
});

// PWA: network-first service worker with an offline page (production only)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);