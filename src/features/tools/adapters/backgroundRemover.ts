import path from 'node:path';
import { callBridge, ToolError } from '@/server/execution/executor';
import { runtimeFacts } from '@/server/execution/dependency-check';
import {
  firstFile,
  registerExisting,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-removebg.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const file = firstFile(ctx);
  // The source resolves a local ONNX runtime (onnxruntime-node preferred,
  // onnxruntime-web fallback). Without either it throws MODULE_NOT_FOUND;
  // fail fast with an actionable message instead of a raw stack.
  if (!runtimeFacts().onnxRuntime) {
    throw new ToolError(
      'Background Remover butuh runtime ONNX (onnxruntime-node atau onnxruntime-web) yang belum terpasang di server. ' +
        'Pasang salah satunya (mis. `npm i onnxruntime-web`) lalu coba lagi, atau gunakan tool lain.',
      'MISSING_DEPENDENCY',
    );
  }
  const model = str(ctx, 'model') === 'full' ? 'full' : 'lite';
  const saveTo = path.join(ctx.workdir, 'removed-background.png');
  const previewTo = path.join(ctx.workdir, 'removed-background-preview.png');

  const result = (await callBridge({
    sourceFile,
    exportName: 'removeBackground',
    callArgs: [
      { path: file.absPath },
      { engine: 'auto', model, keepBase64: false, saveTo, previewTo, timeout: 180_000, cloudTimeout: 25_000 },
    ],
    cwd: ctx.workdir,
    timeout: 300_000,
  })) as Record<string, unknown>;

  if (result?.status !== 'success') {
    throw new ToolError(
      String(
        (result?.error as string) ??
          ((result as Record<string, unknown>).__bridgeError as string) ??
          'Penghapusan background gagal.',
      ),
      'REMOVE_BG_FAILED',
    );
  }

  const output = (result.data as Record<string, unknown>)?.output as Record<string, unknown> | undefined;
  const detection = (result.data as Record<string, unknown>)?.detection as Record<string, unknown> | null | undefined;
  const engine = (result.data as Record<string, unknown>)?.engine as Record<string, unknown> | undefined;

  const files = [];
  const out = await registerExisting(ctx, saveTo, 'removed-background.png');
  if (out) files.push(out);
  const preview = await registerExisting(ctx, previewTo, 'removed-background-preview.png');
  if (preview) files.push(preview);

  return {
    data: {
      engine: engine
        ? { name: engine.name, runtime: engine.runtime ?? null, model: engine.model ?? null, requested: engine.requested ?? null }
        : null,
      output: output
        ? {
            filename: output.filename ?? 'removed-background.png',
            format: output.format ?? 'image/png',
            width: output.width ?? null,
            height: output.height ?? null,
            size_bytes: output.size_bytes ?? null,
            background: output.background ?? 'transparent',
          }
        : null,
      detection: detection
        ? {
            foreground_detected: detection.foreground_detected ?? null,
            foreground_ratio: detection.foreground_ratio ?? null,
            bounding_box: detection.bounding_box ?? null,
          }
        : null,
      input: (result.data as Record<string, unknown>)?.input ?? null,
      processing: (result.data as Record<string, unknown>)?.processing ?? null,
      duration_ms: (result.data as Record<string, unknown>)?.duration_ms ?? null,
    },
    files,
    message: 'Background berhasil dihapus.',
  };
}

export const backgroundRemoverAdapter: ToolAdapter = { sourceFile, run };
