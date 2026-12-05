import { runCli, ToolError } from '@/server/execution/executor';
import {
  errorFromCli,
  lastJson,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-tikip.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const username = str(ctx, 'username').trim().replace(/^@/, '');
  if (!/^[A-Za-z0-9._]{1,32}$/.test(username)) {
    throw new ToolError('Username TikTok tidak valid.', 'INVALID_INPUT');
  }

  const res = await runCli(sourceFile, [username, '--no-doh'], {
    cwd: ctx.workdir,
    timeout: 120_000,
  });

  if (res.timedOut) throw new ToolError('Lookup TikTok melebihi batas waktu.', 'TIMEOUT');
  if (!res.stdout.trim()) throw errorFromCli(res.stderr, res.stdout, 'Provider TikTok tidak merespons.');

  const parsed = lastJson(res.stdout) as Record<string, unknown>;
  if (parsed?.status === 'error') {
    throw new ToolError(String(parsed.error ?? 'Profil tidak ditemukan.'), 'NOT_FOUND');
  }

  return {
    data: {
      searchedUsername: parsed.searchedUsername ?? '@' + username,
      status: parsed.status ?? null,
      source: parsed.source ?? null,
      fetchedAt: parsed.fetchedAt ?? null,
      profile: parsed.profile ?? null,
      stats: parsed.stats ?? null,
      derived: parsed.derived ?? null,
      dataAvailability: parsed.dataAvailability ?? null,
      warnings: parsed.warnings ?? [],
    },
    files: [],
    message: 'Profil TikTok publik ditemukan.',
    warning:
      parsed.status === 'no_data'
        ? 'Provider tidak menemukan data profil untuk username ini.'
        : parsed.status === 'partial'
          ? 'Sebagian data profil tidak tersedia.'
          : undefined,
  };
}

export const tiktokProfileAdapter: ToolAdapter = { sourceFile, run };
