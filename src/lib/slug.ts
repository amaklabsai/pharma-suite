/** Kept free for the product's own addresses. The database refuses these too. `new` is /pharmacies/new and /admin/new. */
export const RESERVED_SLUGS = new Set(['www', 'app', 'admin', 'api', 'localhost', 'kashi-medicos', 'new', 'dawaready']);

export const toSlug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');
