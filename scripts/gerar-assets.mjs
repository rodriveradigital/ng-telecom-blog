// Gera os assets derivados do logo da NG (rodar uma vez: node scripts/gerar-assets.mjs).
// Entradas em public/: logo-ng-branca-src.png, favicon-src.png, logo-ng-cor.png.
import sharp from 'sharp';
import { rename } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const pub = fileURLToPath(new URL('../public/', import.meta.url));

// Logo branco: recorta o espaco vazio e reduz.
const branca = await sharp(pub + 'logo-ng-branca-src.png').trim().toBuffer({ resolveWithObject: true });
console.log('logo branca (apos trim):', branca.info.width, 'x', branca.info.height);
await sharp(branca.data).resize({ width: 320 }).png().toFile(pub + 'logo-ng-branca.png');

// Favicons a partir do icone oficial de 192px.
await sharp(pub + 'favicon-src.png').resize(32, 32).png().toFile(pub + 'favicon-32.png');
await sharp(pub + 'favicon-src.png').resize(180, 180).png().toFile(pub + 'apple-touch-icon.png');
await sharp(pub + 'favicon-src.png').resize(48, 48).png().toFile(pub + 'favicon-48.png');
await rename(pub + 'favicon-48.png', pub + 'favicon.ico'); // PNG com extensao .ico: aceito pelos navegadores

// Imagem de compartilhamento padrao (1200x630) com a marca.
const logo = await sharp(pub + 'logo-ng-branca.png').resize({ width: 260 }).toBuffer();
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#274B18"/><stop offset="1" stop-color="#1D3911"/>
    </linearGradient>
    <radialGradient id="r" cx="0.9" cy="0" r="0.7">
      <stop offset="0" stop-color="#65B428" stop-opacity="0.35"/><stop offset="1" stop-color="#65B428" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#g)"/>
  <rect width="1200" height="630" fill="url(#r)"/>
  <path d="M600 520 C 760 640 1000 640 1240 500" fill="none" stroke="#E8C52A" stroke-width="22" stroke-linecap="round"/>
  <text x="80" y="330" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="76" fill="#FFFFFF">Conexão boa começa</text>
  <text x="80" y="420" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="76" fill="#FFFFFF">com informação.</text>
  <text x="80" y="490" font-family="Arial, Helvetica, sans-serif" font-size="32" fill="#65B428">Blog NG Telecom</text>
</svg>`;
await sharp(Buffer.from(svg)).composite([{ input: logo, left: 80, top: 70 }]).png().toFile(pub + 'og-padrao.png');
console.log('assets gerados');
