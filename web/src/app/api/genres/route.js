import { NextResponse } from 'next/server';
import { getGenresData } from '@/lib/scraper';
import { getProviderFromRequest } from '@/lib/provider-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(request) {
  try {
    const provider = getProviderFromRequest(request);
    return NextResponse.json(await getGenresData({ provider }));
  } catch (error) {
    return NextResponse.json({ author: 'shirayuki', error: error.message }, { status: 500 });
  }
}
