import { callBridge, ToolError } from '@/server/execution/executor';
import { str, type AdapterContext, type AdapterOutput, type ToolAdapter } from './_shared';

const sourceFile = 'scrape-stalkml.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const id = str(ctx, 'id').trim();
  const zone = str(ctx, 'zone').trim();
  if (!/^\d{3,20}$/.test(id)) throw new ToolError('User ID harus berupa 3–20 digit.', 'INVALID_INPUT');
  if (!/^\d{1,6}$/.test(zone)) throw new ToolError('Zone ID harus berupa 1–6 digit.', 'INVALID_INPUT');

  const result = (await callBridge({
    sourceFile,
    exportName: 'scrapeStalkML',
    callArgs: [{ id, zone }],
    cwd: ctx.workdir,
    timeout: 60_000,
  })) as Record<string, unknown>;

  const status = String(result?.status ?? 'failed');
  if (status === 'failed') {
    const errors = Array.isArray(result?.errors) ? (result.errors as string[]).join('; ') : 'Akun tidak ditemukan.';
    throw new ToolError(errors || 'Lookup gagal.', 'NOT_FOUND');
  }

  return {
    data: {
      status,
      game: result.game ?? null,
      scraped_at: result.scraped_at ?? null,
      account: result.account ?? null,
      errors: result.errors ?? [],
    },
    files: [],
    message: 'Data akun Mobile Legends ditemukan (lookup publik, bukan akses akun).',
  };
}

export const mlbbLookupAdapter: ToolAdapter = { sourceFile, run };
