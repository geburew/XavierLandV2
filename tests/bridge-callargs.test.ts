import { describe, expect, test } from 'vitest';
import { callBridge } from '@/server/execution/executor';

// Regression: the bridge used to treat --call-args as a file path, so every
// adapter passing inline callArgs got a broken (or missing) argument. These
// exercises call the real scraper through the real bridge.
describe('bridge callArgs pass-through', () => {
  test('normalizeMode receives the string argument (not the array)', async () => {
    const mode = await callBridge({
      sourceFile: 'scrape-wink.js',
      exportName: 'normalizeMode',
      callArgs: ['Ultra HD'],
      timeout: 30_000,
    }) as { id?: string; functionId?: number } | null;
    expect(mode).not.toBeNull();
    expect(mode?.id).toBe('Ultra HD');
    expect(mode?.functionId).toBe(63091);
  });

  test('scrapeMetadata receives a single object argument', async () => {
    const meta = (await callBridge({
      sourceFile: 'scrape-wink.js',
      exportName: 'scrapeMetadata',
      callArgs: [{}],
      timeout: 60_000,
    })) as { ok?: boolean; modes?: Record<string, unknown> };
    expect(meta.ok).toBe(true);
    expect(Object.keys(meta.modes ?? {}).sort()).toEqual(['AI UHD', 'HD', 'Ultra HD']);
  }, 120_000);
});