// Root-relative asset paths from the content (e.g. "/diagrams/x.webp") resolved against the build's base,
// so the same content works on a server ("/") and in the single file opened from disk ("./").
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function asset(path: string): string {
  return path.startsWith('/') && !path.startsWith('//') ? `${base}${path}` : path;
}

/** True for links that leave the site or point at a file rather than a page. */
export function isExternal(href: string): boolean {
  return /^(https?:|mailto:|tel:)/.test(href) || /\.(pdf|webp|png|jpe?g|gif|svg|zip)$/i.test(href);
}
