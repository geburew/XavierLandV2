import path from 'node:path';
import { runCli, ToolError } from '@/server/execution/executor';
import {
  errorFromCli,
  firstFile,
  lastJson,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-scan-ai-slop.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const file = firstFile(ctx);
  const outFile = path.join(ctx.workdir, 'hivedetect-output.json');
  const res = await runCli(sourceFile, [file.absPath, `--out=${outFile}`], {
    cwd: ctx.workdir,
    timeout: 240_000,
  });

  if (res.timedOut) throw new ToolError('Analisis AI melebihi batas waktu.', 'TIMEOUT');
  if (!res.stdout.trim() && res.code !== 0) {
    throw errorFromCli(res.stderr, res.stdout, 'Provider deteksi tidak merespons.');
  }

  const parsed = lastJson(res.stdout) as Record<string, unknown>;
  const detection = parsed.detection ?? null;
  const errors = parsed.errors ?? null;
  const input = parsed.input ?? null;

  return {
    data: {
      input,
      detection: detection
        ? {
            result_id: (detection as Record<string, unknown>).result_id ?? null,
            media_type: (detection as Record<string, unknown>).media_type ?? null,
            ai_generated_score: (detection as Record<string, unknown>).ai_generated_score ?? null,
            classification: (detection as Record<string, unknown>).classification ?? null,
            classification_scores: (detection as Record<string, unknown>).classification_scores ?? null,
            model: (detection as Record<string, unknown>).model ?? null,
          }
        : null,
      errors: Array.isArray(errors) ? errors : errors ? [errors] : [],
    },
    files: [],
    message: detection ? 'Analisis selesai. Hasil bersifat indikasi, bukan kepastian forensik.' : 'Provider tidak menemukan hasil deteksi.',
    warning: !detection ? 'Tidak ada hasil deteksi dari provider.' : undefined,
  };
}

export const aiImageDetectorAdapter: ToolAdapter = { sourceFile, run };
