import { NextResponse } from 'next/server';
import { getEpisodeData } from '@/lib/scraper';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(_request, { params }) {
  try {
    const { id, slug, ep } = await params;
    return NextResponse.json(await getEpisodeData({ id, slug, episode: ep }));
  } catch (error) {
    return NextResponse.json({ author: 'shirayuki', error: error.message }, { status: 500 });
  }
}
