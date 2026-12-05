import { callBridge } from '@/server/execution/executor';
import { str, unwrapTuple, type AdapterContext, type AdapterOutput, type ToolAdapter } from './_shared';

const sourceFile = 'scrape-facebookDownloader.js';

interface Format {
  quality?: string;
  extension?: string;
  size?: number;
  formattedSize?: string;
  video?: boolean;
  audio?: boolean;
  url?: string;
}

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const url = str(ctx, 'url');
  const result = await callBridge({
    sourceFile,
    exportName: 'facebook',
    callArgs: [url],
    cwd: ctx.workdir,
    timeout: 60_000,
  });

  const data = unwrapTuple<Record<string, unknown>>(result);
  const item = data[0] ?? {};
  const formats = ((item.formats ?? []) as Format[]).filter((f) => f && f.url);
  const downloads = (item.downloads ?? {}) as Record<string, Format | null>;

  return {
    data: {
      url: item.url ?? url,
      title: item.title ?? null,
      thumbnail: item.thumbnail ?? null,
      duration: item.duration ?? null,
      source: item.source ?? 'facebook',
      formats: formats.map((f) => ({
        quality: f.quality ?? null,
        extension: f.extension ?? null,
        size: f.size ?? null,
        formattedSize: f.formattedSize ?? null,
        video: Boolean(f.video),
        audio: Boolean(f.audio),
        url: f.url,
      })),
      downloads: {
        hd: downloads.hd?.url ?? null,
        sd: downloads.sd?.url ?? null,
        audio: downloads.audio?.url ?? null,
        mp3: downloads.mp3 ?? null,
      },
    },
    files: [],
    message: 'Media Facebook ditemukan.',
  };
}

export const facebookDownloaderAdapter: ToolAdapter = { sourceFile, run };
