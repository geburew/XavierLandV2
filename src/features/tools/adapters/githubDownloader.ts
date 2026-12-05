import path from 'node:path';
import { callBridge, ToolError } from '@/server/execution/executor';
import {
  registerExisting,
  str,
  type AdapterContext,
  type AdapterOutput,
  type ToolAdapter,
} from './_shared';

const sourceFile = 'scrape-githubdl.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const url = str(ctx, 'url');
  const outDir = path.join(ctx.workdir, 'downloads');

  const result = (await callBridge({
    sourceFile,
    exportName: 'githubDownloader',
    callArgs: [url, { outDir, save: true }],
    cwd: ctx.workdir,
    timeout: 240_000,
  })) as Record<string, unknown>;

  if (result?.status !== true) {
    throw new ToolError(String(result?.error ?? 'Repository tidak dapat diunduh.'), 'DOWNLOAD_FAILED');
  }

  const files = [];
  const zip = result.filePath ? await registerExisting(ctx, String(result.filePath)) : null;
  if (zip) files.push(zip);

  return {
    data: {
      owner: result.owner ?? null,
      repo: result.repo ?? null,
      branch: result.branch ?? null,
      repoUrl: result.repoUrl ?? url,
      fileName: result.fileName ?? null,
      fileSize: result.fileSize ?? null,
      fileSizeBytes: result.fileSizeBytes ?? null,
      isPrivate: Boolean(result.isPrivate),
      description: result.description ?? null,
      structure: result.structure ?? null,
      repoSizeKB: result.repoSizeKB ?? null,
      message: result.message ?? null,
    },
    files,
    message: 'Repository berhasil diunduh.',
  };
}

export const githubDownloaderAdapter: ToolAdapter = { sourceFile, run };
