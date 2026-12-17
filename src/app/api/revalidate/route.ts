import { revalidateTag } from 'next/cache';
import { NextResponse, type NextRequest } from 'next/server';

import { SIGNATURE_HEADER, TIMESTAMP_HEADER, verifyRevalidation } from '@/lib/revalidate/verify';

export async function POST(request: NextRequest) {
  const body = await request.text();
  const result = verifyRevalidation({
    secret: process.env.REVALIDATE_SECRET,
    timestamp: request.headers.get(TIMESTAMP_HEADER),
    signature: request.headers.get(SIGNATURE_HEADER),
    body,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.reason },
      { status: result.status, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  for (const tag of result.payload.tags) {
    revalidateTag(tag, { expire: 0 });
  }

  return NextResponse.json(
    { revalidated: result.payload.tags.length },
    { status: 200, headers: { 'Cache-Control': 'no-store' } },
  );
}
