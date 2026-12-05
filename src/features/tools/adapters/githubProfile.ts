import { runCli, ToolError } from '@/server/execution/executor';
import {
  errorFromCli,
  lastJson,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-githubstalk.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const query = str(ctx, 'query').trim();
  if (!query) throw new ToolError('Masukkan username atau query.', 'INVALID_INPUT');

  const res = await runCli(sourceFile, [query], {
    cwd: ctx.workdir,
    timeout: 90_000,
    env: { GS_MAX_ATTEMPTS: '3', GS_DELAY_MS: '500' },
  });

  if (res.timedOut) throw new ToolError('Lookup GitHub melebihi batas waktu.', 'TIMEOUT');
  if (res.code !== 0) throw errorFromCli(res.stderr, res.stdout, 'Lookup GitHub gagal.');

  const parsed = lastJson(res.stdout) as Record<string, unknown>;
  if (parsed?.success !== true) {
    throw new ToolError(String(parsed?.message ?? 'Profil tidak ditemukan.'), 'NOT_FOUND');
  }

  return {
    data: {
      query: parsed.query ?? query,
      source: parsed.source ?? null,
      scraped_at: parsed.scraped_at ?? null,
      profile: parsed.data ?? null,
    },
    files: [],
    message: 'Profil GitHub ditemukan.',
  };
}

export const githubProfileAdapter: ToolAdapter = { sourceFile, run };
