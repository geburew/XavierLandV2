'use client';

export interface Stage {
  label: string;
  active: boolean;
  done: boolean;
}

export function ProgressStatus({ stages }: { stages: Stage[] }) {
  return (
    <div className="progress" role="status" aria-live="polite">
      <ol className="progress__list">
        {stages.map((s, i) => (
          <li key={i} className={`progress__step ${s.active ? 'is-active' : ''} ${s.done ? 'is-done' : ''}`}>
            <span className="progress__dot" aria-hidden="true">
              {s.done ? '✓' : s.active ? '…' : i + 1}
            </span>
            <span className="progress__label">{s.label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
