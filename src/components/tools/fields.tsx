'use client';

import { useRef, useState } from 'react';
import type { FieldSpec } from '@/features/tools/types';

export function UrlField({
  field,
  value,
  onChange,
}: {
  field: FieldSpec;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="field">
      <label htmlFor={field.name}>{field.label}</label>
      <input
        id={field.name}
        name={field.name}
        className="input"
        type="url"
        inputMode="url"
        placeholder={field.placeholder}
        required={field.required}
        maxLength={field.maxLength ?? 2048}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {field.help && <span className="help">{field.help}</span>}
    </div>
  );
}

export function TextField({
  field,
  value,
  onChange,
}: {
  field: FieldSpec;
  value: string;
  onChange: (v: string) => void;
}) {
  if (field.type === 'textarea') {
    return (
      <div className="field">
        <label htmlFor={field.name}>{field.label}</label>
        <textarea
          id={field.name}
          name={field.name}
          className="textarea"
          placeholder={field.placeholder}
          required={field.required}
          maxLength={field.maxLength ?? 4000}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {field.help && <span className="help">{field.help}</span>}
      </div>
    );
  }
  return (
    <div className="field">
      <label htmlFor={field.name}>{field.label}</label>
      <input
        id={field.name}
        name={field.name}
        className="input"
        type="text"
        placeholder={field.placeholder}
        required={field.required}
        maxLength={field.maxLength ?? 256}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {field.help && <span className="help">{field.help}</span>}
    </div>
  );
}

export function NumberField({
  field,
  value,
  onChange,
}: {
  field: FieldSpec;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="field">
      <label htmlFor={field.name}>{field.label}</label>
      <input
        id={field.name}
        name={field.name}
        className="input"
        type="number"
        min={field.min}
        max={field.max}
        step={field.step ?? 1}
        required={field.required}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
      {field.help && <span className="help">{field.help}</span>}
    </div>
  );
}

export function SelectField({
  field,
  value,
  onChange,
}: {
  field: FieldSpec;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="field">
      <label htmlFor={field.name}>{field.label}</label>
      <select
        id={field.name}
        name={field.name}
        className="select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {(field.options ?? []).map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
            {o.hint ? ` — ${o.hint}` : ''}
          </option>
        ))}
      </select>
      {field.help && <span className="help">{field.help}</span>}
    </div>
  );
}

export function CheckboxField({
  field,
  value,
  onChange,
}: {
  field: FieldSpec;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.6rem' }}>
      <input
        type="checkbox"
        name={field.name}
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span style={{ fontSize: '0.9rem' }}>{field.label}</span>
      {field.help && <span className="help">{field.help}</span>}
    </label>
  );
}

export function UploadDropzone({
  field,
  files,
  onChange,
}: {
  field: FieldSpec;
  files: File[];
  onChange: (files: File[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragover, setDragover] = useState(false);

  const add = (list: FileList | null) => {
    if (!list) return;
    const max = field.maxFiles ?? 1;
    const incoming = Array.from(list);
    const next = [...files, ...incoming].slice(0, max);
    onChange(next);
  };

  return (
    <div className="field">
      <label>{field.label}</label>
      <div
        className={`dropzone ${dragover ? 'dragover' : ''}`}
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragover(true);
        }}
        onDragLeave={() => setDragover(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragover(false);
          add(e.dataTransfer.files);
        }}
      >
        <span className="dz-icon" aria-hidden="true">
          ⬆
        </span>
        <p>
          {field.type === 'multifile'
            ? `Pilih ${field.minFiles ?? 2}–${field.maxFiles ?? 5} file atau seret ke sini`
            : 'Pilih file atau seret ke sini'}
        </p>
        <small>{field.help}</small>
        <input
          ref={inputRef}
          type="file"
          accept={field.accept}
          multiple={field.type === 'multifile'}
          style={{ display: 'none' }}
          onChange={(e) => add(e.target.files)}
        />
      </div>
      {files.length > 0 && (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          {files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="file-pill">
              <span aria-hidden="true">▣</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {f.name} · {(f.size / 1024 / 1024).toFixed(2)} MB
              </span>
              <button
                type="button"
                className="remove"
                aria-label={`Hapus ${f.name}`}
                onClick={() => onChange(files.filter((_, idx) => idx !== i))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
