import path from 'node:path';
import { callBridge, ToolError } from '@/server/execution/executor';
import {
  num,
  registerExisting,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-tiktokstiker.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const url = str(ctx, 'url');
  const outputDir = path.join(ctx.workdir, 'output');
  const maxPages = num(ctx, 'maxPages', 3);
  const maxStickers = num(ctx, 'maxStickers', 10);

  const result = (await callBridge({
    sourceFile,
    exportName: 'scrapeTikTokStickers',
    callArgs: [url, { outputDir, maxPages, maxStickers, scanReplies: false, requestDelay: 120 }],
    cwd: ctx.workdir,
    timeout: 240_000,
  })) as Record<string, unknown>;

  const scrape = (result?.scrape ?? {}) as Record<string, unknown>;
  if (scrape.status === 'failed') {
    throw new ToolError(String(scrape.error ?? 'Gagal mengambil sticker.'), 'PROVIDER_ERROR');
  }

  const stickers = Array.isArray(result?.stickers) ? (result.stickers as Array<Record<string, unknown>>) : [];
  const files = [];
  for (const s of stickers) {
    const dl = (s.download ?? {}) as Record<string, unknown>;
    if (typeof dl.file_path === 'string') {
      const meta = await registerExisting(ctx, path.resolve(ctx.workdir, dl.file_path));
      if (meta) files.push(meta);
    }
    if (files.length >= 20) break;
  }

  return {
    data: {
      video: result?.video ?? null,
      statistics: result?.statistics ?? null,
      pagination: result?.pagination ?? null,
      scrape: { status: scrape.status ?? null, duration_ms: scrape.duration_ms ?? null },
      stickers: stickers.map((s) => {
        const st = (s.sticker ?? {}) as Record<string, unknown>;
        const dl = (s.download ?? {}) as Record<string, unknown>;
        return {
          comment_id: s.comment_id ?? null,
          sticker: {
            sticker_id: st.sticker_id ?? null,
            url: st.sticker_url ?? null,
            format: st.format ?? null,
            is_animated: Boolean(st.is_animated),
            width: st.width ?? null,
            height: st.height ?? null,
          },
          user: (s.user as Record<string, unknown> | undefined)?.nickname ?? null,
          download: { status: dl.status ?? null },
        };
      }),
    },
    files,
    message: 'Pencarian sticker selesai.',
    warning:
      stickers.length === 0 ? 'Tidak ada sticker ditemukan pada komentar yang dapat diakses.' : undefined,
  };
}

export const tiktokStickerExtractorAdapter: ToolAdapter = { sourceFile, run };
