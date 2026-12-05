import { describe, expect, test } from 'vitest';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { ADAPTERS } from '@/features/tools/adapters';
import { TOOLS } from '@/features/tools/registry';

const ADAPTERS_DIR = path.resolve('src/features/tools/adapters');

describe('adapter wiring', () => {
  test('there are exactly 25 adapters', () => {
    expect(Object.keys(ADAPTERS).length).toBe(25);
  });

  test('each adapter sourceFile matches the registry mapping (one scraper per feature)', () => {
    for (const tool of TOOLS) {
      const adapter = ADAPTERS[tool.adapterKey];
      expect(adapter).toBeDefined();
      expect(adapter.sourceFile).toBe(tool.sourceFile);
    }
  });

  test('ai-upscaler passes a filesystem path string (not an object) to the source', async () => {
    // The source's load() accepts a path string / Buffer / {buffer,base64},
    // but NOT { path }. Passing an object stringifies to "[object Object]".
    const code = await readFile(
      path.join(ADAPTERS_DIR, 'aiUpscaler.ts'),
      'utf8',
    );
    expect(code).toMatch(/callArgs:\s*\[\s*file\.absPath/);
    expect(code).not.toMatch(/path:\s*file\.absPath/);
  });

  test('background-remover fails fast with MISSING_DEPENDENCY when no ONNX runtime', async () => {
    const code = await readFile(
      path.join(ADAPTERS_DIR, 'backgroundRemover.ts'),
      'utf8',
    );
    expect(code).toMatch(/MISSING_DEPENDENCY/);
    expect(code).toMatch(/onnxRuntime/);
  });

  test('no adapter references more than one original scraper file', async () => {
    const files = (await readdir(ADAPTERS_DIR)).filter(
      (f) => f.endsWith('.ts') && f !== 'index.ts' && f !== '_shared.ts',
    );
    expect(files.length).toBe(25);
    for (const f of files) {
      const code = await readFile(path.join(ADAPTERS_DIR, f), 'utf8');
      const refs = code.match(/scrape-[A-Za-z0-9_.-]+\.js/g) ?? [];
      const unique = [...new Set(refs)];
      expect(unique.length).toBe(1);
      // The single reference must be the adapter's own declared sourceFile.
      const declared = code.match(/sourceFile\s*=\s*['"]([^'"]+)['"]/);
      expect(declared).toBeTruthy();
      expect(unique[0]).toBe(declared![1]);
    }
  });
});
