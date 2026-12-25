export const STAGING_ORIGIN = 'https://undef-ned-athletics-online-coaching-staging.up.railway.app';
export const MOBILE_AGENT = 'UndefinedCoachingNative/1.0';
export const MOBILE_TABS = ['overview','training','nutrition','library3d','progress','formcheck','messages','notifications','profile','athletes','appointments','game'] as const;
export function trustedNavigation(raw: string): boolean {
  try {
    const u = new URL(raw);
    if (u.origin !== STAGING_ORIGIN || u.username || u.password || u.protocol !== 'https:') return false;
    if (!['/','/dashboard','/login','/auth/confirm','/auth/callback','/reset-password','/forgot-password','/join','/join-coach','/privacy','/account-deletion'].includes(u.pathname)) return false;
    if (u.pathname === '/dashboard' && u.hash && !MOBILE_TABS.includes(u.hash.slice(1) as typeof MOBILE_TABS[number])) return false;
    return true;
  } catch { return false; }
}
export function safeTab(path: string): string {
  if (!path.startsWith('/') || path.startsWith('//')) throw new Error('Invalid app path');
  const url = STAGING_ORIGIN + path;
  if (!trustedNavigation(url)) throw new Error('Untrusted app destination');
  return url;
}
export function remainingSeconds(deadline: number, now: number): number {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
export function normalized(s: string) {
  return s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ı/g,'i').trim();
}
