import type { APIRoute } from 'astro';
import { isLive } from '../data/site';

/** Previews carry a noindex tag on every page, which search engines must be able to read, so nothing is blocked here. */
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n${isLive ? `\nSitemap: ${new URL(`${import.meta.env.BASE_URL.replace(/\/?$/, '/')}sitemap.xml`, site)}\n` : ''}`, { headers: { 'content-type': 'text/plain' } });
