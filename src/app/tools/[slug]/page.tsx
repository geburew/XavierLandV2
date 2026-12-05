import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTool, TOOLS } from '@/features/tools/registry';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { ToolForm, type ServerCapability } from '@/components/tools/ToolForm';
import { runtimeFacts } from '@/server/execution/dependency-check';

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return { title: 'Tool tidak ditemukan' };
  return {
    title: tool.name,
    description: tool.description,
  };
}

const CATEGORY_LABEL: Record<string, string> = {
  'downloader-link': 'Downloader & Link',
  'image-video-ai': 'Image & Video AI',
  'profile-lookup': 'Profile & Lookup',
  'web-utilities': 'Web Utilities',
};

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();

  const facts = runtimeFacts();
  const cap: ServerCapability = {
    winkSession: facts.winkCookie,
    playwright: facts.playwrightCore,
    ffmpeg: facts.ffmpeg && facts.ffprobe,
    onnx: facts.onnxRuntime,
  };

  return (
    <div className="page-pad container">
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Projects', href: '/projects' },
          { label: tool.name },
        ]}
      />

      <header className="tool-head">
        <span className="cat">
          <span aria-hidden="true">{tool.icon}</span> {CATEGORY_LABEL[tool.category] ?? tool.category}
        </span>
        <h1 className="display">{tool.name}</h1>
        <p className="lede">{tool.description}</p>
        <div className="meta-chips">
          <span className="tag">{tool.id}</span>
          <span className="tag">{tool.provider}</span>
          <span className={`tag ${tool.availability === 'ready' ? 'tag--green' : 'tag--red'}`}>
            {tool.availability.replace(/-/g, ' ')}
          </span>
          <span className="tag">Source: {tool.sourceFile}</span>
        </div>
      </header>

      <div className="tool-layout">
        <div className="tool-form-col">
          <ToolForm tool={tool} cap={cap} />
        </div>

        <aside className="tool-aside">
          <section className="card card--pad">
            <h2 className="card__title">Cara pakai</h2>
            <ol className="steps">
              {tool.usage.map((u, i) => (
                <li key={i}>{u}</li>
              ))}
            </ol>
          </section>

          <section className="card card--pad">
            <h2 className="card__title">Kemampuan</h2>
            <ul className="ticks">
              {tool.capability.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </section>

          <section className="card card--pad">
            <h2 className="card__title">Batas</h2>
            <ul className="ticks">
              {tool.limits.map((l, i) => (
                <li key={i}>{l}</li>
              ))}
            </ul>
          </section>

          <section className="card card--pad">
            <h2 className="card__title">Catatan</h2>
            <ul className="ticks">
              {tool.notes.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
          </section>

          <section className="card card--pad">
            <h2 className="card__title">Error umum</h2>
            <ul className="ticks">
              {tool.commonErrors.map((c, i) => (
                <li key={i}>
                  <strong>{c.title}.</strong> {c.body}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
