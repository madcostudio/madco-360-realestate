// The five projects on the page. All are our own concepts; the homes are drawn from public plans, Kadalu Heights is our own plan: add a client only with their yes.
export type Project = { id: 'tower' | 'sky' | 'compact' | 'villas' | 'house'; name: string; size: string; line: string; image: string; go: string; ready: boolean };
export const PROJECTS: Project[] = [
  { id: 'tower', name: 'Kadalu Heights', size: '18 floors, 4 flats on each', line: 'Live in 3D. Pick a floor, pick a flat, step inside and move the sun. For a launch, before the first pillar.', image: '/work/p-tower.jpg', go: 'Open the tower', ready: true },
  { id: 'sky', name: 'The large flat', size: '3 bedrooms and a long balcony', line: 'Green marble, walnut, and palms and the sea outside. Every room is walkable.', image: '/work/p-sky.jpg', go: 'Walk inside', ready: false },
  { id: 'compact', name: 'The compact flat', size: '1 bedroom', line: 'A small home that has to feel big. A buyer can check that alone, on their phone.', image: '/work/p-compact.jpg', go: 'Walk inside', ready: false },
  { id: 'villas', name: 'The villa layout', size: '22 homes, a pool and a clubhouse', line: 'For plots and gated layouts. The road plan is our own; each home is the house below.', image: '/work/p-villas.jpg', go: 'See the layout', ready: false },
  { id: 'house', name: 'The single house', size: '2 bedrooms, 84 m²', line: 'Watch the house rise from its plan, then walk every room.', image: '/work/porch.jpg', go: 'Walk the house', ready: false },
];
export const WHATSAPP = (text: string) => `https://wa.me/919997555360?text=${encodeURIComponent(text)}`;
/** False until its films are rendered and packed; the page then hides its card, section and Walk buttons. */
export const ready = (id: Project['id']) => PROJECTS.some((p) => p.id === id && p.ready);
