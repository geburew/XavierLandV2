import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { ToolError } from '../execution/executor';

const IMAGE_SIGNATURES: Array<{ ext: string; mime: string; test: (b: Buffer) => boolean }> = [
  { ext: 'png', mime: 'image/png', test: (b) => b.length > 8 && b.readUInt32BE(0) === 0x89504e47 },
  { ext: 'jpg', mime: 'image/jpeg', test: (b) => b.length > 3 && (b[0] ?? 0) === 0xff && (b[1] ?? 0) === 0xd8 },
  { ext: 'webp', mime: 'image/webp', test: (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP' },
  { ext: 'gif', mime: 'image/gif', test: (b) => b.length > 6 && b.toString('ascii', 0, 3) === 'GIF' },
  { ext: 'bmp', mime: 'image/bmp', test: (b) => b.length > 2 && b.toString('ascii', 0, 2) === 'BM' },
];

const VIDEO_SIGNATURES: Array<{ ext: string; mime: string; test: (b: Buffer) => boolean }> = [
  { ext: 'mp4', mime: 'video/mp4', test: (b) => b.length > 12 && b.toString('ascii', 4, 8) === 'ftyp' },
  { ext: 'webm', mime: 'video/webm', test: (b) => b.length > 4 && b.toString('ascii', 0, 4) === '\x1aE\xdf\xa3' },
  { ext: 'mov', mime: 'video/quicktime', test: (b) => b.length > 12 && b.toString('ascii', 4, 8) === 'ftyp' },
  { ext: 'mkv', mime: 'video/x-matroska', test: (b) => b.length > 4 && b.toString('ascii', 0, 4) === '\x1aE\xdf\xa3' },
  { ext: 'avi', mime: 'video/x-msvideo', test: (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'AVI ' },
];

const AUDIO_SIGNATURES: Array<{ ext: string; mime: string; test: (b: Buffer) => boolean }> = [
  { ext: 'mp3', mime: 'audio/mpeg', test: (b) => b.length > 3 && (b.toString('ascii', 0, 3) === 'ID3' || ((b[0] ?? 0) === 0xff && ((b[1] ?? 0) & 0xe0) === 0xe0)) },
  { ext: 'wav', mime: 'audio/wav', test: (b) => b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WAVE' },
  { ext: 'ogg', mime: 'audio/ogg', test: (b) => b.length > 4 && b.toString('ascii', 0, 4) === 'OggS' },
  { ext: 'flac', mime: 'audio/flac', test: (b) => b.length > 4 && b.toString('ascii', 0, 4) === 'fLaC' },
  { ext: 'm4a', mime: 'audio/mp4', test: (b) => b.length > 12 && b.toString('ascii', 4, 8) === 'ftyp' },
];

const BLOCKED_EXTENSIONS = ['.exe', '.scr', '.cpl', '.jar'];

export type UploadKind = 'image' | 'video' | 'audio' | 'any';

export interface UploadedFile {
  absPath: string;
  name: string;
  mime: string;
  ext: string;
  size: number;
  kind: UploadKind;
}

function signatureFor(buf: Buffer, kind: UploadKind): { ext: string; mime: string } | null {
  const pools =
    kind === 'image' ? IMAGE_SIGNATURES : kind === 'video' ? VIDEO_SIGNATURES : kind === 'audio' ? AUDIO_SIGNATURES : [...IMAGE_SIGNATURES, ...VIDEO_SIGNATURES, ...AUDIO_SIGNATURES];
  for (const s of pools) {
    if (s.test(buf)) return { ext: s.ext, mime: s.mime };
  }
  return null;
}

export async function saveUpload(
  file: File,
  workdir: string,
  opts: { kind: UploadKind; maxBytes: number; name?: string },
): Promise<UploadedFile> {
  const buf = Buffer.from(await file.arrayBuffer());
  if (buf.length === 0) throw new ToolError('File kosong.', 'EMPTY_FILE');
  if (buf.length > opts.maxBytes) {
    throw new ToolError(`File terlalu besar (maksimum ${Math.round(opts.maxBytes / 1024 / 1024)} MB).`, 'FILE_TOO_LARGE');
  }

  const lowerName = String(opts.name ?? file.name ?? 'upload').toLowerCase();
  const originalExt = path.extname(lowerName).toLowerCase();
  if (BLOCKED_EXTENSIONS.includes(originalExt)) {
    throw new ToolError(`Ekstensi file "${originalExt}" tidak diizinkan.`, 'BLOCKED_EXTENSION');
  }
  if (/\.docx?$/.test(originalExt)) {
    throw new ToolError('Ekstensi file .doc* tidak diizinkan.', 'BLOCKED_EXTENSION');
  }

  const sig = signatureFor(buf, opts.kind);
  if (!sig && opts.kind !== 'any') {
    throw new ToolError('Format file tidak didukung atau tidak cocok dengan kontennya.', 'UNSUPPORTED_FORMAT');
  }

  const ext = sig ? sig.ext : (originalExt || '.bin');
  const mime = sig ? sig.mime : (file.type || 'application/octet-stream');
  const safeName = sanitizeBaseName(file.name || `upload${ext}`);
  const absPath = path.join(workdir, `${crypto.randomBytes(6).toString('hex')}-${safeName}`);
  await writeFile(absPath, buf);
  return { absPath, name: safeName, mime, ext, size: buf.length, kind: opts.kind };
}

export function sanitizeBaseName(name: string): string {
  const base = path.basename(String(name).replace(/[\0\\]/g, '/')).replace(/[^\w.\- ]+/g, '_');
  return (base || 'file').slice(0, 120);
}

export function inferKind(ext: string): UploadKind {
  const e = ext.toLowerCase();
  if (['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.avif', '.tiff', '.heic', '.heif'].includes(e)) return 'image';
  if (['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v', '.flv', '.wmv', '.ts', '.mpeg', '.mpg'].includes(e)) return 'video';
  if (['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac', '.opus', '.weba'].includes(e)) return 'audio';
  return 'any';
}
