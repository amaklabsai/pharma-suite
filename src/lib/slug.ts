/** Kept free for the product's own addresses. The database refuses these too, except `new`, which is /admin/new. */
export const RESERVED_SLUGS = new Set(['www', 'app', 'admin', 'api', 'localhost', 'kashi-medicos', 'new']);

export const toSlug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');
