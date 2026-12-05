import { callBridge } from '@/server/execution/executor';
import { str, unwrapTuple, type AdapterContext, type AdapterOutput, type ToolAdapter } from './_shared';

const sourceFile = 'scrape-WebToPrompt.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const target = str(ctx, 'url');
  const result = await callBridge({
    sourceFile,
    exportName: 'scrapeWebToPrompt',
    input: target,
    cwd: ctx.workdir,
    timeout: 200_000,
  });

  const data = unwrapTuple<Record<string, unknown>>(result);
  const item = data[0] ?? {};
  const design = (item.design ?? {}) as Record<string, unknown>;

  return {
    data: {
      target: item.target ?? target,
      prompt: item.prompt ?? '',
      design: {
        url: design.url ?? null,
        format: design.format ?? 'markdown',
        content: design.content ?? null,
        error: design.error ?? null,
      },
      engine: item.engine ?? null,
      durationMs: item.durationMs ?? null,
    },
    files: [],
    message: 'Prompt dan sistem desain berhasil diambil.',
  };
}

export const webToPromptAdapter: ToolAdapter = { sourceFile, run };
