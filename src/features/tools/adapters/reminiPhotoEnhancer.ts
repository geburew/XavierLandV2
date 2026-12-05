import { callBridge, ToolError } from '@/server/execution/executor';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { scrapersDir } from '@/server/execution/executor';
import {
  firstFile,
  registerExisting,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-remini.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const file = firstFile(ctx);
  const result = (await callBridge({
    sourceFile,
    exportName: 'enhance',
    callArgs: [file.absPath],
    cwd: ctx.workdir,
    timeout: 180_000,
  })) as Record<string, unknown>;

  if (result?.status !== true) {
    throw new ToolError(String(result?.error ?? 'Enhance foto gagal.'), 'ENHANCE_FAILED');
  }

  const files = [];
  const out = result.enhanced_image ? await registerExisting(ctx, String(result.enhanced_image)) : null;
  if (out) files.push(out);

  await unlink(path.join(scrapersDir(), 'result.json')).catch(() => undefined);

  return {
    data: {
      feature: result.feature ?? null,
      original_filename: result.original_filename ?? null,
      output_filename: result.output_filename ?? null,
      original_size: result.original_size ?? null,
      output_size: result.output_size ?? null,
      original_resolution: result.original_resolution ?? null,
      output_resolution: result.output_resolution ?? null,
      output_format: result.output_format ?? null,
      processing_time: result.processing_time ?? null,
      job_id: result.job_id ?? null,
    },
    files,
    message: 'Foto berhasil diproses.',
  };
}

export const reminiPhotoEnhancerAdapter: ToolAdapter = { sourceFile, run };
