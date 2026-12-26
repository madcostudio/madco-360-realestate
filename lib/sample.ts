/** Listings that only show how the site works. They are not real homes for sale. */
const SAMPLE_SLUGS = new Set([
  'luxury-2bhk-penthouse',
  'modern-3bhk-garden-villa',
  'seaside-duplex-suite',
  'azure-seafront-sky-villa',
  'kadri-presidential-penthouse',
  'surathkal-beachfront-villa',
]);

export function isSampleHome(property?: { slug?: string } | null): boolean {
  return Boolean(property?.slug && SAMPLE_SLUGS.has(property.slug));
}
