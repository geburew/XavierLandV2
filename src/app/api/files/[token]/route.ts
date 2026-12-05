import { NextRequest, NextResponse } from 'next/server';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { getFile } from '@/server/storage/temp-store';
import { sanitize } from '@/server/storage/temp-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const f = getFile(token);
  if (!f) {
    return NextResponse.json({ ok: false, message: 'File tidak ditemukan atau sudah kedaluwarsa.' }, { status: 404 });
  }

  let size = 0;
  try {
    const st = await stat(f.absPath);
    size = st.size;
  } catch {
    return NextResponse.json({ ok: false, message: 'File tidak dapat diakses.' }, { status: 410 });
  }

  const name = sanitize(f.meta.name || 'download');
  const ext = f.meta.name.includes('.') ? f.meta.name.slice(f.meta.name.lastIndexOf('.')) : '';
  const disposition = `attachment; filename="${name}${ext}"; filename*=UTF-8''${encodeURIComponent(name + ext)}`;

  const headers = new Headers({
    'Content-Type': f.meta.mime ?? 'application/octet-stream',
    'Content-Length': String(size),
    'Content-Disposition': disposition,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });

  const stream = createReadStream(f.absPath);
  return new NextResponse(stream as unknown as BodyInit, { status: 200, headers });
}
