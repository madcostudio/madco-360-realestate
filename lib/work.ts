// The five projects on the page. All are our own concepts drawn from public plans: add a client only with their yes.
export type Project = { id: 'tower' | 'sky' | 'compact' | 'villas' | 'house'; name: string; size: string; line: string; image: string; go: string; ready: boolean };
export const PROJECTS: Project[] = [
  { id: 'tower', name: 'The tower', size: '12 floors, 4 flats on each', line: 'Turn it by day or in the evening, pick a floor, tap a flat. For a launch, before the first pillar.', image: '/work/p-tower.jpg', go: 'Turn the tower', ready: true },
  { id: 'sky', name: 'The large flat', size: '3 bedrooms, inside the tower', line: 'Green marble, walnut and a long balcony with the city below. Every room is walkable.', image: '/work/p-sky.jpg', go: 'Walk inside', ready: false },
  { id: 'compact', name: 'The compact flat', size: '1 bedroom', line: 'A small home that has to feel big. A buyer can check that alone, on their phone.', image: '/work/p-compact.jpg', go: 'Walk inside', ready: false },
  { id: 'villas', name: 'The villa layout', size: '22 homes, a pool and a clubhouse', line: 'For plots and gated layouts. The road plan is our own; each home is the house below.', image: '/work/p-villas.jpg', go: 'See the layout', ready: false },
  { id: 'house', name: 'The single house', size: '2 bedrooms, 84 m²', line: 'Stand on the empty plot and watch the house rise from its plan.', image: '/work/porch.jpg', go: 'Walk the house', ready: true },
];
export const WHATSAPP = (text: string) => `https://wa.me/919997555360?text=${encodeURIComponent(text)}`;
