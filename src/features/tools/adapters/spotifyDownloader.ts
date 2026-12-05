import { callBridge, ToolError } from '@/server/execution/executor';
import { str, type AdapterContext, type AdapterOutput, type ToolAdapter } from './_shared';

const sourceFile = 'scrape-spotifydownloader.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const query = str(ctx, 'query').trim();
  if (!query) throw new ToolError('Masukkan URL atau pencarian Spotify.', 'INVALID_INPUT');

  const result = (await callBridge({
    sourceFile,
    exportName: 'spotifyDownloader',
    callArgs: [query, { limit: 10, verify: true, timeout: 45_000 }],
    cwd: ctx.workdir,
    timeout: 240_000,
  })) as Record<string, unknown>;

  if (result?.status !== true) {
    throw new ToolError(String(result?.message ?? 'Spotify tidak mengembalikan audio.'), 'PROVIDER_ERROR');
  }

  const tracks = Array.isArray(result.tracks)
    ? result.tracks
    : result.url_audio_mp3
      ? [
          {
            name_music: result.name_music ?? null,
            author: result.author ?? null,
            time: result.time ?? null,
            url_audio_mp3: result.url_audio_mp3 ?? null,
          },
        ]
      : [];

  return {
    data: {
      source: result.source ?? null,
      total: result.total ?? null,
      name_music: result.name_music ?? null,
      author: result.author ?? null,
      time: result.time ?? null,
      url_audio_mp3: result.url_audio_mp3 ?? null,
      tracks,
    },
    files: [],
    message: 'Tautan audio Spotify ditemukan. Link bersifat sementara (±1 jam).',
    warning: 'Gunakan hanya musik yang Anda miliki atau diizinkan pemegang hak.',
  };
}

export const spotifyDownloaderAdapter: ToolAdapter = { sourceFile, run };
