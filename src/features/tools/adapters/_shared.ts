import { stat, readdir } from 'node:fs/promises';
import path from 'node:path';
import { ToolError } from '@/server/execution/executor';
import { registerFile } from '@/server/storage/temp-store';
import type { ResultFileMeta } from '../types';
import type { UploadedFile } from '@/server/storage/upload';

export interface AdapterContext {
  requestId: string;
  workdir: string;
  values: Record<string, string | number | boolean>;
  files: UploadedFile[];
  registerFile(absPath: string, meta: Omit<ResultFileMeta, 'downloadToken'>): Promise<ResultFileMeta>;
  env: NodeJS.ProcessEnv;
}

export interface AdapterOutput {
  data: unknown;
  files: ResultFileMeta[];
  message: string;
  warning?: string;
}

export interface ToolAdapter {
  sourceFile: string;
  run(ctx: AdapterContext): Promise<AdapterOutput>;
  meta?(ctx: { workdir: string }): Promise<unknown>;
}

const MIME: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.bmp': 'image/bmp', '.avif': 'image/avif', '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.mkv': 'video/x-matroska',
  '.avi': 'video/x-msvideo',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.flac': 'audio/flac',
  '.m4a': 'audio/mp4',
  '.zip': 'application/zip', '.json': 'application/json', '.txt': 'text/plain',
};

export function mimeFor(p: string): string {
  return MIME[path.extname(p).toLowerCase()] ?? 'application/octet-stream';
}

export function kindFor(p: string): ResultFileMeta['kind'] {
  const mime = mimeFor(p);
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime === 'application/zip') return 'zip';
  if (mime === 'application/json') return 'json';
  if (mime === 'text/plain') return 'text';
  return 'other';
}

export function str(ctx: AdapterContext, name: string): string {
  const v = ctx.values[name];
  return v === undefined || v === null ? '' : String(v);
}

export function num(ctx: AdapterContext, name: string, fallback: number): number {
  const v = Number(ctx.values[name]);
  return Number.isFinite(v) ? v : fallback;
}

export function bool(ctx: AdapterContext, name: string, fallback = false): boolean {
  const v = ctx.values[name];
  if (v === undefined) return fallback;
  return v === true || v === 'true' || v === '1' || v === 'on';
}

export function firstFile(ctx: AdapterContext): UploadedFile {
  const f = ctx.files[0];
  if (!f) throw new ToolError('File input tidak ditemukan.', 'MISSING_FILE');
  return f;
}

/** Register a produced file if it exists on disk. */
export async function registerExisting(
  ctx: AdapterContext,
  absPath: string,
  name?: string,
): Promise<ResultFileMeta | null> {
  if (!absPath) return null;
  const resolved = path.isAbsolute(absPath) ? absPath : path.resolve(ctx.workdir, absPath);
  let st;
  try {
    st = await stat(resolved);
  } catch {
    return null;
  }
  if (!st.isFile() || st.size === 0) return null;
  const fileName = name ?? path.basename(resolved);
  return registerFile(resolved, {
    name: fileName,
    kind: kindFor(resolved),
    size: st.size,
    mime: mimeFor(resolved),
  });
}

/** Register every file under a directory (recursive), capped. */
export async function registerDir(
  ctx: AdapterContext,
  dir: string,
  opts: { limit?: number; skipNames?: string[] } = {},
): Promise<ResultFileMeta[]> {
  const limit = opts.limit ?? 25;
  const skip = new Set(opts.skipNames ?? []);
  const out: ResultFileMeta[] = [];
  async function walk(current: string): Promise<void> {
    if (out.length >= limit) return;
    let entries;
    try {
      entries = await readdir(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (out.length >= limit) return;
      const p = path.join(current, e.name);
      if (skip.has(e.name)) continue;
      if (e.isDirectory()) {
        await walk(p);
      } else if (e.isFile()) {
        const meta = await registerExisting(ctx, p);
        if (meta) out.push(meta);
      }
    }
  }
  await walk(dir);
  return out;
}

/** Unwrap the `[status, { data: [...] }]` envelope used by many sources. */
export function unwrapTuple<T = unknown>(result: unknown): T[] {
  if (!Array.isArray(result) || result.length < 2) {
    throw new ToolError('Response provider tidak dikenali.', 'UNKNOWN_RESPONSE');
  }
  const status = result[0] as Record<string, unknown>;
  const body = result[1] as Record<string, unknown>;
  const code = Number(status?.status ?? 0);
  const data = (body?.data ?? []) as T[];
  if (code < 200 || code >= 300) {
    throw new ToolError(
      String(status?.error ?? `Provider mengembalikan status ${code || 'tidak dikenal'}.`),
      code === 429 ? 'RATE_LIMITED' : 'PROVIDER_ERROR',
    );
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new ToolError('Provider tidak mengembalikan data.', 'EMPTY_RESULT');
  }
  return data;
}

export function lastJson(stdout: string): unknown {
  const text = String(stdout ?? '').trim();
  if (!text) throw new ToolError('Scraper tidak mengembalikan output.', 'BAD_RESPONSE');
  // Try the last line that begins with an object/array.
  const lines = text.split('\n').filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i]!.trim();
    if (!line.startsWith('{') && !line.startsWith('[')) continue;
    try {
      return JSON.parse(line);
    } catch {
      /* try next */
    }
  }
  // Try the whole output (pretty JSON printed across lines).
  try {
    return JSON.parse(text);
  } catch {
    /* fall through */
  }
  // Handles prefixes such as "DETAIL_JSON:\n{...}" or log lines before JSON.
  const idx = text.search(/[[{]/);
  if (idx !== -1) {
    try {
      return JSON.parse(text.slice(idx));
    } catch {
      /* fall through */
    }
  }
  throw new ToolError('Scraper tidak mengembalikan JSON yang dapat dibaca.', 'BAD_RESPONSE');
}

export function errorFromCli(stderr: string, stdout: string, fallback: string): ToolError {
  const clean = (s: string) =>
    s
      .split('\n')
      .filter((l) => l.trim() && !/^\[scrape\]/.test(l.trim()))
      .slice(-4)
      .join(' ')
      .slice(0, 300);
  const msg = clean(stderr) || clean(stdout) || fallback;
  return new ToolError(msg, 'PROVIDER_ERROR');
}

export function requireRuntime(ok: boolean, message: string): void {
  if (!ok) throw new ToolError(message, 'MISSING_DEPENDENCY');
}
