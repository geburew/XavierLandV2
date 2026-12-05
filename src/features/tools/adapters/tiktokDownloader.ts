import { callBridge } from '@/server/execution/executor';
import { str, unwrapTuple, type AdapterContext, type AdapterOutput, type ToolAdapter } from './_shared';

const sourceFile = 'scrape-tikosaApp.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const url = str(ctx, 'url');
  const result = await callBridge({
    sourceFile,
    exportName: 'scrapeTikosa',
    callArgs: [url],
    cwd: ctx.workdir,
    timeout: 60_000,
  });

  const data = unwrapTuple<Record<string, unknown>>(result);
  const media = data[0] ?? {};
  const downloads = (media.downloads ?? {}) as Record<string, unknown>;
  const stats = (media.stats ?? {}) as Record<string, unknown>;

  return {
    data: {
      id: media.id ?? null,
      type: media.type ?? null,
      title: media.title ?? null,
      region: media.region ?? null,
      duration: media.duration ?? null,
      created_at: media.created_at ?? null,
      source_url: media.source_url ?? null,
      author: media.author ?? null,
      stats: stats,
      music: media.music ?? null,
      cover: media.cover ?? null,
      downloads: {
        video: (downloads.video as string) ?? null,
        video_hd: (downloads.video_hd as string) ?? null,
        video_watermark: (downloads.video_watermark as string) ?? null,
        audio: (downloads.audio as string) ?? null,
        cover: (downloads.cover as string) ?? null,
        images: Array.isArray(downloads.images) ? (downloads.images as string[]) : [],
      },
      provider: media.provider ?? 'TikWM',
    },
    files: [],
    message: 'Media TikTok ditemukan.',
  };
}

export const tiktokDownloaderAdapter: ToolAdapter = { sourceFile, run };
