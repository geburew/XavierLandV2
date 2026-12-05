'use client';

import { useMemo, useState } from 'react';
import type { ToolRecord } from '@/features/tools/types';
import { ProjectCard } from './ProjectCard';

export interface FilterDef {
  id: string;
  label: string;
}

export function ProjectGrid({ tools, filters }: { tools: ToolRecord[]; filters: FilterDef[] }) {
  const [active, setActive] = useState('all');
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    return tools.filter((t) => {
      const catOk = active === 'all' || t.category === active;
      const q = query.trim().toLowerCase();
      const queryOk = !q || t.name.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [tools, active, query]);

  return (
    <>
      <div className="toolbar">
        <div className="filters" role="group" aria-label="Filter kategori">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              className="chip"
              aria-pressed={active === f.id}
              onClick={() => setActive(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <input
          className="input"
          style={{ maxWidth: 260 }}
          type="search"
          placeholder="Cari tool…"
          aria-label="Cari tool"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {visible.length === 0 ? (
        <div className="empty">
          <h2>Tidak ada tool yang cocok</h2>
          <p>Ubah filter atau kata kunci pencarian.</p>
        </div>
      ) : (
        <div className="grid">
          {visible.map((t) => (
            <ProjectCard key={t.id} tool={t} />
          ))}
        </div>
      )}
    </>
  );
}
