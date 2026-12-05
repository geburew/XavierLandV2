'use client';

import { useMemo, useState } from 'react';
import type { ToolRecord, ToolEnvelope, ToolFormValues } from '@/features/tools/types';
import {
  CheckboxField,
  NumberField,
  SelectField,
  TextField,
  UploadDropzone,
  UrlField,
} from './fields';
import { ResultPanel } from './ResultPanel';
import { ProgressStatus, type Stage } from './ProgressStatus';

export interface ServerCapability {
  winkSession: boolean;
  playwright: boolean;
  ffmpeg: boolean;
  onnx: boolean;
}

type Status = 'idle' | 'sending' | 'processing' | 'result' | 'error';

function availabilityLabel(tool: ToolRecord): string {
  switch (tool.availability) {
    case 'requires-auth':
      return 'Fitur ini memerlukan sesi login yang dikonfigurasi oleh operator di server.';
    case 'requires-browser':
      return 'Fitur ini memerlukan browser server-side (Playwright Core + Chromium).';
    case 'requires-native-binary':
      return 'Fitur ini memerlukan binary native server-side (ffmpeg + ffprobe).';
    case 'unverified':
      return 'Layanan provider pihak ketiga; hasil tidak dijamin. Batas dari source diterapkan.';
    case 'ready':
    default:
      return '';
  }
}

