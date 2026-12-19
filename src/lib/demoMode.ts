/** Demo/simulator UI is hidden for normal visitors; add ?demo=1 to reveal it. */
export function isDemoMode(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      window.sessionStorage.setItem('fogmode_demo', '1');
      return true;
    }
    if (params.get('demo') === '0') {
      window.sessionStorage.removeItem('fogmode_demo');
      return false;
    }
    return window.sessionStorage.getItem('fogmode_demo') === '1';
  } catch {
    return false;
  }
}
