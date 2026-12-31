// The homes you can walk. All are our own concepts, drawn from public plans: add a client only with their yes. The tower and the villa layout have their own sections.
export type Project = { id: 'sky' | 'compact' | 'house'; name: string; size: string; line: string; image: string; go: string; ready: boolean };
export const PROJECTS: Project[] = [
  { id: 'sky', name: 'The large flat', size: '3 bedrooms and a long balcony', line: 'Green marble, walnut, and palms and the sea outside. Every room is walkable.', image: '/work/p-sky.jpg', go: 'Walk inside', ready: true },
  { id: 'house', name: 'The single house', size: '2 bedrooms, 84 m²', line: 'Come in through the front door and look round every room.', image: '/work/p-house.jpg', go: 'Walk the house', ready: true },
  { id: 'compact', name: 'The compact flat', size: '1 bedroom', line: 'A small home that has to feel big. A buyer can check that alone, on their phone.', image: '/work/p-compact.jpg', go: 'Walk inside', ready: false },
];
export const WHATSAPP = (text: string) => `https://wa.me/919997555360?text=${encodeURIComponent(text)}`;
/** False until its films are rendered and packed; the page then hides its card and Walk buttons. */
export const ready = (id: Project['id']) => PROJECTS.some((p) => p.id === id && p.ready);
