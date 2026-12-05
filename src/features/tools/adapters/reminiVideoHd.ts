import { callBridge, ToolError } from '@/server/execution/executor';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { runtimeFacts } from '@/server/execution/dependency-check';
import {
  firstFile,
  registerExisting,
  requireRuntime,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';
import { scrapersDir } from '@/server/execution/executor';

const sourceFile = 'scrape-remini-video-hd.js';

async function cleanupScraperArtifacts(): Promise<void> {
  const dir = scrapersDir();
  await unlink(path.join(dir, 'result.json')).catch(() => undefined);
  try {
    const { readdir, rm } = await import('node:fs/promises');
    const out = path.join(dir, 'output');
    for (const f of await readdir(out).catch(() => [] as string[])) {
      if (f.startsWith('result_') && f.endsWith('.json')) {
        await rm(path.join(out, f), { force: true }).catch(() => undefined);
      }
    }
  } catch {
    /* best effort */
  }
}

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const facts = runtimeFacts();
  requireRuntime(facts.ffmpeg && facts.ffprobe, 'ffmpeg/ffprobe belum tersedia di server. Fitur dinonaktifkan.');

  const file = firstFile(ctx);
  const result = (await callBridge({
    sourceFile,
    exportName: 'enhance',
    callArgs: [file.absPath],
    cwd: ctx.workdir,
    timeout: 300_000,
  })) as Record<string, unknown>;

  if (result?.status !== true) {
    throw new ToolError(String(result?.error ?? 'Enhance video gagal.'), 'ENHANCE_FAILED');
  }

  const files = [];
  const out = result.enhanced_video ? await registerExisting(ctx, String(result.enhanced_video)) : null;
  if (out) files.push(out);

  await cleanupScraperArtifacts();

  return {
    data: {
      feature: result.feature ?? null,
      original_filename: result.original_filename ?? null,
      output_filename: result.output_filename ?? null,
      original_size: result.original_size ?? null,
      output_size: result.output_size ?? null,
      original_resolution: result.original_resolution ?? null,
      output_resolution: result.output_resolution ?? null,
      original_duration: result.original_duration ?? null,
      output_duration: result.output_duration ?? null,
      original_fps: result.original_fps ?? null,
      output_fps: result.output_fps ?? null,
      output_format: result.output_format ?? null,
      enhancement_scale: result.enhancement_scale ?? null,
      processing_time: result.processing_time ?? null,
      job_id: result.job_id ?? null,
    },
    files,
    message: 'Video berhasil diproses.',
  };
}

export const reminiVideoHdAdapter: ToolAdapter = { sourceFile, run };
