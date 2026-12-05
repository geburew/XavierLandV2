import Link from 'next/link';
import { Ambience } from './Ambience';
import { Typewriter } from './Typewriter';

export function Hero() {
  return (
    <section className="hero">
      <Ambience />
      <div className="container">
        <div className="hero__copy">
          <span className="hero__eyebrow">25 scraper · 4 kategori · satu workspace</span>
          <Typewriter />
          <p className="lede">
            XavierLand brings practical web tools for creators and developers — download, enhance,
            inspect, and generate from one focused workspace, powered by the scraper engines in this
            project.
          </p>
          <div className="hero__actions">
            <Link href="/projects" className="btn btn--primary">
              Explore Project
            </Link>
            <Link href="/portfolio" className="btn btn--ghost">
              Developer Portfolio
            </Link>
          </div>
        </div>
        <div className="hero__art">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/xavierland-hero.webp"
            alt="Maskot bebek ninja cyber XavierLand dengan topi lebar bercahaya merah"
            width={640}
            height={640}
            fetchPriority="high"
          />
        </div>
      </div>
    </section>
  );
}
