import './style.css';
import { persistDatabase } from './db/index.js';
import { initApp } from './ui/app.js';

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener(
      'DOMContentLoaded',
      () => {
        initApp();
      },
      { once: true }
    );
  } else {
    initApp();
  }

  window.addEventListener('pagehide', () => {
    void persistDatabase().catch((error) => {
      console.error('[SakinaDB] Failed to persist database on pagehide:', error);
    });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void persistDatabase().catch((error) => {
        console.error('[SakinaDB] Failed to persist database on background:', error);
      });
    }
  });
}
