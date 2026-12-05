import path from 'node:path';
import { callBridge, ToolError } from '@/server/execution/executor';
import {
  num,
  registerExisting,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-txtimg.js';

function argvFor(ctx: AdapterContext, opts: { generate: boolean }): string[] {
  const prompt = str(ctx, 'prompt');
  const model = str(ctx, 'model').trim();
  const format = str(ctx, 'format') || 'jpg';
  const args: string[] = [];
  if (opts.generate) {
    if (!prompt.trim()) throw new ToolError('Prompt wajib diisi.', 'INVALID_INPUT');
    args.push(`--prompt=${prompt}`);
    args.push(`--width=${num(ctx, 'width', 1024)}`);
    args.push(`--height=${num(ctx, 'height', 1024)}`);
    args.push(`--format=${format}`);
  }
  if (model) args.push(`--model=${model}`);
  return args;
}

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const imgPath = path.join(ctx.workdir, `image.${str(ctx, 'format') || 'jpg'}`);
  const modelsPath = path.join(ctx.workdir, 'pollinations_models.json');

  const args = argvFor(ctx, { generate: true });
  args.push(`--output=${imgPath}`, `--output-json=${modelsPath}`);

  const result = (await callBridge({
    sourceFile,
    exportName: 'scrape',
    argv: args,
    cwd: ctx.workdir,
    timeout: 120_000,
  })) as Record<string, unknown>;

  const gen = (result?.generated_image ?? null) as Record<string, unknown> | null;
  if (!gen) {
    throw new ToolError(
      String(result?.generated_image_error ?? 'Provider tidak menghasilkan gambar.'),
      'GENERATE_FAILED',
    );
  }

  const files = [];
  const img = await registerExisting(ctx, imgPath);
  if (img) files.push(img);

  const models = Array.isArray(result?.models) ? (result.models as Array<Record<string, unknown>>) : [];

  return {
    data: {
      target_url: result?.target_url ?? null,
      scraped_at: result?.scraped_at ?? null,
      total_models: result?.total_models ?? models.length,
      models: models.map((m) => ({
        model_id: m.model_id ?? null,
        model_name: m.model_name ?? null,
        description: m.description ?? null,
        status: m.status ?? null,
      })),
      api_info: result?.api_info ?? null,
      generated_image: {
        url: gen.url ?? null,
        size_bytes: gen.size_bytes ?? null,
        status: gen.status ?? null,
      },
    },
    files,
    message: 'Gambar berhasil dibuat.',
  };
}

async function meta(ctx: { workdir: string }): Promise<unknown> {
  const modelsPath = path.join(ctx.workdir, 'pollinations_models.json');
  const result = (await callBridge({
    sourceFile,
    exportName: 'scrape',
    argv: [`--output-json=${modelsPath}`],
    cwd: ctx.workdir,
    timeout: 120_000,
  })) as Record<string, unknown>;
  const models = Array.isArray(result?.models) ? (result.models as Array<Record<string, unknown>>) : [];
  return {
    total_models: result?.total_models ?? models.length,
    models: models.map((m) => ({
      model_id: m.model_id ?? null,
      model_name: m.model_name ?? null,
      description: m.description ?? null,
      status: m.status ?? null,
    })),
    api_info: result?.api_info ?? null,
  };
}

export const pollinationsImageGeneratorAdapter: ToolAdapter = { sourceFile, run, meta };
