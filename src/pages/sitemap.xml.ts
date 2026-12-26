import type { APIRoute } from 'astro';
import { GUIA } from '../lib/informe.ts';

const comunidades = ['madrid', ...Object.keys(import.meta.glob('../data/comunidades/*.json')).map((r) => r.split('/').at(-1)!.slice(0, -5))];
const rutas = ['/', '/aviso/', '/comunidades/', '/correcciones/', ...Object.values(GUIA), '/otros-olvidos/', '/reglas/', ...comunidades.sort().map((c) => `/comunidades/${c}/`)];

export const GET: APIRoute = ({ site }) => new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${rutas.map((r) => `<url><loc>${new URL(r, site)}</loc></url>`).join('\n')}
</urlset>
`);
