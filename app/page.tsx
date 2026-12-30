import Link from 'next/link';
import { BeforeAfter, House, Projects, Rise, Tower, Villas } from '@/components/pitch';
import { PROJECTS, WHATSAPP } from '@/lib/work';
import './pitch.css';

const PLAN = WHATSAPP('Hi MAD.Co, I have a floor plan. Can you make it walkable?');

const GET = [
  { title: 'A link they can walk', text: 'Opens on a phone. No app, no headset, nothing to install. Your sales team sends it on WhatsApp.', image: '/work/living.jpg', alt: 'Living room high in the tower, city lights outside' },
  { title: 'Every room, to your sizes', text: 'We build from the drawing, then check each room against it. Its size shows as you walk in.', image: '/work/bedroom.jpg', alt: 'Main bedroom with fluted headboard and warm lamps' },
  { title: 'Pictures for everything else', text: 'The same model gives you brochure stills, hoardings and a vertical film. One job, not four.', image: '/work/kitchen.jpg', alt: 'Kitchen with a green marble island and walnut cupboards' },
];

const DIFFERENT = [
  ['A 3D video', 'Someone else decides where you look.', 'You turn left when you want to turn left.'],
  ['Still renders', 'They show the best corner.', 'You can check every corner.'],
  ['A brochure', 'The buyer has to imagine the size.', 'They cross the room and feel it.'],
  ['A sample flat', 'It needs a building and a visit.', 'It needs a drawing and a phone.'],
];

const STEPS = [
  ['Send one floor plan', 'A PDF or a clear photo is enough to start. Your drawings stay yours.'],
  ['Approve it in writing', 'You sign off sizes, doors, windows and finishes before we make it look good.'],
  ['We build and light it', 'Two rounds of changes are included.'],
  ['You get one link', 'With your RERA number and “Artist’s impression” on it.'],
];

export default function Pitch() {
  return (
    <main className="pitch">
      <Rise plan={PLAN} />

      <section className="open">
        <h2>Your buyer can&apos;t read a floor plan. They can walk through a door.</h2>
        <p>You sell homes that don&apos;t exist yet. Today a family in Dubai gets a drawing and a promise. We turn that drawing into a place they can stand in.</p>
      </section>

      <section id="tower" className="walk" aria-label="Turn the tower and choose a flat">
        <Tower plan={PLAN} />
      </section>

      <section className="projects" id="projects">
        <h2>Real floor plans. Finished before they&apos;re built.</h2>
        <p className="lead">Each one started as a line drawing like the one you have on your desk.</p>
        <Projects plan={PLAN} />
      </section>

      {PROJECTS.some((p) => p.id === 'villas' && p.ready) && <section id="villas" className="walk" aria-label="Turn the villa layout and choose a villa"><Villas plan={PLAN} /></section>}

      <section id="walk" className="walk" aria-label="Walk through the demo house"><House /></section>

      <section className="wide"><BeforeAfter /><p className="cap">One plot, one drawing, one evening. Drag it.</p></section>

      <section className="get">
        <h2>One floor plan in. All of this out.</h2>
        {GET.map((g) => (
          <article key={g.title}>
            <img src={g.image} alt={g.alt} width={2000} height={1240} loading="lazy" />
            <div><h3>{g.title}</h3><p>{g.text}</p></div>
          </article>
        ))}
      </section>

      <section className="diff">
        <h2>Already have a 3D video? Keep it.</h2>
        <p className="lead">A video shows your building. This lets a buyer choose where to go in it.</p>
        <table>
          <thead><tr><th scope="col">What buyers get now</th><th scope="col">What it does</th><th scope="col">What walking adds</th></tr></thead>
          <tbody>{DIFFERENT.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td>{b}</td><td>{c}</td></tr>)}</tbody>
        </table>
      </section>

      <section className="steps">
        <h2>How it goes</h2>
        <ol>{STEPS.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</ol>
      </section>

      <section className="next">
        <div><h2>Next, a headset</h2><p>The house is built at real size, so the step after the phone is standing inside it in VR at your sales office. That is our second phase. It isn&apos;t ready, so we don&apos;t sell it yet.</p></div>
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
