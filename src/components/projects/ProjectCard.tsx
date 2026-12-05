import Link from 'next/link';
import type { ToolRecord } from '@/features/tools/types';

const CATEGORY_LABEL: Record<string, string> = {
  'downloader-link': 'Downloader & Link',
  'image-video-ai': 'Image & Video AI',
  'profile-lookup': 'Profile & Lookup',
  'web-utilities': 'Web Utilities',
};

export function ProjectCard({ tool }: { tool: ToolRecord }) {
  return (
    <Link href={`/tools/${tool.slug}`} className="project-card">
      <span className="scanline" aria-hidden="true" />
      <span className="cat">
        {tool.icon} {CATEGORY_LABEL[tool.category] ?? tool.category}
      </span>
      <h3>{tool.name}</h3>
      <p>{tool.description}</p>
      <span className="row">
        <span className="id">{tool.id}</span>
        <span className="btn btn--sm btn--primary">Open Tool</span>
      </span>
      <span className="watermark" aria-hidden="true">
        XavierLand
      </span>
    </Link>
  );
}
