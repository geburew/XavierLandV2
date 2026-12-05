export type ToolCategory =
  | 'downloader-link'
  | 'image-video-ai'
  | 'profile-lookup'
  | 'web-utilities';

export type Availability =
  | 'ready'
  | 'requires-auth'
  | 'requires-browser'
  | 'requires-native-binary'
  | 'unverified';

export type ResultKind = 'media' | 'text' | 'file' | 'profile' | 'json';

export type FieldType =
  | 'url'
  | 'text'
  | 'textarea'
  | 'file'
  | 'multifile'
  | 'select'
  | 'number'
  | 'checkbox'
  | 'account'; // composite user-id + zone-id for MLBB

export interface FieldOption {
  value: string;
  label: string;
  hint?: string;
}

export interface FieldSpec {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  help?: string;
  required?: boolean;
  options?: FieldOption[];
  accept?: string; // file input accept attribute
  maxFiles?: number;
  minFiles?: number;
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: string | number | boolean;
  maxLength?: number;
}

export interface CommonError {
  title: string;
  body: string;
}

export interface ToolRecord {
  id: string; // XL-01 .. XL-25
  name: string;
  slug: string; // route path under /tools/
  description: string;
  category: ToolCategory;
  sourceFile: string; // exactly one original scraper
  adapterKey: string; // maps to src/features/tools/adapters/<key>.ts
  inputKind: string;
  availability: Availability;
  provider: string;
  resultKind: ResultKind;
  icon: string;
  limits: string[];
  fields: FieldSpec[];
  capability: string[];
  notes: string[];
  usage: string[];
  commonErrors: CommonError[];
}

export interface ResultFileMeta {
  name: string;
  kind: 'image' | 'video' | 'audio' | 'zip' | 'json' | 'text' | 'other';
  size?: number;
  mime?: string;
  downloadToken?: string; // opaque token to fetch via /api/files/[token]
}

export interface ToolEnvelope {
  ok: boolean;
  toolId: string;
  data: unknown;
  files: ResultFileMeta[];
  message: string;
  requestId: string;
  warning?: string;
}

export interface ToolFormValues {
  [key: string]: string | number | boolean | File[];
}
