import { NextRequest, NextResponse } from 'next/server';
import { getTool } from '@/features/tools/registry';
import { getAdapter } from '@/features/tools/adapters';
import { newWorkdir } from '@/server/storage/temp-store';
import { randomUUID } from 'node:crypto';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return NextResponse.json({ ok: false, message: 'Tool tidak ditemukan.' }, { status: 404 });

  const adapter = getAdapter(tool.adapterKey);
  if (!adapter.meta) {
    return NextResponse.json({ ok: true, meta: null, available: false });
  }

  const workdir = await newWorkdir(randomUUID().slice(0, 12));
  try {
    const meta = await adapter.meta({ workdir });
    return NextResponse.json({ ok: true, available: true, meta });
  } catch (err) {
    return NextResponse.json(
      { ok: false, message: err instanceof Error ? err.message : 'Metadata tidak tersedia.', meta: null },
      { status: 502 },
    );
  }
}
