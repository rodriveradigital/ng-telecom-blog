// Validador de SEO e de regras de marca da NG. Uso:
//   node scripts/validar-post.mjs             (todos os posts)
//   node scripts/validar-post.mjs <slug>      (um post)
// Sai com codigo 1 se houver ERRO. Avisos nao bloqueiam, mas devem ser lidos na aprovacao.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('../src/content/posts/', import.meta.url));
const FRASES_PROIBIDAS = [
  'vamos mergulhar', 'mergulhe fundo', 'no mundo de hoje', 'no cenário atual', 'no panorama atual',
  'é importante notar', 'é importante destacar', 'é importante ressaltar', 'vale destacar', 'vale ressaltar',
  'em suma', 'em última análise', 'em síntese', 'em essência', 'navegar pelos desafios', 'navegar nesse cenário',
  'elevar seu nível', 'desbloquear o potencial', 'ecossistema digital', 'experiência única', 'soluções inovadoras',
  'estratégias robustas', 'robustamente', 'intricado', 'tessitura', 'endossar', 'decifrar', 'alavancar', 'delinear',
];
const CATEGORIAS = ['guias-praticos', 'internet-na-regiao', 'planos-e-escolhas', 'trabalho-e-diversao', 'wi-fi-em-casa'];

export function lerPost(texto) {
  const m = texto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!m) return null;
  const [, fm, corpo] = m;
  const campo = (k) => {
    const r = fm.match(new RegExp(`^${k}:\\s*(.+)$`, 'm'));
    return r ? r[1].trim().replace(/^["']|["']$/g, '') : '';
  };
  return {
    fm,
    corpo,
    title: campo('title'),
    description: campo('description'),
    categoria: campo('categoria'),
    status: campo('status'),
    date: campo('date'),
    faq: (fm.match(/^\s+- q:/gm) || []).length,
    keywords: (fm.match(/^keywords:\s*\r?\n((?:\s+- .+\r?\n?)+)/m)?.[1].match(/- /g) || []).length,
  };
}

export function validar(texto) {
  const erros = [];
  const avisos = [];
  const p = lerPost(texto);
  if (!p) return { erros: ['frontmatter ausente ou malformado'], avisos };

  const tudo = `${p.title}\n${p.description}\n${p.corpo}\n${p.fm}`;
  const palavras = p.corpo.split(/\s+/).filter(Boolean).length;

  if (p.title.length < 20 || p.title.length > 90) erros.push(`título com ${p.title.length} caracteres (use 20 a 90)`);
  else if (p.title.length > 62) avisos.push(`título com ${p.title.length} caracteres: pode ser cortado no Google (ideal até 62)`);
  if (p.description.length < 80 || p.description.length > 165) erros.push(`descrição com ${p.description.length} caracteres (use 80 a 165)`);
  if (!CATEGORIAS.includes(p.categoria)) erros.push(`categoria inválida: "${p.categoria}"`);
  if (!/^\d{4}-\d{2}-\d{2}/.test(p.date)) erros.push('date ausente ou fora do formato AAAA-MM-DD');
  if (!['exemplo', 'rascunho', 'publicado'].includes(p.status)) erros.push(`status inválido: "${p.status}"`);

  // Regras do guia de marca (CLAUDE.md)
  if (/[—–]|\s--\s/.test(tudo)) erros.push('contém travessão (— – ou --): proibido no texto oficial da NG');
  if (/[“”‘’]/.test(tudo)) erros.push('contém aspas tipográficas: use aspas retas');
  if (/[→←↑↓⇒⇐…]/.test(tudo)) erros.push('contém seta ou reticências tipográficas');
  if (/\p{Extended_Pictographic}/u.test(tudo)) erros.push('contém emoji: proibido no texto oficial da NG');
  for (const frase of FRASES_PROIBIDAS) {
    if (new RegExp(frase, 'i').test(`${p.title}\n${p.description}\n${p.corpo}`)) erros.push(`frase proibida: "${frase}"`);
  }
  if (/(^|[.!?]\s+|\n)\s*(imagine (que|se)|vamos )/i.test(p.corpo)) erros.push('começa frase com "Imagine que/se" ou "Vamos"');
  if (/n[ãa]o (é|e|foi|são) (apenas|só|somente) .{1,80}, (é|mas)\b|n[ãa]o s[óo] .{1,80} mas (também|tambem)/i.test(p.corpo)) {
    erros.push('usa a estrutura "Não é apenas X, é Y"');
  }
  if (/\b24\s?h(oras)?\b|24\/7|vinte e quatro horas/i.test(tudo)) erros.push('promete atendimento 24h: o suporte é das 8h às 20h em dias úteis; diga "suporte local ativo"');
  if (/R\$\s?\d/.test(p.corpo) && !/consulte condi/i.test(p.corpo)) erros.push('cita preço sem "consulte condições"');
  // Publicacao autonoma: promessa absoluta e superlativo sem prova bloqueiam (erro), o resto e aviso.
  if (/\b(nunca (cai|falha|trava)|sem falhas|100\s?%)/i.test(p.corpo)) erros.push('promessa absoluta (nunca cai / sem falhas / 100%)');
  if (/\b(a mais rápida|o mais rápido|a melhor internet|melhor internet d[oe])\b/i.test(p.corpo)) erros.push('superlativo sem prova');
  for (const [re, msg] of [
    [/\b(garantid[oa]s?|garantimos)\b/i, 'usa "garantia/garantido": confirme que existe respaldo contratual'],
    [/\b(depoimento|cliente disse|segundo nossos clientes)\b/i, 'menção a depoimento: só com avaliação real comprovada'],
    [/\b\d+\s?(mil )?clientes\b/i, 'número de clientes: só use dados oficiais da NG (18 anos, mais de 40 mil clientes)'],
  ]) if (re.test(p.corpo)) avisos.push(msg);

  // SEO de conteúdo
  if (palavras < 400) erros.push(`só ${palavras} palavras (mínimo 400 para publicar)`);
  else if (palavras < 900) avisos.push(`${palavras} palavras: abaixo de 900, tende a ranquear pior`);
  const h2 = (p.corpo.match(/^## /gm) || []).length;
  if (h2 < 3) erros.push(`só ${h2} subtítulos H2 (mínimo 3)`);
  if (/^# /m.test(p.corpo)) erros.push('há H1 dentro do texto: o H1 já é o título');
  if (p.faq < 3) erros.push(`FAQ com ${p.faq} perguntas (mínimo 3)`);
  if (p.keywords < 2) avisos.push('menos de 2 palavras-chave no frontmatter');
  const links = [...p.corpo.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  const internos = links.filter((l) => l.startsWith('/'));
  const noSiteNG = links.filter((l) => /^https:\/\/ngtelecom\.com\.br/.test(l));
  if (internos.length < 1) erros.push('nenhum link interno para outro post do blog');
  if (noSiteNG.length < 1) avisos.push('nenhum link para o site oficial da NG');
  if (!/^## Resumo pr[aá]tico/mi.test(p.corpo)) avisos.push('sem a seção "Resumo prático"');
  if (/lorem ipsum|\bTODO\b|\[inserir|\bXXX\b/.test(p.corpo)) erros.push('texto com marcador pendente (lorem/TODO/inserir/XXX)');

  return { erros, avisos, palavras, status: p.status };
}

async function main() {
  const alvo = process.argv[2];
  // Aceita um slug ou um caminho de arquivo .md (para testes fora da pasta de posts).
  const porCaminho = alvo && /[\\/]|\.md$/.test(alvo);
  const arquivos = porCaminho
    ? [alvo]
    : (await readdir(dir)).filter((f) => f.endsWith('.md') && (!alvo || f === `${alvo}.md`));
  if (!arquivos.length) {
    console.error(alvo ? `post "${alvo}" não encontrado` : 'nenhum post');
    process.exit(2);
  }
  let falhou = false;
  for (const f of arquivos) {
    const texto = await readFile(porCaminho ? f : dir + f, 'utf8');
    // Na checagem geral, posts de exemplo (previa visual) sao ignorados; citados pelo nome, sao validados.
    if (!alvo && lerPost(texto)?.status === 'exemplo') {
      console.log(`\n[IGNORADO] ${f}  (status exemplo)`);
      continue;
    }
    const r = validar(texto);
    const marca = r.erros.length ? 'ERRO' : r.avisos.length ? 'AVISO' : 'OK';
    console.log(`\n[${marca}] ${f}  (${r.status ?? '?'}, ${r.palavras ?? '?'} palavras)`);
    r.erros.forEach((e) => console.log(`   erro:  ${e}`));
    r.avisos.forEach((a) => console.log(`   aviso: ${a}`));
    if (r.erros.length) falhou = true;
  }
  process.exit(falhou ? 1 : 0);
}

// Roda a CLI apenas quando este arquivo e o ponto de entrada (nao quando importado).
if (process.argv[1]?.endsWith('validar-post.mjs')) main();
