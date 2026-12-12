export const PROVIDER_COOKIE = 'yukianime_provider';
export const DEFAULT_PROVIDER =
  String(process.env.NEXT_PUBLIC_DEFAULT_PROVIDER || 'anichin').toLowerCase() === 'kuramanime'
    ? 'kuramanime'
    : 'anichin';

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
  const v = String(value || '').toLowerCase();
  if (v === 'anichin') return 'anichin';
  if (v === 'kuramanime') return 'kuramanime';
  return DEFAULT_PROVIDER;
}

export function inferProviderFromId(id) {
  return String(id || '').toLowerCase() === 'anichin' ? 'anichin' : DEFAULT_PROVIDER;
}

export function getProviderMeta(id) {
  const norm = normalizeProvider(id);
  return PROVIDERS.find((p) => p.id === norm) || PROVIDERS[0];
}
