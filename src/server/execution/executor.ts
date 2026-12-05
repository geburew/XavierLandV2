import { spawn, type ChildProcess } from 'node:child_process';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export interface SpawnResult {
  code: number;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

export class ToolError extends Error {
  code: string;
  constructor(message: string, code = 'TOOL_ERROR') {
    super(message);
    this.name = 'ToolError';
    this.code = code;
  }
}

const ALLOWED_SCRIPTS = new Set([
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

export function assertAllowedSource(sourceFile: string): void {
  if (!ALLOWED_SCRIPTS.has(sourceFile)) {
    throw new ToolError(`Source file not allowed: ${sourceFile}`, 'INVALID_SOURCE');
  }
}

export function scrapersDir(): string {
  return path.join(process.cwd(), 'scrapers');
}

export function bridgePath(): string {
  return path.join(process.cwd(), 'bridge', 'invoke.mjs');
}

function killTree(child: ChildProcess): void {
  if (!child.pid) return;
  if (process.platform === 'win32') {
    try {
      spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
    } catch {
      /* best effort */
    }
  } else {
    try {
      process.kill(-child.pid, 'SIGKILL');
    } catch {
      try {
        child.kill('SIGKILL');
      } catch {
        /* best effort */
      }
    }
  }
}

export function spawnNode(
  scriptPath: string,
  args: string[],
  opts: { cwd?: string; timeout?: number; env?: Record<string, string | undefined> } = {},
): Promise<SpawnResult> {
  const timeout = opts.timeout ?? 120_000;
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: opts.cwd,
      env: { ...process.env, ...(opts.env ?? {}) },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
      detached: process.platform !== 'win32',
    });

    let stdout = '';
    let stderr = '';
    let timedOut = false;
    let done = false;

    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child);
    }, timeout);

    child.stdout?.on('data', (d: Buffer) => {
      stdout += d.toString();
      if (stdout.length > 8 * 1024 * 1024) {
        killTree(child);
      }
    });
    child.stderr?.on('data', (d: Buffer) => {
      stderr += d.toString();
      if (stderr.length > 8 * 1024 * 1024) {
        killTree(child);
      }
    });

    const finish = (code: number) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve({ code, stdout, stderr, timedOut });
    };

    child.on('error', (err) => {
      stderr += `\nspawn error: ${err.message}`;
      finish(1);
    });
    child.on('close', (code) => finish(code ?? 1));
  });
}

export interface BridgeCall {
  sourceFile: string;
  exportName?: string | null;
  input?: unknown;
  callArgs?: unknown[];
  argv?: string[];
  globals?: Record<string, unknown>;
  cwd?: string;
  timeout?: number;
}

/**
 * Run exactly one original scraper file via the bridge. The result is the
 * value returned by the source's exported function (JSON-serialized).
 */
export async function callBridge(call: BridgeCall): Promise<unknown> {
  assertAllowedSource(call.sourceFile);
  const workdir = call.cwd ?? (await mkdtemp(path.join(os.tmpdir(), 'xl-work-')));

  const inputFile = path.join(workdir, 'bridge-input.json');
  if (call.input !== undefined) {
    await writeFile(inputFile, JSON.stringify(call.input), 'utf8');
  }

  const args: string[] = [
    '--script', call.sourceFile,
    '--dir', scrapersDir(),
  ];
  if (call.exportName) args.push('--export', call.exportName);
  if (call.input !== undefined) args.push('--input', inputFile);
  if (call.callArgs !== undefined) args.push('--call-args', JSON.stringify(call.callArgs));
  if (call.argv !== undefined) args.push('--argv', JSON.stringify(call.argv));
  if (call.globals !== undefined) args.push('--global', JSON.stringify(call.globals));

  const res = await spawnNode(bridgePath(), args, {
    cwd: workdir,
    timeout: call.timeout,
  });

  if (res.timedOut) {
    throw new ToolError(`Provider timed out after ${Math.round((call.timeout ?? 120_000) / 1000)}s`, 'TIMEOUT');
  }

  const lastLine = res.stdout.trim().split('\n').filter(Boolean).pop();
  if (!lastLine) {
    throw new ToolError('Scraper returned no output', 'EMPTY_RESULT');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(lastLine);
  } catch {
    throw new ToolError(
      `Scraper returned a non-JSON response${res.stderr ? `: ${trimErr(res.stderr)}` : ''}`,
      'BAD_RESPONSE',
    );
  }

  if (
    parsed &&
    typeof parsed === 'object' &&
    (parsed as Record<string, unknown>).ok === false &&
    (parsed as Record<string, unknown>).__bridgeError
  ) {
    const p = parsed as Record<string, unknown>;
    throw new ToolError(String(p.__bridgeError), String(p.__bridgeCode ?? 'PROVIDER_ERROR'));
  }

  return parsed;
}

/** Run a scraper as a standalone CLI in an isolated working directory. */
export async function runCli(
  sourceFile: string,
  args: string[],
  opts: { cwd?: string; timeout?: number; env?: Record<string, string | undefined> } = {},
): Promise<SpawnResult> {
  assertAllowedSource(sourceFile);
  const workdir = opts.cwd ?? (await mkdtemp(path.join(os.tmpdir(), 'xl-work-')));
  return spawnNode(path.join(scrapersDir(), sourceFile), args, {
    cwd: workdir,
    timeout: opts.timeout,
    env: opts.env,
  });
}

export function trimErr(s: string): string {
  return s.split('\n').filter(Boolean).slice(-8).join(' ').slice(0, 400);
}

export async function removeDir(dir: string): Promise<void> {
  try {
    await rm(dir, { recursive: true, force: true });
  } catch {
    /* best effort */
  }
}
