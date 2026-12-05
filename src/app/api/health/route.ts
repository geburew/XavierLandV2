import { NextResponse } from 'next/server';
import { runtimeFacts } from '@/server/execution/dependency-check';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const facts = runtimeFacts();
  return NextResponse.json({
    ok: true,
    uptime: process.uptime(),
    runtime: {
      ffmpeg: facts.ffmpeg,
      ffprobe: facts.ffprobe,
      playwrightCore: facts.playwrightCore,
      onnxRuntime: facts.onnxRuntime,
      sharp: facts.sharp,
      jimp: facts.jimp,
      winkCookie: facts.winkCookie,
    },
  });
}
