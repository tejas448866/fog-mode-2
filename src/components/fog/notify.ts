/**
 * Show a system notification. On Android Chrome / iOS the Notification
 * constructor throws or silently fails — notifications must go through the
 * service worker registration. Desktop falls back to the constructor.
 */
export async function notifyUser(title: string, body: string, tag = 'fog-mode-alert'): Promise<boolean> {
  try {
    if (!('Notification' in window) || Notification.permission !== 'granted') return false;
    if ('serviceWorker' in navigator) {
      try {
        const reg = await Promise.race([
          navigator.serviceWorker.ready,
          new Promise<never>((_, reject) => window.setTimeout(() => reject(new Error('sw-timeout')), 2500))
        ]);
        await reg.showNotification(title, {
          body,
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          tag,
          vibrate: [120, 60, 120]
        } as NotificationOptions);
        return true;
      } catch {
        /* fall through to constructor */
      }
    }
    new Notification(title, { body, icon: '/icon-192.png', tag });
    return true;
  } catch {
    return false;
  }
}
