// Gera a capa de marca (1200x675, JPG) de um post: fundo verde escuro da NG, arco da marca, categoria e titulo.
//   node scripts/gen-capa.mjs --slug=<slug>     uma capa (em public/capas/<slug>.jpg)
//   node scripts/gen-capa.mjs --faltando        todas as que faltam (posts que nao sao de exemplo)
// No runner do GitHub Actions instale fonts-liberation2; no Windows usa Arial.
import sharp from 'sharp';
import { readdir, readFile, mkdir, access } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('../', import.meta.url));
const NOMES = {
  'guias-praticos': 'Guias práticos',
  'internet-na-regiao': 'Internet na região',
  'planos-e-escolhas': 'Planos e escolhas',
  'trabalho-e-diversao': 'Trabalho e diversão',
  'wi-fi-em-casa': 'Wi-Fi em casa',
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function quebrar(texto, max) {
  const linhas = [];
  let atual = '';
  for (const palavra of texto.split(/\s+/)) {
    if ((atual + ' ' + palavra).trim().length > max && atual) {
      linhas.push(atual);
      atual = palavra;
    } else atual = (atual + ' ' + palavra).trim();
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function campo(fm, k) {
  const r = fm.match(new RegExp(`^${k}:\\s*(.+)$`, 'm'));
  return r ? r[1].trim().replace(/^["']|["']$/g, '') : '';
}

async function gerar(slug) {
  const texto = await readFile(`${raiz}src/content/posts/${slug}.md`, 'utf8');
  const fm = texto.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const titulo = campo(fm, 'title');
  const categoria = NOMES[campo(fm, 'categoria')] ?? '';
  if (!titulo) throw new Error(`${slug}: sem title no frontmatter`);

  let linhas = quebrar(titulo, 26);
  let tamanho = 70;
  if (linhas.length > 3) {
    linhas = quebrar(titulo, 32);
    tamanho = 58;
  }
  if (linhas.length > 4) {
    linhas = linhas.slice(0, 4);
    tamanho = 52;
  }
  const alturaLinha = Math.round(tamanho * 1.18);
  const yInicio = 345 - ((linhas.length - 1) * alturaLinha) / 2 + 60;
  const tspans = linhas
    .map((l, i) => `<tspan x="80" y="${yInicio + i * alturaLinha}">${esc(l)}</tspan>`)
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#274B18"/><stop offset="1" stop-color="#1D3911"/></linearGradient>
      <radialGradient id="r" cx="0.92" cy="0" r="0.75"><stop offset="0" stop-color="#65B428" stop-opacity="0.38"/><stop offset="1" stop-color="#65B428" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1200" height="675" fill="url(#g)"/><rect width="1200" height="675" fill="url(#r)"/>
    <path d="M520 585 C 700 705 980 700 1260 540" fill="none" stroke="#65B428" stroke-width="22" stroke-linecap="round" opacity="0.9"/>
    <text x="80" y="228" font-family="Arial, Liberation Sans, Helvetica, sans-serif" font-weight="700" font-size="26" letter-spacing="3" fill="#65B428">${esc(categoria.toUpperCase())}</text>
    <text font-family="Arial, Liberation Sans, Helvetica, sans-serif" font-weight="700" font-size="${tamanho}" fill="#FFFFFF">${tspans}</text>
  </svg>`;

  const logo = await sharp(`${raiz}public/logo-ng-branca.png`).resize({ width: 150 }).toBuffer();
  await mkdir(`${raiz}public/capas`, { recursive: true });
  const saida = `${raiz}public/capas/${slug}.jpg`;
  await sharp(Buffer.from(svg)).composite([{ input: logo, left: 80, top: 60 }]).jpeg({ quality: 86 }).toFile(saida);
  console.log(`capa gerada: public/capas/${slug}.jpg`);
}

const existe = (p) => access(p).then(() => true, () => false);
const arg = process.argv.slice(2);
const slug = arg.find((a) => a.startsWith('--slug='))?.slice(7);
if (slug) await gerar(slug);
else if (arg.includes('--faltando')) {
  for (const f of (await readdir(`${raiz}src/content/posts`)).filter((x) => x.endsWith('.md'))) {
    const s = f.replace(/\.md$/, '');
    const fm = (await readFile(`${raiz}src/content/posts/${f}`, 'utf8')).match(/^status:\s*(.+)$/m)?.[1]?.trim();
    if (fm === 'exemplo') continue;
    if (!(await existe(`${raiz}public/capas/${s}.jpg`))) await gerar(s);
  }
} else {
  console.error('Use --slug=<slug> ou --faltando');
  process.exit(2);
}
