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

const sourceFile = 'scrape-wink.js';

// Verified from scrape-wink.js exports + MODES keys.
const MODES = ['HD', 'Ultra HD', 'AI UHD'] as const;

function hasSession(): boolean {
  return Boolean(process.env.WINK_COOKIE || process.env.WINK_ACCESS_TOKEN);
}

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const action = str(ctx, 'action') || 'metadata';

  if (action === 'enhance' && !hasSession()) {
    throw new ToolError(
      'Enhance memerlukan sesi login Wink yang valid. Operator belum mengonfigurasi WINK_COOKIE/WINK_ACCESS_TOKEN.',
      'AUTH_REQUIRED',
    );
  }

  if (action === 'metadata') {
    const meta = (await callBridge({
      sourceFile,
      exportName: 'scrapeMetadata',
      callArgs: [{}],
      cwd: ctx.workdir,
      timeout: 120_000,
    })) as Record<string, unknown>;

    return {
      data: {
        ok: meta.ok ?? true,
        scraped_at: meta.scraped_at ?? null,
        source: meta.source ?? null,
        feature: meta.feature ?? null,
        modes: meta.modes ?? null,
        supported_formats: meta.supported_formats ?? null,
        file_limits: meta.file_limits ?? null,
        counts: meta.counts ?? null,
        process: meta.process ?? null,
        faq: meta.faq ?? null,
        auth_available: hasSession(),
      },
      files: [],
      message: hasSession()
        ? 'Metadata Wink dimuat; sesi login tersedia untuk enhance.'
        : 'Metadata Wink dimuat. Enhance memerlukan sesi login server-side.',
      warning: hasSession() ? undefined : 'Tanpa WINK_COOKIE server-side, enhancement tidak dapat dijalankan.',
    };
  }

  const file = firstFile(ctx);
  const modeId = str(ctx, 'mode') || 'Ultra HD';
  const mode = (await callBridge({
    sourceFile,
    exportName: 'normalizeMode',
    callArgs: [modeId],
    cwd: ctx.workdir,
    timeout: 30_000,
  })) as Record<string, unknown> | null;

  if (!mode) {
    throw new ToolError(
      `Mode "${modeId}" tidak dikenal. Gunakan ${MODES.join(', ')}.`,
      'INVALID_INPUT',
    );
  }

  if (action === 'quality_test') {
    const res = (await callBridge({
      sourceFile,
      exportName: 'qualityTest',
      callArgs: [{ file: file.absPath }, mode],
      cwd: ctx.workdir,
      timeout: 120_000,
    })) as Record<string, unknown>;
    return {
      data: {
        ok: res.ok ?? false,
        mode: res.mode ?? 'quality_test',
        recommendation: res.recommendation ?? null,
        image: res.image ?? null,
        request: res.request ?? null,
      },
      files: [],
      message: 'Quality test selesai.',
    };
  }

  const outDir = path.join(ctx.workdir, 'output');
  const res = (await callBridge({
    sourceFile,
    exportName: 'enhance',
    callArgs: [{ file: file.absPath, outDir, out: path.join(outDir, 'enhanced.png') }, mode],
    cwd: ctx.workdir,
    timeout: 420_000,
  })) as Record<string, unknown>;

  if (!res.ok) {
    throw new ToolError(String(res.error ?? 'Enhance Wink gagal.'), 'PROVIDER_ERROR');
  }

  const outFile = (res.output_file as string | undefined) ?? path.join(outDir, 'enhanced.png');
  const resultFile = await registerExisting(ctx, outFile);

  return {
    data: {
      mode: res.mode ?? mode.id ?? null,
      function_id: res.function_id ?? null,
      task_id: res.task_id ?? null,
      group_id: res.group_id ?? null,
      status: res.status ?? null,
      result_url: res.result_url ?? null,
      output_file: outFile,
      output_registered: Boolean(resultFile),
      original: res.original ?? null,
      result: res.result ?? null,
      stages: res.stages ?? null,
      elapsed_ms: res.elapsed_ms ?? null,
    },
    files: resultFile ? [resultFile] : [],
    message: 'Enhance Wink selesai.',
  };
}

export const winkAiEnhancerAdapter: ToolAdapter = { sourceFile, run };
