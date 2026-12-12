export const PROVIDER_COOKIE = 'yukianime_provider';
export const DEFAULT_PROVIDER = 'kuramanime';

export const PROVIDERS = [
  {
    id: 'kuramanime',
    label: 'Kuramanime',
    shortLabel: 'Anime',
    source: 'v20.kuramanime.ing',
    description: 'Anime sub Indo',
  },
  {
    id: 'anichin',
    label: 'Anichin',
    shortLabel: 'Donghua',
    source: 'anichin.moe',
    description: 'Donghua sub Indo',
  },
];

export function normalizeProvider(value) {
  return String(value || '').toLowerCase() === 'anichin' ? 'anichin' : DEFAULT_PROVIDER;
}

export function inferProviderFromId(id) {
  return String(id || '').toLowerCase() === 'anichin' ? 'anichin' : DEFAULT_PROVIDER;
}

export function getProviderMeta(id) {
  const norm = normalizeProvider(id);
  return PROVIDERS.find((p) => p.id === norm) || PROVIDERS[0];
}
