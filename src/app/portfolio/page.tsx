import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { SkillCard, type Skill } from '@/components/portfolio/SkillCard';

export const metadata: Metadata = {
  title: 'Developer Portfolio',
  description: 'Profil Azka Athafariz Xavier.',
};

const SKILLS: Skill[] = [
  { name: 'HTML', use: 'Struktur halaman web dan markup semantik.', role: 'Front-end: struktur konten.' },
  { name: 'CSS', use: 'Visual, layout, responsive design, dan animasi.', role: 'Front-end: styling dan antarmuka.' },
  { name: 'JavaScript', use: 'Interaktivitas dan logika web di browser & server.', role: 'Full-stack: perilaku aplikasi.' },
  { name: 'TypeScript', use: 'JavaScript dengan type safety untuk proyek besar.', role: 'Full-stack: kontrak data yang aman.' },
  { name: 'React', use: 'Komponen UI dan state interaktif.', role: 'Front-end: komponen dan state.' },
  { name: 'Next.js', use: 'Framework React untuk web full-stack (SSR/SSG/API).', role: 'Full-stack: routing dan server.' },
  { name: 'Node.js', use: 'Runtime backend JavaScript dan tooling.', role: 'Back-end: server dan tooling.' },
  { name: 'Python', use: 'Automation, scripting, backend, dan tugas data.', role: 'Back-end/data: otomasi & skrip.' },
  { name: 'PHP', use: 'Backend web dan integrasi server-side.', role: 'Back-end: logika server.' },
  { name: 'SQL', use: 'Query dan pengelolaan data relasional.', role: 'Data: query & relasi.' },
  { name: 'Database', use: 'Penyimpanan dan pengambilan data terstruktur.', role: 'Data: desain & query.' },
];

export default function PortfolioPage() {
  return (
    <div className="page-pad container">
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Portfolio' }]} />
      <h1 className="display">Azka Athafariz Xavier</h1>
      <p className="lede" style={{ marginTop: '0.6rem' }}>
        Developer yang menyukai bidang IT, vibe coding, dan pengembangan full-stack. Fokus membangun
        aplikasi web yang nyata, rapi, dan dapat dijalankan.
      </p>

      <section className="section-gap">
        <h2 className="display">Full-stack toolkit</h2>
        <p className="tag tag--red" style={{ marginTop: '0.2rem' }}>
          Ditampilkan sebagai skill/stack — bukan klaim sertifikasi atau tingkat keahlian.
        </p>
        <div className="skill-grid" style={{ marginTop: '1.2rem' }}>
          {SKILLS.map((s) => (
            <SkillCard key={s.name} skill={s} />
          ))}
        </div>
      </section>

      <section className="section-gap">
        <h2 className="display">Featured project</h2>
        <div className="card card--pad" style={{ marginTop: '1rem', maxWidth: 720 }}>
          <span className="cat" style={{ color: 'var(--red-soft)' }}>
            XavierLand
          </span>
          <h3 style={{ margin: '0.4rem 0' }}>Web tools hub dari 25 scraper asli</h3>
          <p style={{ color: 'var(--ink-dim)', margin: 0 }}>
            XavierLand mengubah 25 file scraper yang tersedia menjadi web tools yang konsisten —
            unduh, proses, analisis, dan buat konten digital dalam satu workspace, dengan satu
            sumber per fitur.
          </p>
          <div style={{ marginTop: '1rem', display: 'flex', gap: '0.6rem' }}>
            <Link href="/projects" className="btn btn--primary btn--sm">
              Explore Project
            </Link>
            <Link href="/tools/youtube-converter" className="btn btn--ghost btn--sm">
              Contoh tool
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
