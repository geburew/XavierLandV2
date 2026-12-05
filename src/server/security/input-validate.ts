import { ToolError } from '../execution/executor';
import { validateHttpUrl } from './url-guard';
import { saveUpload, type UploadKind, type UploadedFile } from '../storage/upload';
import type { ToolRecord, FieldSpec } from '@/features/tools/types';

export interface ParsedInput {
  values: Record<string, string | number | boolean>;
  files: UploadedFile[];
}

export function maxBytesFor(slug: string): number {
  switch (slug) {
    case 'catbox-uploader':
      return 200 * 1024 * 1024;
    case 'remini-video-hd':
      return 100 * 1024 * 1024;
    case 'wink-ai-enhancer':
      return 30 * 1024 * 1024;
    default:
      return 25 * 1024 * 1024;
  }
}

function kindForField(field: FieldSpec): UploadKind {
  const accept = field.accept ?? '';
  if (accept.includes('image')) return 'image';
  if (accept.includes('video')) return 'video';
  if (accept.includes('audio')) return 'audio';
  return 'any';
}

export async function parseAndValidateInput(
  tool: ToolRecord,
  formData: FormData,
  workdir: string,
): Promise<ParsedInput> {
  const values: Record<string, string | number | boolean> = {};
  const files: UploadedFile[] = [];

  for (const field of tool.fields) {
    const raw = formData.get(field.name);
    if (field.type === 'file' || field.type === 'multifile') {
      const entries = formData.getAll(field.name).filter((v): v is File => v instanceof File);
      if (entries.length === 0) {
        // Optional file fields (e.g. Wink "metadata") may be left empty.
        if (field.required) {
          throw new ToolError(
            field.type === 'multifile'
              ? `Perlu minimal ${field.minFiles ?? 1} file untuk mode ini.`
              : 'File input wajib diunggah.',
            'MISSING_FILE',
          );
        }
        continue;
      }
      const maxBytes = maxBytesFor(tool.slug);
      const kind = kindForField(field);
      for (const entry of entries) {
        const saved = await saveUpload(entry, workdir, { kind, maxBytes });
        files.push(saved);
      }
      const min = field.minFiles ?? 1;
      if (files.length < min) {
        throw new ToolError(
          field.type === 'multifile'
            ? `Perlu minimal ${min} file untuk mode ini.`
            : 'File input wajib diunggah.',
          'MISSING_FILE',
        );
      }
      continue;
    }

    const value = raw === null ? undefined : String(raw);
    if (field.type === 'url') {
      const url = await validateHttpUrl(value ?? '', {
        allowHosts: allowHosts(field),
      });
      values[field.name] = url;
      continue;
    }

    if (value === undefined || value === '') {
      if (field.required) {
        throw new ToolError(`"${field.label}" wajib diisi.`, 'INVALID_INPUT');
      }
      values[field.name] = field.defaultValue ?? '';
      continue;
    }

    if (field.type === 'text' || field.type === 'textarea' || field.type === 'account') {
      const maxLen = field.maxLength ?? (field.type === 'textarea' ? 4000 : 256);
      if (value.length > maxLen) {
        throw new ToolError(`"${field.label}" terlalu panjang.`, 'INVALID_INPUT');
      }
      values[field.name] = value;
    } else if (field.type === 'number') {
      const n = Number(value);
      if (!Number.isFinite(n)) throw new ToolError(`"${field.label}" harus berupa angka.`, 'INVALID_INPUT');
      if (field.min !== undefined && n < field.min) throw new ToolError(`"${field.label}" minimal ${field.min}.`, 'INVALID_INPUT');
      if (field.max !== undefined && n > field.max) throw new ToolError(`"${field.label}" maksimal ${field.max}.`, 'INVALID_INPUT');
      values[field.name] = n;
    } else if (field.type === 'checkbox') {
      values[field.name] = value === 'on' || value === 'true' || value === '1';
    } else if (field.type === 'select') {
      const allowed = (field.options ?? []).map((o) => o.value);
      if (!allowed.includes(value)) {
        throw new ToolError(`Pilihan "${value}" tidak didukung.`, 'INVALID_INPUT');
      }
      values[field.name] = value;
    } else {
      values[field.name] = value;
    }
  }

  // Validate field-specific composite rules.
  validateComposite(tool, values, files);

  return { values, files };
}

function allowHosts(field: FieldSpec): string[] {
  // Only restrict hosts for URL fields that name a known provider; target URLs
  // (website/web-prompt) allow any public host but SSRF still blocks private.
  if (field.name === 'url') return [];
  return [];
}

function validateComposite(
  tool: ToolRecord,
  values: Record<string, string | number | boolean>,
  files: UploadedFile[],
): void {
  if (tool.slug === 'mlbb-account-lookup') {
    const id = String(values.id ?? '');
    const zone = String(values.zone ?? '');
    if (!/^\d{3,20}$/.test(id)) throw new ToolError('User ID harus 3–20 digit.', 'INVALID_INPUT');
    if (!/^\d{1,6}$/.test(zone)) throw new ToolError('Zone ID harus 1–6 digit.', 'INVALID_INPUT');
  }
  if (tool.slug === 'ai-image-editor') {
    const mode = String(values.mode ?? 'single');
    const count = files.length;
    if (mode === 'single' && count !== 1) throw new ToolError('Mode single memerlukan 1 gambar.', 'INVALID_INPUT');
    if (mode === 'fusion' && (count < 2 || count > 5)) throw new ToolError('Mode fusion memerlukan 2–5 gambar.', 'INVALID_INPUT');
  }
  if (tool.slug === 'wink-ai-enhancer') {
    const action = String(values.action ?? 'metadata');
    if (action !== 'metadata' && files.length === 0) {
      throw new ToolError('Aksi test/enhance memerlukan file foto.', 'MISSING_FILE');
    }
  }
}
