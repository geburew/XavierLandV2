import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { runCli, ToolError } from '@/server/execution/executor';
import {
  errorFromCli,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-editImg.js';

// Verified from scrape-editImg.js MODELS: { id, fusion, free }.
const MODEL_CAPABILITY: Record<string, { fusion: boolean; free: boolean }> = {
  flux_kontext: { fusion: false, free: true },
  nano_banana: { fusion: true, free: true },
  seedream: { fusion: true, free: false },
  flux_2_pro: { fusion: true, free: false },
  nano_banana_pro: { fusion: true, free: false },
};

function parsePayload(text: string): unknown {
  const trimmed = text.trim();
  // The source prints `payload` as pretty JSON; find the first `[`.
  const idx = trimmed.search(/[[{]/);
  if (idx === -1) throw new ToolError('Response editor tidak dikenali.', 'UNKNOWN_RESPONSE');
  try {
    return JSON.parse(trimmed.slice(idx));
  } catch {
    throw new ToolError('Response editor tidak valid.', 'BAD_RESPONSE');
  }
}

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const mode = str(ctx, 'mode') === 'fusion' ? 'fusion' : 'single';
  const prompt = str(ctx, 'prompt');
  const model = str(ctx, 'model') || 'flux_kontext';
  const ratio = str(ctx, 'ratio') || 'match_input_image';
  const inputs = ctx.files.map((f) => f.absPath);

  if (mode === 'single' && inputs.length !== 1) {
    throw new ToolError('Mode single memerlukan tepat 1 gambar.', 'INVALID_INPUT');
  }
  if (mode === 'fusion' && (inputs.length < 2 || inputs.length > 5)) {
    throw new ToolError('Mode fusion memerlukan 2–5 gambar.', 'INVALID_INPUT');
  }
  const cap = MODEL_CAPABILITY[model];
  if (cap && mode === 'fusion' && !cap.fusion) {
    throw new ToolError(`Model "${model}" tidak mendukung mode fusion.`, 'INVALID_INPUT');
  }
  if (cap && !cap.free) {
    throw new ToolError(
      `Model "${model}" memerlukan login/credits yang tidak tersedia di server ini.`,
      'AUTH_REQUIRED',
    );
  }

  const outFile = path.join(ctx.workdir, 'result.json');
  const args = [
    mode === 'fusion' ? '--fusion' : '--single',
    `--model=${model}`,
    `--prompt=${prompt}`,
    `--ratio=${ratio}`,
    '--no-proxy',
    `--out=${outFile}`,
    ...inputs,
  ];

  const res = await runCli(sourceFile, args, { cwd: ctx.workdir, timeout: 220_000 });
  if (res.timedOut) throw new ToolError('Edit gambar melebihi batas waktu 220 detik.', 'TIMEOUT');

  // The source always writes result.json and prints it; prefer the file.
  let text = '';
  try {
    text = await readFile(outFile, 'utf8');
  } catch {
    text = res.stdout;
  }
  if (!text.trim()) {
    throw errorFromCli(res.stderr, res.stdout, 'Editor gambar tidak mengembalikan hasil.');
  }

  const payload = parsePayload(text);
  if (!Array.isArray(payload)) throw new ToolError('Response editor tidak dikenali.', 'UNKNOWN_RESPONSE');
  const meta = (payload[0] ?? {}) as Record<string, unknown>;
  const body = (payload[1] ?? {}) as Record<string, unknown>;
  if (meta.error) {
    throw new ToolError(String(meta.error), 'PROVIDER_ERROR');
  }

  const items = (body.data ?? []) as Array<Record<string, unknown>>;
  if (items.length === 0) throw new ToolError('Editor tidak mengembalikan hasil.', 'EMPTY_RESULT');
  const item = items[0]!;

  return {
    data: {
      mode,
      model,
      ratio,
      prompt,
      job_id: item.job_id ?? meta.job_id ?? null,
      status: item.status ?? null,
      outputs: item.output_url ?? [],
      credits_cost: item.credits_cost ?? null,
      remaining_free_times: item.remaining_free_times ?? null,
      refresh_seconds: item.refresh_seconds ?? null,
      method: meta.method ?? 'auto',
      elapsed_ms: meta.elapsed_ms ?? null,
    },
    files: [],
    message: 'Gambar berhasil diedit.',
  };
}

export const aiImageEditorAdapter: ToolAdapter = { sourceFile, run };
