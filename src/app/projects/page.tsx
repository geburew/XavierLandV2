import type { Metadata } from 'next';
import { TOOLS, TOOL_CATEGORIES } from '@/features/tools/registry';
import { ProjectGrid } from '@/components/projects/ProjectGrid';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';

export const metadata: Metadata = {
  title: 'Projects',
  description: 'Katalog tools XavierLand.',
};

export default function ProjectsPage() {
  return (
    <div className="page-pad container">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Projects' }]} />
      <h1 className="display">Semua tools</h1>
      <p className="lede" style={{ marginTop: '0.6rem' }}>
        {TOOLS.length} tool, satu scraper asli untuk setiap fitur.
      </p>
      <div className="section-gap">
        <ProjectGrid tools={TOOLS} filters={TOOL_CATEGORIES} />
      </div>
    </div>
  );
}
