/**
 * Keeps screen on during workout segments.
 */
let _wakeLock = null;

export const acquireWakeLock = async () => {
  if ('wakeLock' in navigator && !_wakeLock) {
    try {
      _wakeLock = await navigator.wakeLock.request('screen');
      _wakeLock.addEventListener('release', () => {
        _wakeLock = null;
      });
    } catch (e) {
      console.warn('[Wake Lock] Failed to acquire:', e);
    }
  }
};

// Re-acquire after tab becomes visible again
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState === 'visible') {
    await acquireWakeLock();
  }
});
