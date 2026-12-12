import { NextResponse } from 'next/server';
import { getScheduleData } from '@/lib/scraper';
import { getProviderFromRequest } from '@/lib/provider-server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function GET(request) {
  try {
    const provider = getProviderFromRequest(request);
    const { searchParams } = new URL(request.url);
    const day = searchParams.get('day') || 'all';
    const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
    return NextResponse.json(await getScheduleData({ provider, day, page }));
  } catch (error) {
    return NextResponse.json({ author: 'shirayuki', error: error.message }, { status: 500 });
  }
}
