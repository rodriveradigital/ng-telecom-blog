// Avisa o Bing (e os buscadores que usam IndexNow) das paginas novas ou alteradas depois do deploy.
// O Google nao usa IndexNow: para ele valem o sitemap e os links internos.
// So envia quando NG_BLOG_INDEXAR=1. So envia o que mudou desde o ultimo envio (.indexnow-hashes.json,
// guardado no cache do workflow). Nunca derruba o deploy: qualquer erro vira aviso e sai com codigo 0.
//   node scripts/indexnow.mjs          envia o que mudou
//   node scripts/indexnow.mjs --dry    mostra o que enviaria
//   node scripts/indexnow.mjs --all    reenvia tudo
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const HOST = 'blog.ngtelecom.com.br';
const DIST = path.resolve('dist');
const MANIFESTO = path.resolve('.indexnow-hashes.json');
const dry = process.argv.includes('--dry');
const tudo = process.argv.includes('--all');

function chave() {
  const f = fs.readdirSync(path.resolve('public')).find((n) => /^[0-9a-f]{32}\.txt$/.test(n));
  return f ? f.replace('.txt', '') : null;
}

function urlsDoSitemap() {
  const arq = path.join(DIST, 'sitemap-0.xml');
  if (!fs.existsSync(arq)) throw new Error('sitemap-0.xml nao encontrado em dist (rode o build antes)');
  return [...fs.readFileSync(arq, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}

function impressao(url) {
  const { pathname } = new URL(url);
  const arq = [path.join(DIST, pathname, 'index.html'), path.join(DIST, pathname)].find(
    (c) => fs.existsSync(c) && fs.statSync(c).isFile(),
  );
  if (!arq) return 'sem-arquivo';
  const html = fs.readFileSync(arq, 'utf8');
  const texto = html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return crypto.createHash('sha1').update(texto).digest('hex');
}

async function main() {
  if (process.env.NG_BLOG_INDEXAR !== '1') {
    console.log('IndexNow: indexacao desligada (NG_BLOG_INDEXAR != 1), nada enviado.');
    return;
  }
  const k = chave();
  if (!k) throw new Error('arquivo de chave <32 hex>.txt nao encontrado em public/');
  const manifesto = !tudo && fs.existsSync(MANIFESTO) ? JSON.parse(fs.readFileSync(MANIFESTO, 'utf8')) : {};
  const atual = {};
  const mudadas = [];
  for (const url of urlsDoSitemap()) {
    atual[url] = impressao(url);
    if (manifesto[url] !== atual[url]) mudadas.push(url);
  }
  console.log(`IndexNow: ${mudadas.length} URL(s) novas ou alteradas`);
  mudadas.forEach((u) => console.log('  ' + u));
  if (dry || mudadas.length === 0) return;
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key: k, keyLocation: `https://${HOST}/${k}.txt`, urlList: mudadas }),
  });
  console.log('IndexNow:', res.status);
  if (res.ok || res.status === 202) fs.writeFileSync(MANIFESTO, JSON.stringify(atual, null, 1));
}

main().catch((e) => console.warn('IndexNow: aviso:', e.message));
