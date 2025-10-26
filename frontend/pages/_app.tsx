import type { AppProps } from 'next/app';
import '../styles.css';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  const { pathname } = useRouter();
  const active = pathname === href;
  return (
    <Link
      href={href}
      className={
        'btn-ghost' +
        (active ? ' underline' : '')
      }
      style={{ padding: '.45rem .75rem', borderRadius: 6, fontSize: '.8rem' }}
    >
      {children}
    </Link>
  );
}

function Layout({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: '#ffffff', borderBottom: '1px solid #e2e8f0' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', paddingTop: '.9rem', paddingBottom: '.9rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '.75rem', fontWeight: 600, fontSize: '1rem' }}>
            <span style={{ display: 'inline-flex', width: 30, height: 30, background: '#1d8df5', color: '#fff', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 700, borderRadius: 8 }}>WR</span>
            Webhook Relay
          </div>
          <nav style={{ display: 'flex', gap: '.5rem', flexWrap: 'wrap' }}>
            <NavLink href="/">Dashboard</NavLink>
            <NavLink href="/subscriptions">Subscriptions</NavLink>
            <NavLink href="/events">Events</NavLink>
            <NavLink href="/delivery-logs">Delivery Logs</NavLink>
          </nav>
        </div>
      </header>
      <main className="container" style={{ flex: 1, paddingTop: '1.5rem', paddingBottom: '2.5rem' }}>{children}</main>
      <footer style={{ fontSize: '11px', padding: '1rem 0', background: '#fff', borderTop: '1px solid #e2e8f0' }}>
        <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
          <span>&copy; {new Date().getFullYear()} Webhook Relay Demo</span>
          <span style={{ color: '#64748b' }}>Status: {mounted ? 'loaded' : 'mounting'} </span>
        </div>
      </footer>
    </div>
  );
}

export default function App({ Component, pageProps }: AppProps) {
  return (
    <Layout>
      <Component {...pageProps} />
    </Layout>
  );
}
