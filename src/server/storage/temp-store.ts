import { mkdtemp, mkdir, rm, unlink } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type { ResultFileMeta } from '@/features/tools/types';

export interface StoredFile {
  absPath: string;
  meta: ResultFileMeta;
  createdAt: number;
}

const root =
  process.env.XAVIERLAND_TMP_DIR ||
  path.join(os.tmpdir(), 'xavierland-' + process.pid);

const store = new Map<string, StoredFile>();

const TTL_MS = (Number(process.env.XAVIERLAND_RESULT_TTL_MINUTES) || 30) * 60_000;

export async function ensureRoot(): Promise<void> {
  await mkdir(root, { recursive: true });
}

export async function newWorkdir(requestId: string): Promise<string> {
  await ensureRoot();
  return mkdtemp(path.join(root, `req-${sanitize(requestId)}-`));
}

export function sanitize(s: string): string {
  return String(s).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'x';
}

export async function registerFile(
  absPath: string,
  meta: Omit<ResultFileMeta, 'downloadToken'>,
): Promise<ResultFileMeta> {
  await ensureRoot();
  const token = crypto.randomBytes(16).toString('hex');
  const full: ResultFileMeta = { ...meta, downloadToken: token };
  store.set(token, { absPath, meta: full, createdAt: Date.now() });
  return full;
}

export function getFile(token: string): StoredFile | undefined {
  const f = store.get(token);
  if (!f) return undefined;
  if (Date.now() - f.createdAt > TTL_MS) {
    store.delete(token);
    unlink(f.absPath).catch(() => undefined);
    return undefined;
  }
  return f;
}

export function rootDir(): string {
  return root;
}

export async function cleanupExpired(): Promise<void> {
  const now = Date.now();
  for (const [token, f] of store) {
    if (now - f.createdAt > TTL_MS) {
      store.delete(token);
      await unlink(f.absPath).catch(() => undefined);
    }
  }
  // Prune old request workdirs on disk (best effort).
  try {
    const { readdir } = await import('node:fs/promises');
    const entries = await readdir(root).catch(() => [] as string[]);
    await Promise.all(
      entries
        .filter((e) => e.startsWith('req-'))
        .map((e) => path.join(root, e))
        .map(async (p) => {
          const { stat } = await import('node:fs/promises');
          const st = await stat(p).catch(() => null);
          if (st && now - st.mtimeMs > TTL_MS) await rm(p, { recursive: true, force: true });
        }),
    );
  } catch {
    /* best effort */
  }
}

setInterval(() => {
  cleanupExpired().catch(() => undefined);
}, TTL_MS).unref?.();
