import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

function which(bin: string): boolean {
  try {
    const r = spawnSync(
      process.platform === 'win32' ? 'where' : 'which',
      [bin],
      { stdio: 'ignore', windowsHide: true },
    );
    return r.status === 0;
  } catch {
    return false;
  }
}

function requireResolve(pkg: string): boolean {
  try {
    const p = path.join(process.cwd(), 'node_modules', pkg);
    return existsSync(p) && existsSync(path.join(p, 'package.json'));
  } catch {
    return false;
  }
}

let cache: RuntimeFacts | null = null;

export interface RuntimeFacts {
  ffmpeg: boolean;
  ffprobe: boolean;
  playwrightCore: boolean;
  onnxRuntime: boolean;
  sharp: boolean;
  jimp: boolean;
  winkCookie: boolean;
}

export function runtimeFacts(): RuntimeFacts {
  if (cache) return cache;
  cache = {
    ffmpeg: Boolean(process.env.FFMPEG_PATH) || which('ffmpeg'),
    ffprobe: Boolean(process.env.FFPROBE_PATH) || which('ffprobe'),
    playwrightCore: requireResolve('playwright-core'),
    onnxRuntime: requireResolve('onnxruntime-node') || requireResolve('onnxruntime-web'),
    sharp: requireResolve('sharp'),
    jimp: requireResolve('jimp'),
    winkCookie: Boolean(process.env.WINK_COOKIE),
  };
  return cache;
}
