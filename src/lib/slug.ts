/**
 * Kept free for the product's own addresses. The database refuses these too. `new`, `medicine-list` and `prices` are pages under /pharmacies and /admin.
 * The rest would look like ours in front of our domain, as in login.dawaready.com.
 */
export const RESERVED_SLUGS = new Set(
  `www app admin api localhost kashi-medicos new dawaready medicine-list prices
  dawa-ready account accounts assets autoconfig autodiscover billing blog cdn dashboard demo docs email ftp help imap login mail official
  payment payments pop secure security sign-in signin smtp staging static status support test verify webmail`.split(/\s+/)
);

export const toSlug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');
