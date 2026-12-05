import { Hero } from '@/components/landing/Hero';
import { TOOLS, categoriesCount } from '@/features/tools/registry';

export default function HomePage() {
  const byCat = categoriesCount();
  const catCount = Object.keys(byCat).length;
  const readyCount = TOOLS.filter((t) => t.availability === 'ready').length;

  return (
    <>
      <Hero />
      <section className="page-pad container">
        <div className="stats" aria-label="Ringkasan tools">
          <div className="stat">
            <b>{TOOLS.length}</b>
            <span>Total tools</span>
          </div>
          <div className="stat">
            <b>{catCount}</b>
            <span>Kategori</span>
          </div>
          <div className="stat">
            <b>{TOOLS.length}</b>
            <span>Original scraper files</span>
          </div>
          <div className="stat">
            <b>{readyCount}</b>
            <span>Siap dipakai (siap runtime)</span>
          </div>
        </div>

        <div className="section-gap">
          <h2 className="display">Satu workspace, banyak kebutuhan.</h2>
          <p className="lede">
            XavierLand mengelompokkan scraper asli yang tersedia di project menjadi pengalaman web
            yang konsisten: unduh media dan file, tingkatkan dan proses gambar/video dengan AI,
            lakukan lookup profil, serta bantu tugas web sehari-hari. Setiap tool memakai tepat satu
            file scraper sumber — tidak ada engine silang.
          </p>
        </div>
      </section>
    </>
  );
}
