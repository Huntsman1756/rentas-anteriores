import { defineConfig } from 'astro/config';

// El dominio de la web. Si cambia, cámbialo también en deploy/compose.production.yml.
export default defineConfig({
  site: 'https://rentas.h1756.es',
  // Ningún script dentro del HTML, por pequeño que sea: la política de seguridad los bloquea.
  vite: { build: { assetsInlineLimit: 0 } },
});
