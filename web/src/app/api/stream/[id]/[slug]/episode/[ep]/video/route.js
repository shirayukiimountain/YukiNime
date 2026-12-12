import { NextResponse } from 'next/server';
import { resolveStream } from '@/lib/stream';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

/**
 * Streams the resolved MP4 through our own server. This avoids Kuramanime's
 * CDN anti-hotlink trap: browsers sending `Sec-Fetch-Mode: no-cors` receive a
 * 10-second intro file instead of the full episode. Node-side fetch does not
 * send that header, so the full file is served.
 */
export async function GET(request, { params }) {
  const { id, slug, ep } = await params;
  const url = new URL(request.url);
  const server = url.searchParams.get('server') || null;
  const quality = url.searchParams.get('quality') || null;

  try {
    const resolved = await resolveStream({ id, slug, episode: ep, server });
    const chosen =
      resolved.sources?.find((s) => s.quality === quality) ||
      resolved.sources?.[0];
    const streamUrl = chosen?.url || resolved.url;
    if (!streamUrl) throw new Error('No playable stream URL available.');

    const range = request.headers.get('range');
    const upstreamHeaders = {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
      ...(chosen?.headers || {}),
      ...(range ? { Range: range } : {}),
    };
    const upstream = await fetch(streamUrl, {
      headers: upstreamHeaders,
    });

    const headers = new Headers();
    for (const name of [
      'content-type',
      'content-length',
      'content-range',
      'accept-ranges',
      'etag',
      'last-modified',
    ]) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    if (!headers.has('content-type')) headers.set('content-type', 'video/mp4');
    headers.set('cache-control', 'no-store');
    headers.set('x-stream-server', resolved.server || 'unknown');
    headers.set('x-stream-quality', chosen?.quality || 'auto');

    if (!upstream.ok && upstream.status !== 206) {
      return NextResponse.json(
        { error: `Upstream stream returned HTTP ${upstream.status}` },
        { status: 502 }
      );
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 502 });
  }
}
