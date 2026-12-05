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

const sourceFile = 'scrape-clonewebsite.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const url = str(ctx, 'url');
  const outDir = path.join(ctx.workdir, 'crawl');
  const res = await runCli(sourceFile, [url, '--out', outDir, '--zip'], {
    cwd: ctx.workdir,
    timeout: 240_000,
  });

  if (res.timedOut) throw new ToolError('Crawl melebihi batas waktu 240 detik.', 'TIMEOUT');
  if (res.code !== 0) throw errorFromCli(res.stderr, res.stdout, 'Crawl gagal dijalankan.');

  const summary = lastJson(res.stdout) as Record<string, unknown>;
  if (summary?.success !== true) {
    throw new ToolError(
      String((summary?.error as string) ?? 'Crawl tidak menghasilkan output.'),
      'CRAWL_FAILED',
    );
  }

  const files = [];
  const zip = summary.zip ? await registerExisting(ctx, String(summary.zip)) : null;
  if (zip) files.push(zip);
  const manifest = summary.manifest ? await registerExisting(ctx, String(summary.manifest)) : null;
  if (manifest) files.push(manifest);

  return {
    data: {
      target: summary.target ?? url,
      host: summary.host ?? null,
      totalFiles: summary.totalFiles ?? 0,
      totalBytes: summary.totalBytes ?? 0,
      byType: summary.byType ?? {},
      sourceMaps: summary.sourceMaps ?? null,
      errors: summary.errors ?? 0,
      skipped: summary.skipped ?? 0,
      manifest: summary.manifest ?? null,
      zip: summary.zip ?? null,
      files: Array.isArray(summary.files) ? summary.files.slice(0, 400) : [],
    },
    files,
    message: 'Crawl selesai. ZIP dan manifest tersedia.',
    warning:
      Number(summary.errors ?? 0) > 0
        ? `${summary.errors} resource gagal diambil; lihat daftar errors pada manifest.`
        : undefined,
  };
}

export const websiteClonerAdapter: ToolAdapter = { sourceFile, run };
