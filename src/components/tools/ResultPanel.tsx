'use client';

import { useState } from 'react';
import type { ToolEnvelope, ResultFileMeta } from '@/features/tools/types';

function CopyButton({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="btn btn--ghost btn--sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        } catch {
          /* ignore */
        }
      }}
    >
      {copied ? 'Tersalin ✓' : (label ?? 'Salin')}
    </button>
  );
}

function downloadUrl(token: string): string {
  return `/api/files/${token}`;
}

function FileList({ files }: { files: ResultFileMeta[] }) {
  if (files.length === 0) return null;
  return (
    <div className="result__row">
      {files.map((f) => {
        const href = f.downloadToken ? downloadUrl(f.downloadToken) : '#';
        return (
          <a key={href} className="btn btn--sm" href={href}>
            ⬇ Unduh {f.name}
          </a>
        );
      })}
    </div>
  );
}

function Kvs({ rows }: { rows: Array<[string, unknown]> }) {
  return (
    <dl className="kv">
      {rows.map(([k, v]) => (
        <div key={k} style={{ display: 'contents' }}>
          <dt>{k}</dt>
          <dd>{v === null || v === undefined || v === '' ? 'Tidak tersedia' : String(v)}</dd>
        </div>
      ))}
    </dl>
  );
}

interface UrlEntry {
  url: string;
  label?: string;
}

function collectUrls(data: Record<string, unknown>): UrlEntry[] {
  const out: UrlEntry[] = [];
  const push = (url: unknown, label?: string) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) out.push({ url, label });
  };
  if (Array.isArray(data.outputs)) data.outputs.forEach((u) => push(u, 'Output'));
  const d = (data.downloads ?? {}) as Record<string, unknown>;
  for (const key of ['video', 'video_hd', 'video_watermark', 'audio', 'cover', 'hd', 'sd', 'mp3']) {
    push(d[key], key);
  }
  const dl = (data.download_url as string) ?? null;
  push(dl, 'Download');
  push(data.directUrl, 'Direct URL');
  push(data.result_url, 'Hasil');
  const gen = (data.generated_image ?? {}) as Record<string, unknown>;
  push(gen.url, 'Gambar');
  push(data.output_image_url, 'Output');
  const thumb = (data.thumbnail as string) ?? null;
  push(thumb, 'Thumbnail');
  const media = (data.media ?? {}) as Record<string, unknown>;
  if (Array.isArray(media.items)) {
    (media.items as Array<Record<string, unknown>>).forEach((m) => push(m.url, String(m.format ?? 'media')));
  }
  if (Array.isArray(data.formats)) {
    (data.formats as Array<Record<string, unknown>>).forEach((f) => push(f.url, String(f.quality ?? 'format')));
  }
  if (Array.isArray(data.tracks)) {
    (data.tracks as Array<Record<string, unknown>>).forEach((t, i) => push(t.url_audio_mp3, `Track ${i + 1}`));
  }
  if (Array.isArray(data.stickers)) {
    (data.stickers as Array<Record<string, unknown>>).forEach((s) => {
      const st = (s.sticker ?? {}) as Record<string, unknown>;
      push(st.url, 'Sticker');
    });
  }
  if (Array.isArray(data.images)) (data.images as string[]).forEach((u) => push(u, 'Image'));
  return out;
}

function MediaGrid({ urls }: { urls: UrlEntry[] }) {
  const media = urls.filter((u) => /\.(png|jpe?g|webp|gif|avif|bmp|svg)(\?|$)/i.test(u.url));
  return (
    <div className="media-grid">
      {media.map((u, i) => (
        <a key={i} href={u.url} target="_blank" rel="noopener noreferrer" className="media-item">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={u.url} alt={u.label ?? 'Hasil'} loading="lazy" />
          <span className="cap">{u.label ?? 'Media'}</span>
        </a>
      ))}
    </div>
  );
}

function LinkRow({ urls }: { urls: UrlEntry[] }) {
  const nonMedia = urls.filter((u) => !/\.(png|jpe?g|webp|gif|avif|bmp|svg)(\?|$)/i.test(u.url));
  if (nonMedia.length === 0) return null;
  return (
    <div className="result__row">
      {nonMedia.map((u, i) => (
        <a key={i} className="btn btn--sm" href={u.url} target="_blank" rel="noopener noreferrer">
          ↗ {u.label ?? 'Buka link'}
        </a>
      ))}
    </div>
  );
}

