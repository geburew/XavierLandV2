import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page-pad container">
      <div className="empty" style={{ padding: '4rem 0' }}>
        <span className="cat" aria-hidden="true">
          ▩ 404
        </span>
        <h1 className="display">Halaman tidak ditemukan</h1>
        <p style={{ maxWidth: 480, margin: '0.6rem auto 0' }}>
          URL yang Anda tuju tidak tersedia di XavierLand. Periksa kembali alamat atau kembali ke
          katalog tools.
        </p>
        <div style={{ marginTop: '1.2rem', display: 'flex', gap: '0.6rem', justifyContent: 'center' }}>
          <Link href="/" className="btn btn--primary">
            Beranda
          </Link>
          <Link href="/projects" className="btn btn--ghost">
            Katalog tools
          </Link>
        </div>
      </div>
    </div>
  );
}
