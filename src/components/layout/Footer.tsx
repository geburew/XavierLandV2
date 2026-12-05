import Link from 'next/link';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <span>
          © {new Date().getFullYear()} <strong>XavierLand</strong> — Azka Athafariz Xavier.
        </span>
        <span className="mono-note">
          <Link href="/projects">Projects</Link> · <Link href="/portfolio">Portfolio</Link>
        </span>
      </div>
    </footer>
  );
}
