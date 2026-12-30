import Link from 'next/link';
import { House, Opening, Projects, Rise, Tower, Villas } from '@/components/pitch';
import { PROJECTS, WHATSAPP } from '@/lib/work';
import './pitch.css';

const PLAN = WHATSAPP('Hi MAD.Co, I have a floor plan. Can you make it walkable?');

const STEPS = [
  ['Send one floor plan', 'A PDF or a clear photo is enough to start. Your drawings stay yours.'],
  ['Approve it in writing', 'You sign off sizes, doors, windows and finishes before we make it look good.'],
  ['We build and light it', 'Two rounds of changes are included.'],
  ['You get one link', 'With your RERA number and “Artist’s impression” on it.'],
];

export default function Pitch() {
  return (
    <main className="pitch">
      <Opening plan={PLAN} />
      <Rise plan={PLAN} />

      <section className="open">
        <h2>Your buyer can&apos;t read a floor plan. They can walk through a door.</h2>
        <p>You sell homes from a drawing. Today a family in Dubai gets a drawing and a promise. We turn that drawing into a place they can stand in.</p>
      </section>

      <section id="tower" className="walk" aria-label="Turn the tower and choose a flat">
        <Tower plan={PLAN} />
      </section>

      <section className="projects" id="projects">
        <h2>Real floor plans. Now you can walk them.</h2>
        <p className="lead">Each one started as a line drawing like the one you have on your desk.</p>
        <Projects plan={PLAN} />
      </section>

      {PROJECTS.some((p) => p.id === 'villas' && p.ready) && <section id="villas" className="walk" aria-label="Turn the villa layout and choose a villa"><Villas plan={PLAN} /></section>}

      <section id="walk" className="walk" aria-label="Walk through the demo house"><House /></section>

      <section className="steps">
        <h2>How it goes</h2>
        <ol>{STEPS.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</ol>
      </section>

      <section className="end">
        <h2>Got a drawing?</h2>
        <p>Send one floor plan. We&apos;ll reply with what we can build and what it costs.</p>
        <a className="go" href={PLAN} target="_blank" rel="noopener">Send your floor plan</a>
      </section>

      <footer>
        <p>MAD.Co Estates, by <a href="https://madco.in">MAD.Co Studio</a>, Mangaluru. WhatsApp <a href={PLAN}>99975 55360</a></p>
        <p>The buildings and homes here are artist&apos;s impressions, not projects for sale. Plans: Swiss Dwellings, Archilyse AG, CC BY 4.0, adapted.</p>
        <p><Link href="/privacy">Privacy</Link> <Link href="/terms">Terms</Link></p>
      </footer>
    </main>
  );
}
