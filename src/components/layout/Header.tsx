import Link from 'next/link';

export function Header() {
  return (
    <header className="site-header">
      <div className="container">
        <Link href="/" className="brand" aria-label="XavierLand home">
          <span className="dot" aria-hidden="true" />
          <span>
            Xavier<span className="accent">Land</span>
          </span>
        </Link>
        <nav className="nav" aria-label="Navigasi utama">
          <Link href="/">Home</Link>
          <Link href="/projects">Projects</Link>
          <Link href="/portfolio">Portfolio</Link>
        </nav>
      </div>
    </header>
  );
}
