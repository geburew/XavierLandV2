'use client';

import Link from 'next/link';
import { useEffect } from 'react';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Log server-side request ID / digest without exposing stack to user.
    console.error(error);
  }, [error]);

  return (
    <div className="page-pad container">
      <div className="empty" style={{ padding: '4rem 0' }}>
        <span className="cat" aria-hidden="true">
          ▩ Error
        </span>
        <h1 className="display">Terjadi kesalahan</h1>
        <p style={{ maxWidth: 480, margin: '0.6rem auto 0' }}>
          Ada masalah saat memuat halaman ini. Silakan coba lagi.
        </p>
        <div style={{ marginTop: '1.2rem', display: 'flex', gap: '0.6rem', justifyContent: 'center' }}>
          <button type="button" className="btn btn--primary" onClick={reset}>
            Coba lagi
          </button>
          <Link href="/" className="btn btn--ghost">
            Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
