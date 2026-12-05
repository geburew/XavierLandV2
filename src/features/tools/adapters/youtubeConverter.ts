import { runCli, ToolError } from '@/server/execution/executor';
import {
  errorFromCli,
  lastJson,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-y2mate.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const url = str(ctx, 'url');
  const format = str(ctx, 'format') === 'mp4' ? 'mp4' : 'mp3';
  const res = await runCli(sourceFile, [url, format], { cwd: ctx.workdir, timeout: 200_000 });

  if (res.timedOut) throw new ToolError('Konversi melebihi batas waktu.', 'TIMEOUT');
  if (!res.stdout.trim()) throw errorFromCli(res.stderr, res.stdout, 'Provider konversi tidak merespons.');

  const parsed = lastJson(res.stdout) as Record<string, unknown>;
  if (parsed?.success !== true) {
    throw new ToolError(String(parsed?.error ?? 'Konversi gagal.'), 'PROVIDER_ERROR');
  }

  const site = (parsed.data ?? {}) as Record<string, unknown>;
  const conv = (parsed.conversion ?? null) as Record<string, unknown> | null;
  const siteInfo = (site.site ?? {}) as Record<string, unknown>;

  return {
    data: {
      site: {
        title: siteInfo.title ?? null,
        description: siteInfo.description ?? null,
        site_name: (site.page_metadata as Record<string, unknown> | undefined)?.title ?? null,
        converter: site.converter ?? null,
        backend: {
          api_key_found: (site.backend as Record<string, unknown> | undefined)?.api_key_found ?? null,
          progress_stages: (site.backend as Record<string, unknown> | undefined)?.progress_stages ?? null,
        },
      },
      conversion: conv
        ? {
            video_id: conv.video_id ?? null,
            format: conv.format ?? format,
            title: conv.title ?? null,
            status: conv.status ?? null,
            progress_stage: conv.progress_stage ?? null,
            download_url: conv.download_url ?? null,
            message: conv.message ?? null,
          }
        : null,
    },
    files: [],
    message:
      conv?.status === 'completed'
        ? 'Konversi selesai; file siap diunduh.'
        : 'Metadata konversi diambil.',
    warning:
      conv?.status !== 'completed'
        ? 'Unduh hanya konten yang Anda miliki atau diizinkan pemegang hak.'
        : undefined,
  };
}

export const youtubeConverterAdapter: ToolAdapter = { sourceFile, run };
