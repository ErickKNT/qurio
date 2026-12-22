import { AppPath } from '@/types';

export interface RouteParams {
  exerciseId?: string;
  trackSlug?: string;
  verifyCode?: string;
  profileSlug?: string;
}

/**
 * Traduce un AppPath y parámetros a una URL amigable para History API (C-05).
 */
export function pathToUrl(path: AppPath, params?: RouteParams): string {
  switch (path) {
    case 'dashboard':
      return '/';
    case 'tracks':
      return params?.trackSlug ? `/tracks/${params.trackSlug}` : '/tracks';
    case 'interviews':
      return '/interviews';
    case 'reference':
      return '/reference';
    case 'playground':
      return '/playground';
    case 'achievements':
      return '/achievements';
    case 'profile':
      return '/profile';
    case 'exercise':
      return params?.exerciseId ? `/exercises/${params.exerciseId}` : '/exercises';
    case 'verify':
      return params?.verifyCode ? `/verify/${params.verifyCode}` : '/verify';
    case 'public-profile':
      return params?.profileSlug ? `/u/${encodeURIComponent(params.profileSlug)}` : '/404';
    case 'admin':
      return '/admin';
    case 'auth-confirm':
      return '/auth/confirm';
    case 'reset-password':
      return '/reset-password';
    case 'not-found':
      return '/404';
    default:
      return '/';
  }
}

/**
 * Parsea window.location.pathname en un AppPath y parámetros estructurados (C-05).
 */
export function parseLocation(pathname: string): { path: AppPath; exerciseId?: string; trackSlug?: string; verifyCode?: string; profileSlug?: string } {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/' || clean === '') return { path: 'dashboard' };
  if (clean === '/tracks') return { path: 'tracks' };
  if (clean.startsWith('/tracks/')) {
    const slug = clean.replace('/tracks/', '');
    return { path: 'tracks', trackSlug: slug };
  }
  if (clean === '/playground') return { path: 'playground' };
  if (clean === '/interviews') return { path: 'interviews' };
  if (clean === '/reference') return { path: 'reference' };
  if (clean === '/achievements') return { path: 'achievements' };
  if (clean === '/profile') return { path: 'profile' };
  if (clean === '/exercises' || clean === '/exercise') return { path: 'exercise' };
  if (clean.startsWith('/exercises/')) {
    const id = clean.replace('/exercises/', '');
    return { path: 'exercise', exerciseId: id };
  }
  if (clean.startsWith('/verify/')) {
    const code = clean.replace('/verify/', '');
    return { path: 'verify', verifyCode: code };
  }
  if (clean.startsWith('/u/')) {
    const rawSlug = clean.slice(3).split('/')[0];
    if (rawSlug) {
      let decoded = rawSlug;
      try {
        decoded = decodeURIComponent(rawSlug);
      } catch {
        decoded = rawSlug;
      }
      return { path: 'public-profile', profileSlug: decoded };
    }
    return { path: 'not-found' };
  }
  if (clean === '/auth/confirm' || clean === '/auth-confirm') return { path: 'auth-confirm' };
  if (clean === '/reset-password') return { path: 'reset-password' };
  if (clean === '/admin') return { path: 'admin' };
  return { path: 'not-found' };
}
