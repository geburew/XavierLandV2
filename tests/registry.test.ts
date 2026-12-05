import { describe, expect, test } from 'vitest';
import { TOOLS } from '@/features/tools/registry';
import { assertAllowedSource } from '@/server/execution/executor';

const EXPECTED_SOURCES = [
  'scrape-WebToPrompt.js',
  'scrape-bypass.js',
  'scrape-clonewebsite.js',
  'scrape-editImg.js',
  'scrape-facebookDownloader.js',
  'scrape-freeupscaler.js',
  'scrape-githubdl.js',
  'scrape-githubstalk.js',
  'scrape-igdl.js',
  'scrape-mediafiredl.js',
  'scrape-remini-video-hd.js',
  'scrape-remini.js',
  'scrape-removebg.js',
  'scrape-scan-ai-slop.js',
  'scrape-spotifydownloader.js',
  'scrape-stalkml.js',
  'scrape-tikip.js',
  'scrape-tikosaApp.js',
  'scrape-tiktokstiker.js',
  'scrape-toUrl.js',
  'scrape-txt2img.js',
  'scrape-txtimg.js',
  'scrape-unblurimg.js',
  'scrape-wink.js',
  'scrape-y2mate.js',
];

describe('tool registry', () => {
  test('exposes exactly 25 tools', () => {
    expect(TOOLS.length).toBe(25);
  });

  test('ids, slugs, adapter keys and source files are unique', () => {
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(25);
    expect(new Set(TOOLS.map((t) => t.slug)).size).toBe(25);
    expect(new Set(TOOLS.map((t) => t.adapterKey)).size).toBe(25);
    expect(new Set(TOOLS.map((t) => t.sourceFile)).size).toBe(25);
  });

  test('every tool maps to exactly one original scraper in the allowlist', () => {
    const seen = new Set<string>();
    for (const tool of TOOLS) {
      expect(EXPECTED_SOURCES).toContain(tool.sourceFile);
      expect(() => assertAllowedSource(tool.sourceFile)).not.toThrow();
      expect(seen.has(tool.sourceFile)).toBe(false);
      seen.add(tool.sourceFile);
    }
  });

  test('every tool has a complete form spec', () => {
    for (const tool of TOOLS) {
      expect(tool.name.length).toBeGreaterThan(0);
      expect(tool.description.length).toBeGreaterThan(0);
      expect(tool.fields.length).toBeGreaterThan(0);
      expect(tool.capability.length).toBeGreaterThan(0);
      expect(tool.limits.length).toBeGreaterThan(0);
      expect(tool.notes.length).toBeGreaterThan(0);
      expect(tool.usage.length).toBeGreaterThan(0);
      expect(tool.commonErrors.length).toBeGreaterThan(0);
      expect(tool.slug).toMatch(/^[a-z0-9-]+$/);
    }
  });

  test('file fields declare an accept attribute', () => {
    for (const tool of TOOLS) {
      for (const f of tool.fields) {
        if (f.type === 'file' || f.type === 'multifile') {
          expect(f.accept).toBeTruthy();
          expect(f.maxFiles).toBeGreaterThan(0);
        }
      }
    }
  });

  test('select fields have options', () => {
    for (const tool of TOOLS) {
      for (const f of tool.fields) {
        if (f.type === 'select') {
          expect(f.options && f.options.length).toBeGreaterThan(0);
        }
      }
    }
  });
});
