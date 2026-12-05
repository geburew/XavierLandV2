#!/usr/bin/env node
// Bridge that runs exactly ONE original scraper file and returns a JSON result.
// It is spawned by the server (src/server/execution) as a child process, so the
// scraper's process.argv/exitCode/cwd are isolated from the Next.js process.
//
// Usage:
//   node bridge/invoke.mjs --script <file> [--export <name>] [--input <json>]
//        [--argv <json-array>] [--global <json>] [--call-args <json>]
//
// The script filename is validated against a static allowlist (one feature =
// one source file). It never accepts a path or filename from the user.

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const ALLOWED = new Set([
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
]);

function arg(name, fallback) {
  const i = process.argv.indexOf('--' + name);
  if (i === -1) return fallback;
  const v = process.argv[i + 1];
  return v === undefined ? fallback : v;
}

function readJson(p, fallback) {
  if (!p) return fallback;
  return JSON.parse(readFileSync(p, 'utf8'));
}

function readInlineJson(value, fallback) {
  if (!value) return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function fatal(msg) {
  process.stdout.write(JSON.stringify({ ok: false, __bridgeError: String(msg) }) + '\n');
  process.exitCode = 1;
}

async function main() {
  const script = arg('script', '');
  if (!ALLOWED.has(script)) {
    return fatal('Bridge: script not in allowlist: ' + script);
  }

  const scriptDir = arg('dir', path.resolve(process.cwd(), 'scrapers'));
  const scriptPath = path.resolve(scriptDir, script);
  if (!path.basename(scriptPath) || !path.basename(scriptPath).startsWith('scrape-')) {
    return fatal('Bridge: invalid script path');
  }

  const exportName = arg('export', null);
  const argv = readInlineJson(arg('argv', ''), null);
  const globals = readInlineJson(arg('global', ''), null);
  const callArgs = readInlineJson(arg('call-args', ''), null);
  const input = arg('input', '') ? readJson(arg('input', ''), undefined) : undefined;

  // Isolate: the scraper sees only the argv we give it.
  if (Array.isArray(argv)) {
    process.argv = [process.execPath, scriptPath, ...argv];
  }

  if (globals && typeof globals === 'object') {
    for (const [k, v] of Object.entries(globals)) {
      try {
        globalThis[k] = v;
      } catch {
        /* readonly global — ignore */
      }
    }
  }

  let mod;
  try {
    mod = await import(pathToFileURL(scriptPath).href + '?t=' + Date.now());
  } catch (e) {
    return fatal('Bridge: import failed: ' + (e && e.message ? e.message : e));
  }

  const fn = exportName ? mod[exportName] : mod.default;
  if (typeof fn !== 'function') {
    return fatal('Bridge: export "' + exportName + '" is not a function');
  }

  let args;
  if (Array.isArray(callArgs)) args = callArgs;
  else if (input !== undefined) args = [input];
  else args = [];

  let result;
  try {
    result = await fn(...args);
  } catch (e) {
    // The source throws — encode the error (never the stack) for the adapter.
    result = {
      ok: false,
      __bridgeError: e && e.message ? String(e.message) : String(e),
      __bridgeCode: e && e.code ? String(e.code) : undefined,
    };
  }

  process.stdout.write(JSON.stringify(result) + '\n');
}

main().catch((e) => fatal(e && e.message ? e.message : e));
