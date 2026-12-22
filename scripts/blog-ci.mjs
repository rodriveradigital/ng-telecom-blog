// Passos fixos da publicacao automatica do blog da NG no GitHub Actions (.github/workflows/blog-3-por-semana.yml).
// O Claude so escreve o texto do post; tudo que mexe em chave, deploy, commit e Hub passa por aqui e pelo workflow.
// Projeto exclusivo da NG. Sem dependencias: roda com o Node do proprio runner.
//
// Uso:
//   node scripts/blog-ci.mjs estado             data de hoje (Sao Paulo) e se ja existe post publicado hoje
//   node scripts/blog-ci.mjs alterados          lista o que mudou, barra arquivo fora do esperado e monta o commit
//   node scripts/blog-ci.mjs verificar <slug>   confere a pagina no ar (200), o RSS e o noindex
//
// Variaveis: GITHUB_OUTPUT, PRECISA_NOVO=true (exige post novo do Claude),
// NG_BLOG_INDEXAR=1 (a pagina no ar nao pode ter noindex), BLOG_TMP (pasta temporaria; padrao /tmp).
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const BLOG = 'src/content/posts';
const SITE = 'https://blog.ngtelecom.com.br';
const TMP = process.env.BLOG_TMP || '/tmp';

const hoje = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());

function saida(chave, valor) {
  const linha = `${chave}=${valor}`;
  console.log(linha);
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, linha + '\n');
}

function lerPost(arquivo) {
  const t = fs.readFileSync(arquivo, 'utf8').replace(/\r/g, '');
  const fm = (t.match(/^---\n([\s\S]*?)\n---/) || [, ''])[1];
  const pega = (k) => {
    const m = fm.match(new RegExp(`^${k}:\\s*(.+)$`, 'm'));
    return m ? m[1].trim().replace(/^['"]|['"]$/g, '') : '';
  };
  return {
    arquivo: arquivo.replace(/\\/g, '/'),
    slug: path.basename(arquivo).replace(/\.md$/, ''),
    titulo: pega('title'),
    data: pega('date').slice(0, 10),
    categoria: pega('categoria'),
    status: pega('status'),
  };
}

const todosOsPosts = () =>
  fs.readdirSync(BLOG).filter((f) => f.endsWith('.md')).map((f) => lerPost(path.join(BLOG, f)));

function estado() {
  const h = hoje();
  const posts = todosOsPosts();
  saida('hoje', h);
  saida('existe_hoje', posts.some((p) => p.status === 'publicado' && p.data === h));
}

const PERMITIDO = [
  /^src\/content\/posts\/[^/]+\.md$/,
  /^public\/capas\/[^/]+\.jpg$/,
  /^pauta\/(pauta|fotos)\.json$/,
];

function mudancas() {
  const bruto = execSync('git status --porcelain --untracked-files=all', { encoding: 'utf8' });
  return bruto
    .split('\n')
    .filter(Boolean)
    .map((l) => l.slice(3).replace(/^"|"$/g, ''));
}

function alterados() {
  const arquivos = mudancas();
  const fora = arquivos.filter((a) => !PERMITIDO.some((re) => re.test(a)));
  if (fora.length) {
    console.error('Arquivos alterados fora do esperado (a execucao para aqui):\n  ' + fora.join('\n  '));
    process.exit(1);
  }
  const posts = arquivos
    .filter((a) => /^src\/content\/posts\/[^/]+\.md$/.test(a))
    .map(lerPost)
    .filter((p) => p.status === 'publicado');
  if (process.env.PRECISA_NOVO === 'true' && posts.length === 0) {
    console.error('O Claude nao deixou nenhum post novo com status publicado. Nada foi publicado.');
    process.exit(1);
  }
  const fora_data = posts.filter((p) => p.data !== hoje());
  if (fora_data.length) {
    console.error(`Post com data diferente de hoje (${hoje()}): ${fora_data.map((p) => p.slug).join(', ')}`);
    process.exit(1);
  }
  saida('ha_post', posts.length > 0);
  saida('slugs', posts.map((p) => p.slug).join(','));
  saida('titulos', posts.map((p) => p.titulo).join(' | '));
  if (posts.length) {
    const titulo =
      posts.length === 1
        ? `Publica post: ${posts[0].titulo}`
        : `Publica ${posts.length} posts: ${posts.map((p) => p.titulo).join('; ')}`;
    fs.writeFileSync(
      path.join(TMP, 'commit-msg.txt'),
      `${titulo}\n\nPublicado pela rotina do GitHub Actions (blog 3 por semana): texto escrito pelo Claude, validado com as regras de estilo do projeto, publicado no Cloudflare Pages e conferido no ar.\n\nCo-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>\n`,
    );
    fs.writeFileSync(path.join(TMP, 'caminhos.txt'), arquivos.join('\n') + '\n');
  }
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function verificar(slug) {
  const p = todosOsPosts().find((x) => x.slug === slug);
  if (!p) throw new Error(`Post ${slug} nao encontrado em ${BLOG}`);
  const url = `${SITE}/${p.categoria}/${slug}/`;
  let html = '';
  let ok = false;
  for (let i = 1; i <= 12 && !ok; i++) {
    const r = await fetch(`${url}?ci=${Date.now()}`).catch(() => null);
    if (r && r.status === 200) {
      html = await r.text();
      ok = true;
    } else {
      console.log(`Tentativa ${i}: ${r ? r.status : 'sem resposta'}, aguardando 10 s`);
      await esperar(10000);
    }
  }
  if (!ok) throw new Error(`${url} nao respondeu 200`);
  console.log(`200 em ${url}`);

  let noRss = false;
  for (let i = 1; i <= 6 && !noRss; i++) {
    const rss = await fetch(`${SITE}/rss.xml?ci=${Date.now()}`).then((r) => r.text()).catch(() => '');
    noRss = rss.includes(`/${slug}/`);
    if (!noRss) await esperar(10000);
  }
  if (!noRss) throw new Error(`${slug} nao apareceu no rss.xml`);
  console.log('Item presente no rss.xml');

  const noindex = /<meta name="robots" content="[^"]*noindex/i.test(html);
  if (process.env.NG_BLOG_INDEXAR === '1' && noindex) throw new Error('A pagina no ar esta com noindex, mas a indexacao esta ligada');
  if (process.env.NG_BLOG_INDEXAR !== '1' && !noindex) throw new Error('A pagina no ar nao esta com noindex, mas a indexacao esta desligada');
  console.log(noindex ? 'noindex ok (indexacao ainda desligada)' : 'indexavel ok');
  saida('url', url);
  fs.appendFileSync(path.join(TMP, 'urls.txt'), url + '\n');
}

const [, , cmd, ...args] = process.argv;
const comandos = { estado, alterados, verificar: () => verificar(args[0]) };
if (!comandos[cmd]) {
  console.error('Comando desconhecido. Use: estado | alterados | verificar <slug>');
  process.exit(2);
}
try {
  await comandos[cmd]();
} catch (e) {
  console.error('ERRO:', e.message);
  process.exit(1);
}
