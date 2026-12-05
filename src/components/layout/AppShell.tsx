import { Header } from './Header';
import { Footer } from './Footer';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main"
        style={{ position: 'absolute', left: '-999px', top: 0 }}
        className="skip-link"
      >
        Lewati ke konten
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </>
  );
}
