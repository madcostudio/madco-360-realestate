import Link from 'next/link';
import { Homes, Villas } from '@/components/pitch';
import { Opening } from '@/components/town';
import { WHATSAPP } from '@/lib/work';
import './pitch.css';

const PLAN = WHATSAPP('Hi MAD.Co, I have a floor plan. Can you make it walkable?');

export default function Page() {
  return (
    <main className="pitch">
      <Opening plan={PLAN} />

      <section className="homes" id="projects">
        <h2>Step inside a home</h2>
        <Homes plan={PLAN} />
      </section>

      <section id="villas" className="walk" aria-label="A villa layout: choose a villa"><Villas plan={PLAN} /></section>

      <section className="end">
        <h2>Have a floor plan?</h2>
        <p>Send it to us. We&apos;ll tell you what we can build from it.</p>
        <a className="go red" href={PLAN} target="_blank" rel="noopener">Send it on WhatsApp</a>
      </section>

      <footer>
        <p>MAD.Co Estates, by <a href="https://madco.in">MAD.Co Studio</a>, Mangaluru. WhatsApp <a href={PLAN}>99975 55360</a></p>
        <p>The buildings and homes here are artist&apos;s impressions, not projects for sale. Plans: Swiss Dwellings, Archilyse AG, CC BY 4.0, adapted. Car: Car Concept, © 2024 Darmstadt Graphics Group, CC BY 4.0, plate and badge removed.</p>
        <p><Link href="/privacy">Privacy</Link> <Link href="/terms">Terms</Link></p>
      </footer>
    </main>
  );
}
