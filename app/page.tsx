import Link from 'next/link';
import { Balcony, Projects, Villas } from '@/components/pitch';
import { Opening } from '@/components/town';
import { WHATSAPP } from '@/lib/work';
import './pitch.css';

const PLAN = WHATSAPP('Hi MAD.Co, I have a floor plan. Can you make it walkable?');

const TODAY = [
  ['The family abroad', "They can't visit the plot. They get a PDF on WhatsApp and have to trust it."],
  ['The parents', "They can't read a floor plan. They ask if the bedroom fits a big bed."],
  ['Your sales team', 'They explain the same drawing on every call, and each buyer imagines a different flat.'],
];
const BUILD = [
  ['step-1', 'Your plan, on your plot', 'They see where it stands.'],
  ['step-2', 'Your building, outside', 'They find their own floor.'],
  ['step-3', 'Your flat, inside', 'They walk from room to room.'],
];
const PHONE = [
  ['Opens', 'One WhatsApp link. No app to install.'],
  ['Walks in', 'Room to room, at their own pace.'],
  ['Looks round', 'Every corner, the ceiling, the view outside.'],
  ['Checks', 'A small map shows where they are.'],
  ['Shares', 'The same link goes to the whole family.'],
];
const GET = [
  ['Phone walk-through link', 'Send it in the first reply, or open it on the TV in your sales office.'],
  ['QR code for the hoarding', 'People at the plot scan it and walk in.'],
  ['Tower with a floor picker', 'The buyer finds the exact flat.'],
  ['Free and sold list', 'One simple sheet your office can edit. The tower follows.'],
  ['Reel film, upright', '20 to 30 seconds, for Instagram and ads.'],
  ['Pool, court and garden', 'The whole place, not only the flat.'],
];
const KEEP = [
  ['A 3D video', 'Someone else decides where they look', 'They turn left when they want to'],
  ['Still pictures', 'They show the best corner', 'They can check every corner'],
  ['A brochure', 'The buyer imagines the size', 'They cross the room and feel it'],
  ['A sample flat', 'Needs a building and a visit', 'Needs a drawing and a phone'],
];
const NEED = [
  ['Floor plan', 'PDF or CAD, with sizes. A clear photo is enough to start talking.'],
  ['Heights', 'Ceiling, doors and windows.'],
  ['Finishes', 'Floor, kitchen and wall colours, or let us suggest.'],
  ['Outside', 'Front drawing and site plan, if you want the tower.'],
  ['One person', 'The one who can write “approved”.'],
  ['RERA number', 'It goes on everything we make for you.'],
];
const STEPS = [
  ['Send one floor plan', 'We read it and tell you what is missing. Your drawings stay yours.'],
  ['Get the cost and date in writing', "We don't guess a date before we see the drawing."],
  ['Approve the plain rooms', 'You check sizes, doors and windows before we make it look good.'],
  ['See it with light and finishes', 'Two rounds of changes are included.'],
  ['Get your link', 'With your RERA number and “Artist’s impression” on it.'],
];
const ASK = [
  ['Will the real flat look exactly the same?', "The sizes follow the drawing you approved. Light and furniture are an artist's impression, and we write that on it."],
  ['Who owns the drawings?', 'You do. They stay yours.'],
  ['Will you show my project to others?', 'Only if you say yes in writing.'],
  ['Have you done this for other builders?', "You'd be one of our first. Everything here is our own demo, not a client's project. Walk through it and judge the work."],
];
const Rows = ({ of }: { of: string[][] }) => <dl className="rows">{of.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>;

export default function Pitch() {
  return (
    <main className="pitch">
      <Opening plan={PLAN} />

      <section className="page light two">
        <div>
          <h2>This is all your buyer has today</h2>
          <Rows of={TODAY} />
          <p className="said">So the buyer says &ldquo;let me see it when it&apos;s ready&rdquo;.</p>
        </div>
        <img className="sheet" src="/work/plan-sky.svg" alt="A floor plan as black lines on paper" loading="lazy" />
      </section>

      <section className="page">
        <h2>Your drawing becomes the building</h2>
        <p className="lead">We build it in 3D from the drawing you approve. The walls and rooms follow your sizes.</p>
        <div className="three">{BUILD.map(([f, a, b]) => <figure key={f}><img src={`/work/${f}.webp`} alt="" width={1680} height={1050} loading="lazy" /><figcaption><b>{a}</b>{b}</figcaption></figure>)}</div>
      </section>

      <section className="over-photo" aria-label="What your buyer does on the phone">
        <Balcony />
        <div>
          <h2>What your buyer does on the phone</h2>
          <Rows of={PHONE} />
          <p className="note">Artist&apos;s impression of our own concept. Not for sale.</p>
        </div>
      </section>

      <section className="page projects" id="projects">
        <h2>Don&apos;t take our word. Walk one.</h2>
        <p className="lead">Each home started as a line drawing like the one on your desk.</p>
        <Projects plan={PLAN} />
      </section>

      <section id="villas" className="walk" aria-label="The villa layout: choose a villa"><Villas plan={PLAN} /></section>

      <section className="page">
        <h2>What lands in your hands</h2>
        <Rows of={GET} />
      </section>

      <section className="page light">
        <h2>Already have a 3D video? Keep it.</h2>
        <div className="scroll" tabIndex={0} role="region" aria-label="What walking adds"><table>
          <thead><tr><th>What buyers get now</th><th>What it does</th><th>What walking adds</th></tr></thead>
          <tbody>{KEEP.map(([a, b, c]) => <tr key={a}><th scope="row">{a}</th><td data-l="What it does">{b}</td><td data-l="What walking adds"><b>{c}</b></td></tr>)}</tbody>
        </table></div>
      </section>

      <section className="page">
        <h2>What we need from you</h2>
        <Rows of={NEED} />
      </section>

      <section className="page steps">
        <h2>How it goes</h2>
        <ol>{STEPS.map(([a, b]) => <li key={a}><h3>{a}</h3><p>{b}</p></li>)}</ol>
      </section>

      <section className="page light">
        <h2>Fair questions</h2>
        <dl className="qa">{ASK.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      </section>

      <section className="end">
        <h2>Send one floor plan</h2>
        <p>We&apos;ll reply with what we can build and what we need.</p>
        <a className="go" href={PLAN} target="_blank" rel="noopener">Send it on WhatsApp</a>
      </section>

      <footer>
        <p>MAD.Co Estates, by <a href="https://madco.in">MAD.Co Studio</a>, Mangaluru. WhatsApp <a href={PLAN}>99975 55360</a></p>
        <p>The buildings and homes here are artist&apos;s impressions, not projects for sale. Plans: Swiss Dwellings, Archilyse AG, CC BY 4.0, adapted. Car: Car Concept, © 2024 Darmstadt Graphics Group, CC BY 4.0, plate and badge removed.</p>
        <p><Link href="/privacy">Privacy</Link> <Link href="/terms">Terms</Link></p>
      </footer>
    </main>
  );
}
