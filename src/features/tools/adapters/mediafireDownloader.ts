import path from 'node:path';
import { runCli, ToolError } from '@/server/execution/executor';
import { stat, unlink } from 'node:fs/promises';
import {
  errorFromCli,
  lastJson,
  registerExisting,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-mediafiredl.js';
const MAX_SAVED_BYTES = 100 * 1024 * 1024;

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const url = str(ctx, 'url');
  const outDir = path.join(ctx.workdir, 'downloads');
  const res = await runCli(sourceFile, [url, '--out', outDir], {
    cwd: ctx.workdir,
    timeout: 200_000,
  });

  if (res.timedOut) throw new ToolError('Unduhan MediaFire melebihi batas waktu.', 'TIMEOUT');
  if (!res.stdout.trim()) throw errorFromCli(res.stderr, res.stdout, 'MediaFire tidak merespons.');

  const results = lastJson(res.stdout) as Array<Record<string, unknown>>;
  const first = results?.[0];
  if (!first) throw new ToolError('MediaFire tidak mengembalikan hasil.', 'EMPTY_RESULT');

  const files = [];
  const stream = (first.fileStream ?? {}) as Record<string, unknown>;
  const savedPath = typeof stream.savedPath === 'string' ? stream.savedPath : null;
  if (savedPath) {
    const abs = path.resolve(ctx.workdir, savedPath);
    try {
      const st = await stat(abs);
      if (st.size > MAX_SAVED_BYTES) {
        await unlink(abs).catch(() => undefined);
        throw new ToolError('File MediaFire terlalu besar (>100 MB) dan tidak disimpan.', 'FILE_TOO_LARGE');
      }
    } catch (e) {
      if (e instanceof ToolError) throw e;
    }
    const meta = await registerExisting(ctx, abs);
    if (meta) files.push(meta);
  }

  return {
    data: {
      fileName: first.fileName ?? null,
      fileSize: first.fileSize ?? null,
      fileType: first.fileType ?? null,
      fileId: first.fileId ?? null,
      downloadUrl: first.downloadUrl ?? null,
      saved: stream.status === 'downloaded',
      bytes: stream.bytes ?? null,
    },
    files,
    message: stream.status === 'downloaded' ? 'File MediaFire berhasil diunduh.' : 'Informasi file MediaFire ditemukan.',
  };
}

export const mediafireDownloaderAdapter: ToolAdapter = { sourceFile, run };
