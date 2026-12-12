import { resolveStream as resolveKuramanimeStream } from '../../../src/stream.js';
import { resolveAnichinStream } from '../../../src/providers/anichin/stream.js';
import { inferProviderFromId } from '@/lib/providers';

export async function resolveStream({ id, slug, episode, server = null }) {
  const provider = inferProviderFromId(id);
  if (provider === 'anichin') {
    return resolveAnichinStream({ slug, episode, server });
  }
  return resolveKuramanimeStream({ id, slug, episode, server });
}
