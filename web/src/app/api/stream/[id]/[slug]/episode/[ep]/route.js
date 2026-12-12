import { NextResponse } from 'next/server';
import { resolveStream } from '@/lib/stream';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request, { params }) {
  const { id, slug, ep } = await params;
  const server = new URL(request.url).searchParams.get('server') || null;

  try {
    const result = await resolveStream({ id, slug, episode: ep, server });
    return NextResponse.json({ author: 'shirayuki', ...result });
  } catch (error) {
    return NextResponse.json(
      { author: 'shirayuki', error: error.message },
      { status: 502 }
    );
  }
}
