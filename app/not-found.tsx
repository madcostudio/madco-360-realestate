import Link from 'next/link';
import './pitch.css';

export default function NotFound() {
  return (
    <main className="pitch">
      <section className="end" style={{ minHeight: '100svh', alignContent: 'end' }}>
        <h1 className="sr">Page not found</h1>
        <h2>Nobody built this one</h2>
        <p>That page is gone. The house is still standing.</p>
        <Link className="go" href="/">Walk through it</Link>
      </section>
    </main>
  );
}
