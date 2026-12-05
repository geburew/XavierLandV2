import { describe, expect, test } from 'vitest';
import path from 'node:path';
import os from 'node:os';
import { registerFile, getFile, sanitize, rootDir } from '@/server/storage/temp-store';

describe('temp store', () => {
  test('registers and returns a file via opaque token', async () => {
    const p = path.join(os.tmpdir(), 'xl-test-file.bin');
    const meta = await registerFile(p, { name: 'result.zip', kind: 'zip', size: 10, mime: 'application/zip' });
    expect(meta.downloadToken).toBeTruthy();
    const found = getFile(meta.downloadToken!);
    expect(found).toBeDefined();
    expect(found!.meta.name).toBe('result.zip');
    expect(found!.absPath).toBe(p);
  });

  test('returns undefined for unknown token', () => {
    expect(getFile('deadbeef')).toBeUndefined();
  });

  test('sanitize strips unsafe characters and truncates', () => {
    expect(sanitize('../../etc/passwd')).toBe('etcpasswd');
    expect(sanitize('a'.repeat(100))).toHaveLength(40);
    expect(sanitize('')).toBe('x');
    expect(sanitize('ok-1_2')).toBe('ok-1_2');
  });

  test('rootDir is absolute and not empty', () => {
    expect(rootDir().length).toBeGreaterThan(0);
    expect(path.isAbsolute(rootDir())).toBe(true);
  });
});
