import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { runCli, ToolError } from '@/server/execution/executor';
import {
  lastJson,
  registerDir,
  requireRuntime,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';
import { runtimeFacts } from '@/server/execution/dependency-check';

const sourceFile = 'scrape-txt2img.js';

interface Report {
  status?: { success?: boolean; failure?: string };
  prompt?: string;
  negativePrompt?: string;
  artStyle?: { requested?: string; applied?: string; exact?: boolean };
  shape?: { requested?: string; appliedResolution?: string | null; uiLabel?: string | null };
  jumlahGambar?: { diminta?: number; hasil?: number; tersediaDariGenerator?: string[] };
  hasilGenerate?: Array<{ file?: string; format?: string; dimensi?: string | null; seed?: number | null; ukuran?: string }>;
  parameterGenerasi?: Record<string, unknown>;
  engineInfo?: Record<string, unknown>;
  proses?: Record<string, unknown>;
  durationMs?: number;
  generatedAt?: string;
}

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const facts = runtimeFacts();
  requireRuntime(
    facts.playwrightCore,
    'Playwright Core/Chromium belum tersedia di server. Fitur dinonaktifkan.',
  );

  const prompt = str(ctx, 'prompt');
  if (!prompt.trim()) throw new ToolError('Prompt wajib diisi.', 'INVALID_INPUT');

  const genDir = path.join(ctx.workdir, 'gen');
  const reportPath = path.join(ctx.workdir, 'report.json');
  const args = [
    `--prompt=${prompt}`,
    `--style=${str(ctx, 'style') || 'Painted Anime'}`,
    `--shape=${str(ctx, 'shape') || 'Square'}`,
    `--count=${str(ctx, 'count') || '2'}`,
    `--out=${genDir}`,
    `--report=${reportPath}`,
  ];

  const res = await runCli(sourceFile, args, { cwd: ctx.workdir, timeout: 400_000 });
  if (res.timedOut) throw new ToolError('Generator melebihi batas waktu.', 'TIMEOUT');

  // The source always writes the report file; prefer it over stdout (which is
  // human-readable on success and only JSON on failure).
  let reportText = '';
  try {
    reportText = await readFile(reportPath, 'utf8');
  } catch {
    reportText = '';
  }
  const report = (reportText ? lastJson(reportText) : lastJson(res.stdout)) as Report;
  if (!report || !report.status) {
    throw new ToolError(
      String((res.stderr || res.stdout || '').slice(-400)) || 'Proses Perchance tidak menghasilkan laporan.',
      'PROVIDER_ERROR',
    );
  }
  const ok = report.status.success === true;
  const failure = report.status.failure ?? '';

  const files = await registerDir(ctx, genDir, { limit: 8 });
  const results = Array.isArray(report.hasilGenerate) ? report.hasilGenerate : [];

  if (!ok) {
    throw new ToolError(
      failure || 'Perchance menolak permintaan atau menuntut verifikasi.',
      'PROVIDER_ERROR',
    );
  }

  return {
    data: {
      prompt: report.prompt ?? prompt,
      negativePrompt: report.negativePrompt ?? null,
      artStyle: report.artStyle ?? null,
      shape: report.shape ?? null,
      jumlahGambar: report.jumlahGambar ?? null,
      parameterGenerasi: report.parameterGenerasi ?? null,
      engineInfo: report.engineInfo ?? null,
      proses: report.proses ?? null,
      durationMs: report.durationMs ?? null,
      hasilGenerate: results.map((r) => ({
        file: r.file ?? null,
        format: r.format ?? null,
        dimensi: r.dimensi ?? null,
        seed: r.seed ?? null,
        ukuran: r.ukuran ?? null,
      })),
    },
    files,
    message: 'Gambar berhasil dibuat.',
    warning: 'Provider dapat meminta verifikasi; XavierLand tidak melewati challenge anti-bot.',
  };
}

export const perchanceImageGeneratorAdapter: ToolAdapter = { sourceFile, run };
