// Dibuja public/compartir.png, la imagen que sale al compartir el enlace. Hay que repetirla al cambiar de años.
// Uso: node scripts/compartir.mjs
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ANIOS = [[2025, '#d3d5ea'], [2024, '#b5dcf7'], [2023, '#ffe27a'], [2022, '#ffb3c7']];
const CHROME = [process.env.CHROME, '/usr/bin/google-chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((x) => x && existsSync(x));
if (!CHROME) { console.error('No encuentro Chrome: indica su ruta en la variable CHROME.'); process.exit(1); }

const letra = readFileSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2').toString('base64');
const hojas = ANIOS.map(([a, color], i) => `<li style="background:${color};left:${150 - i * 42}px;top:${i * 92}px;transform:rotate(${[2.2, 0.9, -0.6, -1.8][i]}deg)">Renta ${a}</li>`).join('');
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:A;src:url(data:font/woff2;base64,${letra}) format('woff2');font-weight:100 900;font-stretch:62% 125%}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;background:#262a83;color:#fff;font-family:A;position:relative}
h1{position:absolute;left:70px;top:88px;width:640px;font-size:84px;line-height:1;font-weight:750;font-stretch:88%;letter-spacing:-.015em}
p{position:absolute;left:70px;top:395px;width:560px;font-size:33px;line-height:1.35}
b{position:absolute;left:70px;bottom:58px;font-size:31px;font-weight:650;color:#ffb3c7}
ul{position:absolute;left:690px;top:112px;list-style:none;padding:0}
li{position:absolute;width:320px;height:600px;padding:22px 28px;color:#15173f;font-size:42px;font-weight:750;font-stretch:88%;border-radius:5px 5px 0 0;box-shadow:0 -10px 28px rgba(10,11,45,.32)}
</style><h1>¿Olvidaste deducciones en la Renta?</h1><p>Mira qué pudiste dejarte de 2022 a 2025 y si aún puedes pedirlo.</p><b>rentas.h1756.es</b><ul>${hojas}</ul>`;

const dir = mkdtempSync(join(tmpdir(), 'compartir-'));
const pagina = join(dir, 'imagen.html');
writeFileSync(pagina, html);
const salida = resolve('public/compartir.png');
execFileSync(CHROME, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', `--user-data-dir=${join(dir, 'perfil')}`, '--virtual-time-budget=2000', `--screenshot=${salida}`, pathToFileURL(pagina).href], { stdio: 'ignore', timeout: 30000 });
const png = readFileSync(salida);
console.log(`public/compartir.png: ${png.readUInt32BE(16)}×${png.readUInt32BE(20)}, ${Math.round(png.length / 1024)} KB`);