export function ToolForm({ tool, cap }: { tool: ToolRecord; cap: ServerCapability }) {
  const [values, setValues] = useState<ToolFormValues>(() => {
    const init: ToolFormValues = {};
    for (const f of tool.fields) {
      if (f.type === 'file' || f.type === 'multifile') continue;
      if (f.defaultValue !== undefined) init[f.name] = f.defaultValue;
      else if (f.type === 'number') init[f.name] = f.min ?? 0;
      else if (f.type === 'checkbox') init[f.name] = false;
      else init[f.name] = '';
    }
    return init;
  });
  const [files, setFiles] = useState<Record<string, File[]>>({});
  const [status, setStatus] = useState<Status>('idle');
  const [envelope, setEnvelope] = useState<ToolEnvelope | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorStatus, setErrorStatus] = useState<number | null>(null);
  const [errorCode, setErrorCode] = useState('');

  const winkNeedsSession = tool.slug === 'wink-ai-enhancer' && String(values.action) === 'enhance';
  const disabled =
    (winkNeedsSession && !cap.winkSession) ||
    (tool.slug === 'perchance-image-generator' && !cap.playwright) ||
    (tool.slug === 'remini-video-hd' && !cap.ffmpeg);

  // Distinguish retryable provider/network failures (5xx / network) from
  // input problems (4xx) so the UI can say what to do.
  const errorHint = (() => {
    if (errorStatus === null) return 'Koneksi ke server terputus. Periksa jaringan lalu coba lagi.';
    if (errorStatus >= 500)
      return 'Server atau provider sedang bermasalah (HTTP ' + errorStatus + '). Coba lagi dalam beberapa saat.';
    const suffix = errorCode ? ' — ' + errorCode : '';
    return (
      'Permintaan tidak diproses (HTTP ' + errorStatus + suffix + '). Periksa input Anda lalu coba lagi.'
    );
  })();

  const stageLabel = availabilityLabel(tool);
  const banner = stageLabel ? (
    <div className={`notice ${tool.availability === 'ready' ? 'notice--ok' : 'notice--warn'}`}>
      <span aria-hidden="true">{tool.availability === 'ready' ? '✓' : '!'}</span>
      <span>{stageLabel}</span>
    </div>
  ) : null;

  const stages: Stage[] = useMemo(() => {
    if (status === 'idle' || status === 'error') {
      return [
        { label: 'Mengirim', active: false, done: false },
        { label: 'Memproses', active: false, done: false },
        { label: 'Mengambil hasil', active: false, done: false },
      ];
    }
    if (status === 'sending') {
      return [
        { label: 'Mengirim', active: true, done: false },
        { label: 'Memproses', active: false, done: false },
        { label: 'Mengambil hasil', active: false, done: false },
      ];
    }
    if (status === 'processing') {
      return [
        { label: 'Mengirim', active: false, done: true },
        { label: 'Memproses', active: true, done: false },
        { label: 'Mengambil hasil', active: false, done: false },
      ];
    }
    // result
    return [
      { label: 'Mengirim', active: false, done: true },
      { label: 'Memproses', active: false, done: true },
      { label: 'Mengambil hasil', active: false, done: true },
    ];
  }, [status]);

  async function run(): Promise<void> {
    setEnvelope(null);
    setErrorMsg('');
    setErrorCode('');
    setErrorStatus(null);
    setStatus('sending');

    const fd = new FormData();
    for (const f of tool.fields) {
      if (f.type === 'file' || f.type === 'multifile') {
        for (const file of files[f.name] ?? []) fd.append(f.name, file, file.name);
        continue;
      }
      const v = values[f.name];
      if (f.type === 'checkbox') fd.append(f.name, v ? 'on' : 'off');
      else if (v !== undefined && v !== null && v !== '') fd.append(f.name, String(v));
      else if (f.required) fd.append(f.name, '');
    }

    try {
      setStatus('processing');
      const res = await fetch(`/api/tools/${tool.slug}`, { method: 'POST', body: fd });
      const data = (await res.json()) as ToolEnvelope;
      if (!res.ok) {
        const code = (data?.data as { code?: string } | null)?.code ?? '';
        setErrorCode(code);
        setErrorStatus(res.status);
        setErrorMsg(data?.message ?? `Permintaan gagal (status ${res.status}).`);
        setStatus('error');
        return;
      }
      setEnvelope(data);
      setStatus('result');
    } catch (err) {
      setErrorStatus(0);
      setErrorMsg(err instanceof Error && err.message ? err.message : 'Koneksi ke server terputus. Coba lagi.');
      setStatus('error');
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await run();
  }

  return (
    <div className="tool-form-wrap">
      {banner}
      <form className="tool-form" onSubmit={onSubmit} noValidate={false}>
        {tool.fields.map((field) => {
          const key = field.name;
          if (field.type === 'url') {
            return (
              <UrlField
                key={key}
                field={field}
                value={String(values[key] ?? '')}
                onChange={(v) => setValues((p) => ({ ...p, [key]: v }))}
              />
            );
          }
          if (field.type === 'text' || field.type === 'textarea') {
            return (
              <TextField
                key={key}
                field={field}
                value={String(values[key] ?? '')}
                onChange={(v) => setValues((p) => ({ ...p, [key]: v }))}
              />
            );
          }
          if (field.type === 'number') {
            return (
              <NumberField
                key={key}
                field={field}
                value={Number(values[key] ?? field.defaultValue ?? field.min ?? 0)}
                onChange={(v) => setValues((p) => ({ ...p, [key]: v }))}
              />
            );
          }
          if (field.type === 'select') {
            return (
              <SelectField
                key={key}
                field={field}
                value={String(values[key] ?? field.defaultValue ?? '')}
                onChange={(v) => setValues((p) => ({ ...p, [key]: v }))}
              />
            );
          }
          if (field.type === 'checkbox') {
            return (
              <CheckboxField
                key={key}
                field={field}
                value={Boolean(values[key])}
                onChange={(v) => setValues((p) => ({ ...p, [key]: v }))}
              />
            );
          }
          if (field.type === 'file' || field.type === 'multifile') {
            return (
              <UploadDropzone
                key={key}
                field={field}
                files={files[key] ?? []}
                onChange={(list) => setFiles((p) => ({ ...p, [key]: list }))}
              />
            );
          }
          return null;
        })}

        <div className="tool-form__actions">
          <button type="submit" className="btn btn--primary" disabled={disabled || status === 'sending' || status === 'processing'}>
            {status === 'sending' || status === 'processing' ? 'Memproses…' : 'Jalankan'}
          </button>
          <button
            type="reset"
            className="btn btn--ghost"
            onClick={() => {
              setValues(() => {
                const init: ToolFormValues = {};
                for (const f of tool.fields) {
                  if (f.type === 'file' || f.type === 'multifile') continue;
                  if (f.defaultValue !== undefined) init[f.name] = f.defaultValue;
                  else if (f.type === 'number') init[f.name] = f.min ?? 0;
                  else if (f.type === 'checkbox') init[f.name] = false;
                  else init[f.name] = '';
                }
                return init;
              });
              setFiles({});
              setEnvelope(null);
              setErrorMsg('');
              setStatus('idle');
            }}
          >
            Reset
          </button>
        </div>
      </form>

      {(status === 'sending' || status === 'processing' || status === 'result') && (
        <ProgressStatus stages={stages} />
      )}

      {status === 'error' && (
        <div className="notice notice--error" role="alert">
          <span aria-hidden="true">✕</span>
          <span className="tool-form__error-body">
            <span>{errorMsg}</span>
            <span className="tool-form__error-hint">{errorHint}</span>
            <span className="tool-form__error-actions">
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => void run()}
              >
                Coba Lagi
              </button>
            </span>
          </span>
        </div>
      )}

      {status === 'result' && <ResultPanel envelope={envelope} />}
    </div>
  );
}
