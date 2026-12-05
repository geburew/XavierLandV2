import { callBridge } from '@/server/execution/executor';
import { str, type AdapterContext, type AdapterOutput, type ToolAdapter } from './_shared';

const sourceFile = 'scrape-bypass.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const url = str(ctx, 'url');
  const result = (await callBridge({
    sourceFile,
    exportName: 'bypass',
    input: url,
    callArgs: [url, { timeout: 90_000, probe: true, verbose: false }],
    cwd: ctx.workdir,
    timeout: 120_000,
  })) as Record<string, unknown>;

  const status = String(result?.status ?? 'error');
  const error = (result?.error ?? null) as Record<string, unknown> | null;
  if (status === 'error') {
    throw new Error(String(error?.message ?? 'Provider gagal menyelesaikan tautan.'));
  }

  const platform = (result?.platform ?? null) as Record<string, unknown> | null;
  const final = (result?.result ?? {}) as Record<string, unknown>;
  const engine = (result?.engine ?? {}) as Record<string, unknown>;

  return {
    data: {
      status,
      input_url: (result?.request as Record<string, unknown> | undefined)?.input_url ?? url,
      platform: platform
        ? { name: platform.name, id: platform.id, support_status: platform.support_status }
        : null,
      final_url: final.final_url ?? null,
      final_domain: final.final_domain ?? null,
      final_url_status: final.final_url_status ?? null,
      destination_title: final.destination_title ?? null,
      redirects: (result?.redirect as Record<string, unknown> | undefined)?.count ?? null,
      engine: {
        status: engine.status ?? null,
        handler: engine.handler ?? null,
        processing_time: engine.processing_time ?? null,
      },
      error,
    },
    files: [],
    message: status === 'partial' ? 'Sebagian tautan berhasil diselesaikan.' : 'Tautan berhasil diselesaikan.',
    warning: status === 'partial' ? 'Provider hanya menyelesaikan sebagian proses.' : undefined,
  };
}

export const linkBypassAdapter: ToolAdapter = { sourceFile, run };
