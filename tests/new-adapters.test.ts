import os from 'node:os';
import { describe, expect, test, vi } from 'vitest';

vi.mock('@/server/execution/dependency-check', () => ({
  runtimeFacts: () => ({
    ffmpeg: false,
    ffprobe: false,
    playwrightCore: false,
    onnxRuntime: false,
    sharp: true,
    jimp: true,
    winkCookie: false,
  }),
}));

import { perchanceImageGeneratorAdapter } from '@/features/tools/adapters/perchanceImageGenerator';
import { winkAiEnhancerAdapter } from '@/features/tools/adapters/winkAiEnhancer';
import type { AdapterContext } from '@/features/tools/adapters/_shared';

function makeCtx(
  fields: Record<string, unknown>,
  files: AdapterContext['files'] = [],
): AdapterContext {
  return {
    requestId: 'test',
    workdir: process.env.XL_TMP ?? os.tmpdir(),
    values: fields as AdapterContext['values'],
    files,
    registerFile: async () => {
      throw new Error('not used in this test');
    },
    env: {},
  };
}

describe('new adapters fail fast without provider prerequisites', () => {
  test('perchance requires Chromium before any network call', async () => {
    await expect(
      perchanceImageGeneratorAdapter.run(
        makeCtx({ prompt: 'a cat', style: 'Painted Anime', shape: 'Square', count: '2' }),
      ),
    ).rejects.toMatchObject({ code: 'MISSING_DEPENDENCY' });
  });

  test('wink enhance without server cookie is refused before network', async () => {
    await expect(
      winkAiEnhancerAdapter.run(
        makeCtx({ action: 'enhance', mode: 'Ultra HD' }, [{ absPath: '/tmp/x.png' }]),
      ),
    ).rejects.toMatchObject({ code: 'AUTH_REQUIRED' });
  });
});