function DataView({ data }: { data: unknown }) {
  if (data === null || data === undefined) {
    return <div className="empty"><h2>Tidak ada data</h2><p>Provider tidak mengembalikan data.</p></div>;
  }
  if (typeof data !== 'object') {
    return <p style={{ color: 'var(--ink-dim)' }}>{String(data)}</p>;
  }

  const obj = data as Record<string, unknown>;

  // Web to Prompt: prompt + design content
  if (typeof obj.prompt === 'string') {
    const design = (obj.design ?? {}) as Record<string, unknown>;
    const content = typeof design.content === 'string' ? design.content : '';
    return (
      <div className="result" style={{ gap: '0.8rem' }}>
        <div className="result__row">
          <strong style={{ fontSize: '0.9rem' }}>Prompt</strong>
          <CopyButton text={obj.prompt} />
        </div>
        <pre className="code">{obj.prompt}</pre>
        {content ? (
          <>
            <div className="result__row">
              <strong style={{ fontSize: '0.9rem' }}>Design system</strong>
              <CopyButton text={content} label="Salin design" />
            </div>
            <pre className="code">{content.slice(0, 4000)}{content.length > 4000 ? '\n… (terpotong)' : ''}</pre>
          </>
        ) : null}
      </div>
    );
  }

  const urls = collectUrls(obj);

  return (
    <div className="result">
      <MediaGrid urls={urls} />
      <LinkRow urls={urls} />
      <FilelessKvs obj={obj} />
    </div>
  );
}

function FilelessKvs({ obj }: { obj: Record<string, unknown> }) {
  const rows: Array<[string, unknown]> = [];
  const skip = new Set([
    'outputs', 'downloads', 'formats', 'tracks', 'stickers', 'media', 'images', 'profile',
    'account', 'detection', 'status', 'engine', 'input', 'processing', 'source', 'stats',
    'generated_image', 'result_url', 'download_url', 'directUrl', 'output_image_url',
    'thumbnail', 'author', 'cover', 'music', 'pagination', 'scrape', 'derived', 'api_info',
    'file', 'quality', 'stages', 'modes', 'feature', 'supported_formats', 'file_limits',
    'process', 'faq', 'counts', 'dataAvailability', 'warnings', 'errors', 'settings',
    'output', 'comparison', 'structure', 'byType', 'hasilGenerate', 'artStyle', 'shape',
    'jumlahGambar', 'parameterGenerasi', 'engineInfo', 'proses', 'converter', 'backend',
    'site', 'conversion', 'model', 'classification', 'classification_scores', 'platform',
    'redirects', 'final_url', 'creator', 'description', 'taken_at', 'message', 'prompt',
    'design', 'target', 'job_id', 'task_id', 'group_id', 'elapsed_ms', 'total_models',
    'models', 'source_url', 'duration', 'id', 'type', 'region', 'created_at', 'provider',
  ]);

  for (const [k, v] of Object.entries(obj)) {
    if (skip.has(k)) continue;
    if (v === null || v === undefined) continue;
    if (typeof v === 'object') continue; // nested objects rendered via JSON below
    rows.push([k, v]);
  }

  return (
    <>
      {rows.length > 0 && <Kvs rows={rows} />}
      <JsonPreview obj={obj} skip={skip} />
    </>
  );
}

function JsonPreview({ obj, skip }: { obj: Record<string, unknown>; skip: Set<string> }) {
  const keys = Object.keys(obj).filter((k) => !skip.has(k));
  const nested = keys.some((k) => typeof obj[k] === 'object' && obj[k] !== null);
  if (!nested) return null;
  const subset = Object.fromEntries(keys.map((k) => [k, obj[k]]));
  const text = JSON.stringify(subset, null, 2);
  return (
    <>
      <div className="result__row">
        <span className="tag tag--red">Data provider</span>
        <CopyButton text={text} label="Salin JSON" />
      </div>
      <pre className="code">{text.slice(0, 6000)}{text.length > 6000 ? '\n… (terpotong)' : ''}</pre>
    </>
  );
}

export function ResultPanel({ envelope }: { envelope: ToolEnvelope | null }) {
  if (!envelope) return null;
  const { ok, message, warning, data, files } = envelope;

  return (
    <div className="card card--pad result" aria-live="polite">
      <div className={`notice ${ok ? 'notice--ok' : 'notice--error'}`}>
        <span aria-hidden="true">{ok ? '✓' : '✕'}</span>
        <span>{message}</span>
      </div>
      {warning && (
        <div className="notice notice--warn">
          <span aria-hidden="true">!</span>
          <span>{warning}</span>
        </div>
      )}
      {ok && (
        <>
          <FileList files={files} />
          <DataView data={data} />
        </>
      )}
    </div>
  );
}
