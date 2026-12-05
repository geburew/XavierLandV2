import { runCli, ToolError } from '@/server/execution/executor';
import {
  errorFromCli,
  firstFile,
  lastJson,
  registerExisting,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-unblurimg.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const file = firstFile(ctx);
  const resolution = str(ctx, 'resolution') || '2K';
  const res = await runCli(sourceFile, [file.absPath, resolution, '--out', ctx.workdir], {
    cwd: ctx.workdir,
    timeout: 600_000,
  });

  if (res.timedOut) throw new ToolError('Proses unblur melebihi batas waktu.', 'TIMEOUT');
  if (!res.stdout.trim()) throw errorFromCli(res.stderr, res.stdout, 'Provider unblur tidak merespons.');

  const parsed = lastJson(res.stdout) as Record<string, unknown>;
  const status = (parsed.Status ?? {}) as Record<string, unknown>;
  if (status.state !== 'SUCCESS') {
    throw new ToolError(
      String(status.message ?? status.state ?? 'Provider gagal memproses gambar.'),
      'PROVIDER_ERROR',
    );
  }

  const hasil = (parsed.Hasil ?? {}) as Record<string, unknown>;
  const lokasi = (hasil.file_lokal ?? {}) as Record<string, unknown>;
  const files = [];
  const out = typeof lokasi.saved_to === 'string' ? await registerExisting(ctx, String(lokasi.saved_to)) : null;
  if (out) files.push(out);

  return {
    data: {
      status: status,
      'Processing Time': parsed['Processing Time'] ?? null,
      'AI Model': parsed['AI Model'] ?? null,
      Quality: parsed.Quality ?? null,
      Hasil: {
        job_id: hasil.job_id ?? null,
        output_image_url: hasil.output_image_url ?? null,
        success: Boolean(hasil.success),
      },
    },
    files,
    message: 'Gambar berhasil diperjelas.',
    warning: 'Kuota provider bersifat per-IP dan dapat berubah; kegagalan kuota dilaporkan apa adanya.',
  };
}

export const unblurImageAdapter: ToolAdapter = { sourceFile, run };
