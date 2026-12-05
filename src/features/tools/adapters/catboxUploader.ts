import { callBridge } from '@/server/execution/executor';
import { firstFile, unwrapTuple, type AdapterContext, type AdapterOutput, type ToolAdapter } from './_shared';

const sourceFile = 'scrape-toUrl.js';

async function run(ctx: AdapterContext): Promise<AdapterOutput> {
  const file = firstFile(ctx);
  const userhash = process.env.CATBOX_USERHASH ?? '';
  const result = await callBridge({
    sourceFile,
    exportName: 'toUrl',
    callArgs: [
      { path: file.absPath, filename: file.name, mime: file.mime },
      { userhash: /^[a-f0-9]{64}$/i.test(userhash) ? userhash : undefined },
    ],
    cwd: ctx.workdir,
    timeout: 180_000,
  });

  const data = unwrapTuple<Record<string, unknown>>(result);
  const item = data[0] ?? {};
  const f = (item.file ?? {}) as Record<string, unknown>;

  return {
    data: {
      directUrl: item.directUrl ?? null,
      file: {
        name: f.name ?? file.name,
        mime: f.mime ?? file.mime,
        size: f.size ?? file.size,
        sizeText: f.sizeText ?? null,
      },
      retention: item.retention ?? null,
      expiresIn: item.expiresIn ?? null,
      uploadStatus: item.uploadStatus ?? null,
      engine: item.engine ?? 'Catbox',
    },
    files: [],
    message: 'File berhasil diunggah ke Catbox.',
    warning: 'File dikirim ke layanan pihak ketiga (Catbox). Jangan unggah data sensitif.',
  };
}

export const catboxUploaderAdapter: ToolAdapter = { sourceFile, run };
