const UPDATE_CHECK_MIN_INTERVAL_MS = 15 * 60 * 1000; // 15 minutes

export function registerServiceWorker(): void {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  // Register only in production builds so Vite dev modules are never cached.
  if (!import.meta.env.PROD) {
    return;
  }

  const isLocalhost =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.hostname === '[::1]';

  // Service workers require HTTPS (except on localhost).
  if (window.location.protocol !== 'https:' && !isLocalhost) {
    return;
  }

  let refreshing = false;
  let lastUpdateCheck = Date.now();
  const hadControllerAtBoot = Boolean(navigator.serviceWorker.controller);

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Only reload once when an existing active SW is replaced by a newer deploy.
    if (!hadControllerAtBoot || refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((registration) => {
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing;
          if (!installing) return;
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              // Promote the newly installed worker so users don't stay on stale assets.
              installing.postMessage({ type: 'SKIP_WAITING' });
            }
          });
        });

        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState !== 'visible') return;
          const now = Date.now();
          if (now - lastUpdateCheck < UPDATE_CHECK_MIN_INTERVAL_MS) return;
          lastUpdateCheck = now;
          registration.update().catch(() => {
            // Silently ignore transient offline update checks.
          });
        });
      })
      .catch(() => {
        // Silently ignore registration errors (e.g., restricted browser contexts).
      });
  });
}
