import { cookies } from 'next/headers';
import { PROVIDER_COOKIE, normalizeProvider } from '@/lib/providers';

export async function getActiveProvider(explicit = null) {
  if (explicit === 'kuramanime' || explicit === 'anichin') {
    return explicit;
  }
  const store = await cookies();
  return normalizeProvider(store.get(PROVIDER_COOKIE)?.value);
}

export function getProviderFromRequest(request) {
  const url = new URL(request.url);
  const fromQuery = url.searchParams.get('provider');
  if (fromQuery === 'kuramanime' || fromQuery === 'anichin') {
    return fromQuery;
  }
  const fromCookie = request.cookies?.get(PROVIDER_COOKIE)?.value;
  return normalizeProvider(fromCookie);
}
