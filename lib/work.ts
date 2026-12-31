// The homes you can walk. All are our own concepts, drawn from public plans: add a client only with their yes. The tower and the villa layout have their own sections.
export type Project = { id: 'sky' | 'compact' | 'house'; name: string; size: string; image: string; ready: boolean };
export const PROJECTS: Project[] = [
  { id: 'sky', name: 'The large flat', size: '3 bedrooms', image: '/work/p-sky.jpg', ready: true },
  { id: 'house', name: 'The single house', size: '2 bedrooms', image: '/work/p-house.jpg', ready: true },
  { id: 'compact', name: 'The compact flat', size: '1 bedroom', image: '/work/p-compact.jpg', ready: true },
];
export const WHATSAPP = (text: string) => `https://wa.me/919997555360?text=${encodeURIComponent(text)}`;
/** False until its films are rendered and packed; the page then hides its card and Walk buttons. */
export const ready = (id: Project['id']) => PROJECTS.some((p) => p.id === id && p.ready);
