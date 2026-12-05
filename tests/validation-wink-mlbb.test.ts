import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test, vi } from 'vitest';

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

import { parseAndValidateInput } from '@/server/security/input-validate';
import { TOOL_BY_SLUG } from '@/features/tools/registry';

const workdir = await mkdtemp(path.join(tmpdir(), 'xl-val-'));
afterAll(() => rm(workdir, { recursive: true, force: true }));

function form(fields: Record<string, string>, withFile = false): FormData {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) fd.set(k, v);
  if (withFile) {
    const png = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c489' +
        '0000000d4944415478da63f8ffff3f0005fe02fea72d143a0000000049454e44ae426082',
      'hex',
    );
    fd.set('file', new Blob([png], { type: 'image/png' }), 'tiny.png');
  }
  return fd;
}

describe('input validation: optional files and mlbb id format', () => {
  test('wink metadata passes with no file and no mode', async () => {
    const tool = TOOL_BY_SLUG.get('wink-ai-enhancer')!;
    const { values } = await parseAndValidateInput(tool, form({ action: 'metadata' }), workdir);
    expect(values.action).toBe('metadata');
  });

  test('wink enhance without a file is rejected with MISSING_FILE', async () => {
    const tool = TOOL_BY_SLUG.get('wink-ai-enhancer')!;
    await expect(
      parseAndValidateInput(tool, form({ action: 'enhance' }), workdir),
    ).rejects.toMatchObject({ code: 'MISSING_FILE' });
  });

  test('wink enhance with a file passes validation', async () => {
    const tool = TOOL_BY_SLUG.get('wink-ai-enhancer')!;
    const { files } = await parseAndValidateInput(
      tool,
      form({ action: 'enhance', mode: 'Ultra HD' }, true),
      workdir,
    );
    expect(files.length).toBeGreaterThan(0);
  });

  test('mlbb rejects a non-numeric user id', async () => {
    const tool = TOOL_BY_SLUG.get('mlbb-account-lookup')!;
    await expect(
      parseAndValidateInput(tool, form({ id: 'abc', zone: '1234' }), workdir),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });
  });

  test('mlbb rejects a zone with too many digits', async () => {
    const tool = TOOL_BY_SLUG.get('mlbb-account-lookup')!;
    await expect(
      parseAndValidateInput(tool, form({ id: '12345678', zone: '1234567' }), workdir),
    ).rejects.toMatchObject({ code: 'INVALID_INPUT' });
  });
});