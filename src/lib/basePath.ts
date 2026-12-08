/**
 * The path the LMS is served under, e.g. "/lms" when it runs at www.citechlearninghub.com/lms.
 * Set NEXT_PUBLIC_BASE_PATH at build time; empty means the site root.
 *
 * Next.js adds it to <Link>, router.push and its own assets by itself. Use withBasePath for
 * everything else: window.location redirects, plain <img> tags, files in /public and
 * links that are copied or shared.
 */
export const BASE_PATH = (process.env.NEXT_PUBLIC_BASE_PATH || "").replace(/\/+$/, "");

export function withBasePath(path: string): string {
  if (!path.startsWith("/")) return path;
  return `${BASE_PATH}${path}`;
}

/** Address of the LMS home in this browser, e.g. https://www.citechlearninghub.com/lms */
export function lmsOrigin(): string {
  return typeof window !== "undefined" ? `${window.location.origin}${BASE_PATH}` : BASE_PATH;
}
