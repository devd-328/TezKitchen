/** public/sw.js reads the same name. */
const CACHE = 'counter-page';

/** The scripts, styles and fonts that a page's HTML names. */
export const filesIn = (html: string) => [...new Set(html.match(/\/_next\/static\/[^"'\\\s<>]+/g))];

/**
 * Saves the counter page on this device, so it opens without internet. The files come from the HTML
 * itself, so the saved page and its files always belong to the same version of the app.
 */
export async function savePage() {
  await navigator.serviceWorker.register('/sw.js');
  const page = await fetch('/counter');
  // A redirect means the login has expired. Then the older copy stays.
  if (!page.ok || page.redirected) return;
  const files = filesIn(await page.clone().text());

  const cache = await caches.open(CACHE);
  const missing = [];
  for (const file of files) if (!(await cache.match(file))) missing.push(file);
  await cache.addAll(missing);
  // The page goes last, so a connection that drops halfway leaves the older copy working.
  await cache.put('/counter', page);
  const keep = new Set(['/counter', ...files]);
  for (const { url } of await cache.keys()) {
    const { pathname, search } = new URL(url);
    if (!keep.has(pathname + search)) await cache.delete(url);
  }
}

/** The saved page carries a person's name, so logging out removes it. */
export const forgetPage = () => globalThis.caches?.delete(CACHE);
