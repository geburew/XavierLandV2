import { lookup } from 'node:dns/promises';
import net from 'node:net';
import { ToolError } from '../execution/executor';

const BLOCKED_HOST_RES = [
  /(^|\.)localhost$/i,
  /(^|\.)local$/i,
  /(^|\.)internal$/i,
  /(^|\.)invalid$/i,
  /(^|\.)home$/i,
  /(^|\.)lan$/i,
];

function ipv4ToLong(ip: string): number {
  const parts = ip.split('.').map(Number);
  return ((parts[0] ?? 0) << 24) | ((parts[1] ?? 0) << 16) | ((parts[2] ?? 0) << 8) | (parts[3] ?? 0);
}

function isPrivateIPv4(ip: string): boolean {
  const n = ipv4ToLong(ip);
  const a = n >>> 24;
  const b = (n >>> 16) & 0xff;
  // 0.0.0.0/8, 10.0.0.0/8, 127.0.0.0/8, 169.254.0.0/16, 172.16.0.0/12,
  // 192.168.0.0/16, 100.64.0.0/10, 198.18.0.0/15, 224.0.0.0/4+, 255.255.255.255
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 198 && (b === 18 || b === 19)) ||
    a >= 224
  );
}

function isPrivateIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1') return true;
  if (lower.startsWith('::ffff:')) return isPrivateIPv4(lower.slice(7));
  if (lower.startsWith('fe80')) return true; // link-local
  if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // fc00::/7
  if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) return true;
  return false;
}

export function isPrivateIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return isPrivateIPv4(ip);
  if (family === 6) return isPrivateIPv6(ip);
  return true;
}

export interface UrlGuardOptions {
  /** Hosts allowed. Empty/undefined = any public http(s) host. */
  allowHosts?: string[];
  /** Disable DNS resolution (some providers accept any host). */
  skipDns?: boolean;
  maxLength?: number;
}

function hostMatches(host: string, allow: string): boolean {
  const h = host.toLowerCase();
  const a = allow.toLowerCase().replace(/^www\./, '');
  const hh = h.replace(/^www\./, '');
  return hh === a || hh.endsWith('.' + a);
}

export async function validateHttpUrl(raw: string, opts: UrlGuardOptions = {}): Promise<string> {
  const input = String(raw ?? '').trim();
  const maxLength = opts.maxLength ?? 2048;
  if (!input) throw new ToolError('URL kosong. Masukkan URL yang valid.', 'INVALID_URL');
  if (input.length > maxLength) throw new ToolError('URL terlalu panjang.', 'INVALID_URL');

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new ToolError('Format URL tidak valid.', 'INVALID_URL');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new ToolError('Hanya URL http/https yang didukung.', 'UNSUPPORTED_PROTOCOL');
  }
  if (url.username || url.password) {
    throw new ToolError('URL dengan credential tidak diizinkan.', 'INVALID_URL');
  }
  if (BLOCKED_HOST_RES.some((re) => re.test(url.hostname))) {
    throw new ToolError('Host tidak diizinkan.', 'BLOCKED_HOST');
  }

  const host = url.hostname;
  const allowHosts = opts.allowHosts ?? [];
  if (allowHosts.length > 0 && !allowHosts.some((a) => hostMatches(host, a))) {
    throw new ToolError(`Host "${host}" tidak diizinkan untuk fitur ini.`, 'BLOCKED_HOST');
  }

  if (!opts.skipDns) {
    let addrs: string[] = [];
    try {
      const res = await lookup(host, { all: true });
      addrs = res.map((r) => r.address);
    } catch {
      throw new ToolError(`Host "${host}" tidak dapat diresolve.`, 'DNS_FAILED');
    }
    if (addrs.length === 0) throw new ToolError(`Host "${host}" tidak memiliki alamat.`, 'DNS_FAILED');
    if (addrs.some((a) => isPrivateIp(a))) {
      throw new ToolError('Alamat target mengarah ke jaringan internal/private.', 'PRIVATE_HOST');
    }
  }

  return url.href;
}

/** Allowlist of hosts that a specific tool may contact. */
export function allowHostsFor(slug: string): string[] {
  switch (slug) {
    case 'instagram-downloader':
      return ['instagram.com', 'instagr.am', 'api-wh.fastdl.app', 'fastdl.app'];
    case 'facebook-downloader':
      return ['facebook.com', 'fb.watch', 'getfvido.com'];
    case 'github-downloader':
    case 'github-profile':
      return ['github.com', 'api.github.com', 'codeload.github.com'];
    case 'spotify-downloader':
      return ['spotify.com', 'open.spotify.com', 'spotify.link', 'spotidown.app', 'rapid.spotidown.app'];
    case 'youtube-converter':
      return ['youtube.com', 'youtu.be', 'y2mate.gs'];
    case 'mediafire-downloader':
      return ['mediafire.com'];
    case 'tiktok-downloader':
    case 'tiktok-profile':
    case 'tiktok-sticker-extractor':
      return ['tiktok.com', 'tikwm.com', 'tikip.us'];
    case 'web-to-prompt':
    case 'website-cloner':
      // The target URL is arbitrary (public); SSRF still applies.
      return [];
    case 'link-bypass':
      return [
        'linkvertise.com', 'linkvertise.net', 'linkvertise.download', 'link-to.net', 'link-center.net',
        'link-hub.net', 'link-target.net', 'link-spot.net', 'up-to-down.net', 'direct-link.net',
        'filemedia.net', 'file-link.net', 'work.ink', 'workink.net', 'lootlabs.gg', 'loot-link.com',
        'lootdest.org', 'lockr.so', 'lockr.net', 'free-content.pro', 'free-content.net',
        'admaven.com', 'admaven.co', 'rip.linkvertise.lol', 'api.linkvertise.lol',
      ];
    default:
      return [];
  }
}
