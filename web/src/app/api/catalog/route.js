import { NextResponse } from 'next/server';
import { getCatalogData } from '@/lib/scraper';
import { getProviderFromRequest } from '@/lib/provider-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(request) {
  try {
    const provider = getProviderFromRequest(request);
    const { searchParams } = new URL(request.url);
    const kind = searchParams.get('kind') || 'ongoing';
    const orderBy = searchParams.get('order') || 'updated';
    const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
    return NextResponse.json(await getCatalogData({ provider, kind, orderBy, page }));
  } catch (error) {
    return NextResponse.json({ author: 'shirayuki', error: error.message }, { status: 500 });
  }
}
