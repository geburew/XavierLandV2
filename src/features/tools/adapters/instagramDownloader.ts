import path from 'node:path';
import { runCli, ToolError } from '@/server/execution/executor';
import {
  errorFromCli,
  lastJson,
  registerExisting,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-igdl.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const url = str(ctx, 'url');
  const res = await runCli(sourceFile, [url, '--json'], {
    cwd: ctx.workdir,
    timeout: 200_000,
    env: { CHROMIUM_PATH: process.env.CHROMIUM_EXECUTABLE_PATH ?? '' },
  });

  if (res.timedOut) throw new ToolError('Permintaan Instagram melebihi batas waktu.', 'TIMEOUT');
  if (!res.stdout.trim()) throw errorFromCli(res.stderr, res.stdout, 'Instagram provider tidak merespons.');

  const result = lastJson(res.stdout) as Record<string, unknown>;
  const status = String(result?.status ?? 'error');
  if (status === 'error') {
    const engine = (result?.engine ?? {}) as Record<string, unknown>;
    throw new ToolError(
      String(engine.error_detail ?? result?.error ?? 'Provider menolak akses.'),
      'PROVIDER_ERROR',
    );
  }

  const storage = (result?.storage ?? {}) as { files?: Array<{ file?: string; bytes?: number; skipped?: boolean; error?: string }> };
  const files = [];
  for (const f of storage.files ?? []) {
    if (!f.file || f.skipped) continue;
    const meta = await registerExisting(ctx, path.resolve(ctx.workdir, f.file));
    if (meta) files.push(meta);
    if (files.length >= 20) break;
  }

  return {
    data: {
      status,
      source: result.source ?? null,
      creator: result.creator ?? null,
      stats: result.stats ?? null,
      description: result.description ?? null,
      taken_at: result.taken_at ?? null,
      media: result.media ?? null,
      engine: { name: (result.engine as Record<string, unknown>)?.name ?? null },
      download_failed: (storage.files ?? []).filter((f) => f.error).length,
    },
    files,
    message: status === 'partial' ? 'Sebagian media ditemukan.' : 'Media Instagram ditemukan.',
    warning: status === 'partial' ? 'Sebagian unduhan media gagal; lihat daftar error.' : undefined,
  };
}

export const instagramDownloaderAdapter: ToolAdapter = { sourceFile, run };
