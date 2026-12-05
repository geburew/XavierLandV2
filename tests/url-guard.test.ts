import { describe, expect, test } from 'vitest';
import { validateHttpUrl, isPrivateIp, allowHostsFor } from '@/server/security/url-guard';
import { ToolError } from '@/server/execution/executor';

describe('SSRF / URL guard', () => {
  test('blocks localhost, private and metadata IP literals without network', async () => {
    const blocked = [
      'http://localhost/',
      'http://127.0.0.1/',
      'http://10.0.0.1/',
      'http://172.16.0.1/',
      'http://192.168.1.1/',
      'http://169.254.169.254/',
      'http://[::1]/',
      'http://[fe80::1]/',
      'http://0.0.0.0/',
      'http://100.64.0.1/',
    ];
    for (const url of blocked) {
      await expect(validateHttpUrl(url)).rejects.toBeInstanceOf(ToolError);
    }
  });

  test('blocks non-http(s) protocols and credentials', async () => {
    await expect(validateHttpUrl('ftp://example.com/')).rejects.toBeInstanceOf(ToolError);
    await expect(validateHttpUrl('file:///etc/passwd')).rejects.toBeInstanceOf(ToolError);
    await expect(validateHttpUrl('https://user:pass@example.com/')).rejects.toBeInstanceOf(ToolError);
    await expect(validateHttpUrl('')).rejects.toBeInstanceOf(ToolError);
  });

  test('allows public https hosts when DNS skip is requested', async () => {
    const out = await validateHttpUrl('https://example.com/path?q=1', { skipDns: true });
    expect(out).toBe('https://example.com/path?q=1');
  });

  test('isPrivateIp classifies private and public ranges', () => {
    expect(isPrivateIp('127.0.0.1')).toBe(true);
    expect(isPrivateIp('10.1.2.3')).toBe(true);
    expect(isPrivateIp('192.168.0.1')).toBe(true);
    expect(isPrivateIp('172.20.0.1')).toBe(true);
    expect(isPrivateIp('8.8.8.8')).toBe(false);
    expect(isPrivateIp('1.1.1.1')).toBe(false);
    expect(isPrivateIp('::1')).toBe(true);
    expect(isPrivateIp('fd00::1')).toBe(true);
    expect(isPrivateIp('2606:4700:4700::1111')).toBe(false);
  });

  test('allowHostsFor covers provider hosts per tool', () => {
    expect(allowHostsFor('instagram-downloader')).toContain('instagram.com');
    expect(allowHostsFor('facebook-downloader')).toContain('facebook.com');
    expect(allowHostsFor('youtube-converter')).toContain('youtube.com');
    expect(allowHostsFor('tiktok-downloader')).toContain('tiktok.com');
    // Target-URL tools allow any public host.
    expect(allowHostsFor('web-to-prompt')).toEqual([]);
    expect(allowHostsFor('website-cloner')).toEqual([]);
  });
});
