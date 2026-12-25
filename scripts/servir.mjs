// Sirve la web ya compilada (dist/) en este equipo, sin dependencias: node scripts/servir.mjs
import http from 'node:http';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../dist', import.meta.url));
const PUERTO = Number(process.env.PUERTO ?? 4377);
// La misma política de seguridad que en producción, para que un bloqueo se vea aquí.
const CSP = readFileSync(new URL('../deploy/Caddyfile', import.meta.url), 'utf8').match(/Content-Security-Policy "([^"]+)"/)[1];
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };

const servidor = http.createServer(async (req, res) => {
  try {
    let ruta = decodeURIComponent(new URL(req.url, 'http://local').pathname);
    if (ruta.endsWith('/')) ruta += 'index.html';
    const archivo = resolve(RAIZ, `.${ruta}`);
    if (!archivo.startsWith(RAIZ + sep)) throw new Error('fuera de dist');
    const cuerpo = await readFile(archivo);
    res.writeHead(200, { 'content-type': TIPOS[extname(archivo)] ?? 'application/octet-stream', 'cache-control': 'no-store', 'content-security-policy': CSP }).end(cuerpo);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('No encontrado');
  }
});
servidor.on('error', (e) => {
  console.error(e.code === 'EADDRINUSE' ? `El puerto ${PUERTO} ya está ocupado: puede que la web ya esté abierta.` : e.message);
  process.exitCode = 1;
});
servidor.listen(PUERTO, '127.0.0.1', () => console.log(`Abre http://127.0.0.1:${PUERTO}`));
