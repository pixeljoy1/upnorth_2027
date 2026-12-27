import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { activities } from '../data/site';

/** Every page a search engine should know, in the order of the menu. Old addresses are left out: they forward by themselves. */
export const GET: APIRoute = async ({ site }) => {
  const journeys = await getCollection('journeys');
  const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
  const pages = ['', ...Object.values(activities).map((a) => `${a.slug}/`), ...journeys.map((j) => `${j.data.activity}/${j.id}/`), 'camps/', 'base-camp/', 'safety/', 'about/', 'plan/', 'reach/', 'terms/'];
  const urls = pages.map((p) => `  <url><loc>${new URL(base + p, site)}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, { headers: { 'content-type': 'application/xml' } });
};
