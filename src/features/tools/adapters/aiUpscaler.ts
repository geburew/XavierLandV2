import path from 'node:path';
import { callBridge, ToolError } from '@/server/execution/executor';
import {
  firstFile,
  registerExisting,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-freeupscaler.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const file = firstFile(ctx);
  const type = str(ctx, 'type') === 'video' ? 'video' : 'image';
  const model = str(ctx, 'model') || 'medium';
  const scale = str(ctx, 'scale') || '2x';

  const result = (await callBridge({
    sourceFile,
    exportName: 'analyze',
    // The source's `load()` accepts a plain filesystem path (it does
    // `path.resolve(source)`), a Buffer, or { buffer/base64 }. It does NOT
    // accept { path } — that would stringify to "[object Object]".
    callArgs: [
      file.absPath,
      { type, model, scale, write: true, out: path.join(ctx.workdir, 'result.json') },
    ],
    cwd: ctx.workdir,
    timeout: 160_000,
  })) as Record<string, unknown>;

  if (result?.status === 'error') {
    const err = (result.error ?? {}) as Record<string, unknown>;
    throw new ToolError(
      String(err.error_message ?? result?.message ?? 'Analisis media gagal.'),
      'ANALYZE_FAILED',
    );
  }
  if (result?.status !== 'success') {
    throw new ToolError('Provider upscaler tidak menyelesaikan analisis.', 'PROVIDER_ERROR');
  }

  const report = await registerExisting(ctx, path.join(ctx.workdir, 'result.json'));
  const files = report ? [report] : [];

  return {
    data: {
      status: result.status,
      job_id: result.job_id ?? null,
      input: result.input ?? null,
      settings: result.settings ?? null,
      output: result.output ?? null,
      comparison: result.comparison ?? null,
      engine: result.engine ?? null,
      batch: result.batch ?? null,
    },
    files,
    message: 'Analisis media selesai.',
  };
}

export const aiUpscalerAdapter: ToolAdapter = { sourceFile, run };
