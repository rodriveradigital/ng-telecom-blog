// Gera a capa de marca (1200x675, JPG) de um post: fundo verde da NG, titulo com um termo em destaque,
// icone grande do tema, selo da categoria, logo e o arco amarelo.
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

// Icones em linha (viewBox 24). O primeiro cujo padrao aparecer no titulo vence.
const ICONES = [
  [/roteador|onu\b|modem|luzes/i, '<rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 16.5h.01M11 16.5h.01M15 16.5h.01M17 13V9"/><path d="M13.8 7.2a4.5 4.5 0 0 1 6.4 0M11.5 5a8 8 0 0 1 11 0"/>'],
  [/jogo|ping|lat[eê]ncia|gamer/i, '<path d="M6 7h12a4 4 0 0 1 4 4v3a3 3 0 0 1-5.5 1.700L15.500 14h-7l-1 1.700A3 3 0 0 1 2 14v-3a4 4 0 0 1 4-4z"/><path d="M7 9.500v3M5.500 11h3M15.500 10h.01M18 12h.01"/>'],
  [/v[ií]deo|chamada|reuni[aã]o|c[aâ]mera/i, '<rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10l6-3v10l-6-3"/>'],
  [/stream|\btv\b|filme|s[eé]rie/i, '<rect x="3" y="5" width="18" height="13" rx="2"/><path d="M10 9l5 2.500-5 2.500zM8 21h8"/>'],
  [/veloc|sim[eé]tric|upload|download|mega/i, '<path d="M4 17a9 9 0 1 1 16 0"/><path d="M12 14l4-5M12 14h.01M3 20h18"/>'],
  [/wi-?fi|sinal|c[oô]modo/i, '<path d="M12 19h.01M8.500 15.500a5 5 0 0 1 7 0M5.500 12.500a9 9 0 0 1 13 0M2.500 9.500a13.500 13.500 0 0 1 19 0"/>'],
  [/home office|trabalh|computador|notebook/i, '<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2 19h20"/>'],
  [/plano|pre[cç]o|contrat|escolh/i, '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8.500 8l1.500 1.500 3-3M8.500 15l1.500 1.500 3-3M15 9h1M15 16h1"/>'],
  [/londrina|mandaguari|regi[aã]o|cidade/i, '<circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.200-7-11a7 7 0 0 1 14 0c0 4.800-7 11-7 11z"/>'],
];
const ICONE_CATEGORIA = {
  'guias-praticos': '<path d="M9 17a6 6 0 1 1 6 0v1.500H9zM10 21h4"/>',
  'internet-na-regiao': ICONES[8][1],
  'planos-e-escolhas': ICONES[7][1],
  'trabalho-e-diversao': ICONES[6][1],
  'wi-fi-em-casa': ICONES[5][1],
};
// Um unico termo do titulo ganha cor: o que aparece primeiro.
const DESTAQUES = ['home office', 'videochamada', 'banda simétrica', 'fibra óptica', 'Wi-Fi', 'roteador', 'fibra', 'internet', 'upload', 'ping', 'streaming', 'velocidade', 'plano', 'Londrina', 'Mandaguari'];

function destacar(linha, termo) {
  const i = termo ? linha.toLowerCase().indexOf(termo.toLowerCase()) : -1;
  if (i < 0) return esc(linha);
  const fim = i + termo.length;
  return `${esc(linha.slice(0, i))}<tspan fill="#E8C52A">${esc(linha.slice(i, fim))}</tspan>${esc(linha.slice(fim))}`;
}

async function gerar(slug) {
  const texto = await readFile(`${raiz}src/content/posts/${slug}.md`, 'utf8');
  const fm = texto.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? '';
  const titulo = campo(fm, 'title');
  const categoria = NOMES[campo(fm, 'categoria')] ?? '';
  if (!titulo) throw new Error(`${slug}: sem title no frontmatter`);

  await mkdir(`${raiz}public/capas`, { recursive: true });
  const saida = `${raiz}public/capas/${slug}.jpg`;

  let linhas = quebrar(titulo, 24);
  let tamanho = 58;
  if (linhas.length > 4) {
    linhas = quebrar(titulo, 29);
    tamanho = 48;
  }
  linhas = linhas.slice(0, 5);
  const alturaLinha = Math.round(tamanho * 1.18);
  const yInicio = 372 - ((linhas.length - 1) * alturaLinha) / 2 + tamanho * 0.35;
  const termo = DESTAQUES.map((t) => [titulo.toLowerCase().indexOf(t.toLowerCase()), t])
    .filter(([i]) => i >= 0)
    .sort((x, y) => x[0] - y[0] || y[1].length - x[1].length)[0]?.[1];
  const tspans = linhas.map((l, i) => `<tspan x="80" y="${yInicio + i * alturaLinha}">${destacar(l, termo)}</tspan>`).join('');

  const desenho = ICONES.find(([re]) => re.test(titulo))?.[1] ?? ICONE_CATEGORIA[campo(fm, 'categoria')] ?? ICONES[5][1];
  const icone = (cor, largura, opacidade) =>
    `<g transform="translate(820 180) scale(12.5)" fill="none" stroke="${cor}" stroke-width="${largura}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacidade}">${desenho}</g>`;
  const larguraSelo = 44 + categoria.length * 13;
  const fonte = 'Arial, Liberation Sans, Helvetica, sans-serif';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#274B18"/><stop offset="1" stop-color="#132609"/></linearGradient>
      <radialGradient id="r"><stop offset="0" stop-color="#65B428" stop-opacity="0.45"/><stop offset="1" stop-color="#65B428" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="1200" height="675" fill="url(#g)"/>
    <circle cx="970" cy="330" r="300" fill="url(#r)"/>
    ${icone('#65B428', 2.2, 0.22)}
    ${icone('#FFFFFF', 0.9, 0.95)}
    <path d="M620 640 C 780 710 1040 690 1240 560" fill="none" stroke="#E8C52A" stroke-width="18" stroke-linecap="round"/>
    <rect x="80" y="150" width="${larguraSelo}" height="42" rx="21" fill="#65B428" fill-opacity="0.18" stroke="#65B428" stroke-opacity="0.6"/>
    <text x="102" y="178" font-family="${fonte}" font-weight="700" font-size="18" letter-spacing="2" fill="#8FD354">${esc(categoria.toUpperCase())}</text>
    <text font-family="${fonte}" font-weight="700" font-size="${tamanho}" fill="#FFFFFF">${tspans}</text>
    <text x="80" y="622" font-family="${fonte}" font-size="22" fill="#FFFFFF" fill-opacity="0.65">blog.ngtelecom.com.br</text>
  </svg>`;

  const logo = await sharp(`${raiz}public/logo-ng-branca.png`).resize({ width: 140 }).toBuffer();
  await sharp(Buffer.from(svg)).composite([{ input: logo, left: 80, top: 46 }]).jpeg({ quality: 88 }).toFile(saida);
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
