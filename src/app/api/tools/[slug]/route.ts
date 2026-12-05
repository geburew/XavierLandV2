import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { getTool } from '@/features/tools/registry';
import { getAdapter } from '@/features/tools/adapters';
import { ToolError } from '@/server/execution/executor';
import { rateLimit, tryAcquire, release } from '@/server/security/rate-limit';
import { parseAndValidateInput } from '@/server/security/input-validate';
import { newWorkdir, registerFile } from '@/server/storage/temp-store';
import type { ToolEnvelope } from '@/features/tools/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function ipOf(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0]!.trim();
  return req.headers.get('x-real-ip') ?? 'unknown';
}

function envelope(toolId: string, ok: boolean, requestId: string, extra: Partial<ToolEnvelope>): ToolEnvelope {
  return {
    ok,
    toolId,
    data: null,
    files: [],
    message: '',
    requestId,
    ...extra,
  };
}

function errorResponse(requestId: string, toolId: string, err: unknown): NextResponse {
  const message = err instanceof ToolError ? err.message : 'Kesalahan internal. Coba lagi nanti.';
  const code = err instanceof ToolError ? err.code : 'INTERNAL';
  const status =
    err instanceof ToolError && (code === 'INVALID_INPUT' || code === 'INVALID_URL' || code === 'BLOCKED_HOST' || code === 'PRIVATE_HOST' || code === 'MISSING_FILE' || code === 'AUTH_REQUIRED' || code === 'MISSING_DEPENDENCY')
      ? 400
      : 502;
  return NextResponse.json(envelope(toolId, false, requestId, { message, data: { code } }), { status });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const requestId = randomUUID().slice(0, 12);
  const tool = getTool(slug);

  if (!tool) {
    return NextResponse.json({ ok: false, toolId: slug, message: 'Tool tidak ditemukan.', data: { code: 'NOT_FOUND' }, files: [], requestId }, { status: 404 });
  }

  const ip = ipOf(req);
  const limit = Number(process.env.XAVIERLAND_RATE_LIMIT) || 20;
  const windowMs = (Number(process.env.XAVIERLAND_RATE_WINDOW_MINUTES) || 5) * 60_000;
  const rl = rateLimit(`${ip}:${slug}`, { limit, windowMs });
  if (!rl.allowed) {
    return NextResponse.json(
      envelope(slug, false, requestId, { message: `Terlalu banyak permintaan. Coba lagi dalam ${rl.retryAfterSec}s.`, data: { code: 'RATE_LIMITED' } }),
      { status: 429 },
    );
  }

  if (!tryAcquire(slug)) {
    return NextResponse.json(
      envelope(slug, false, requestId, { message: 'Tool sedang sibuk; coba lagi sebentar lagi.', data: { code: 'BUSY' } }),
      { status: 429 },
    );
  }

  const workdir = await newWorkdir(requestId);
  try {
    const { values, files } = await parseAndValidateInput(tool, await req.formData(), workdir);
    const adapter = getAdapter(tool.adapterKey);

    const out = await adapter.run({
      requestId,
      workdir,
      values,
      files,
      env: process.env,
      registerFile: (absPath, meta) => registerFile(absPath, meta),
    });

    return NextResponse.json(
      envelope(slug, true, requestId, {
        data: out.data,
        files: out.files,
        message: out.message,
        ...(out.warning ? { warning: out.warning } : {}),
      }),
      { status: 200 },
    );
  } catch (err) {
    return errorResponse(requestId, slug, err);
  } finally {
    release(slug);
  }
}
