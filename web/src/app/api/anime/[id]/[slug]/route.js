import { NextResponse } from 'next/server';
import { getAnimeDetailData } from '@/lib/scraper';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(_request, { params }) {
  try {
    const { id, slug } = await params;
    return NextResponse.json(await getAnimeDetailData({ id, slug }));
  } catch (error) {
    return NextResponse.json({ author: 'shirayuki', error: error.message }, { status: 500 });
  }
}
