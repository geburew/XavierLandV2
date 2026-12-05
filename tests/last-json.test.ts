import { describe, expect, test } from 'vitest';
import { lastJson } from '@/features/tools/adapters/_shared';

describe('lastJson parsing', () => {
  test('parses a bare JSON object', () => {
    expect(lastJson('{"a":1}')).toEqual({ a: 1 });
  });

  test('parses the last line when logs precede JSON', () => {
    expect(lastJson('loading...\n{"a":2}')).toEqual({ a: 2 });
  });

  test('handles the DETAIL_JSON: prefix from scrape-igdl.js', () => {
    const out = 'DETAIL_JSON:\n{"status":"success","data":[{"id":"1"}]}';
    expect(lastJson(out)).toEqual({ status: 'success', data: [{ id: '1' }] });
  });

  test('parses pretty-printed multi-line JSON', () => {
    expect(lastJson('log\n{\n  "a": 1,\n  "b": [2, 3]\n}\n')).toEqual({ a: 1, b: [2, 3] });
  });

  test('throws a clear error when no JSON is present', () => {
    expect(() => lastJson('plain text only')).toThrow(/JSON/);
  });
});