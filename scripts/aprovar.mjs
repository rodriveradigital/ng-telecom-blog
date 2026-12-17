// Portao de aprovacao. SO RODE depois que a pessoa responsavel leu o rascunho e disse OK.
//   node scripts/aprovar.mjs --listar                 mostra o que aguarda aprovacao
//   node scripts/aprovar.mjs <slug> [AAAA-MM-DD]      valida e marca como publicado (data opcional)
//   node scripts/aprovar.mjs <slug> --reprovar        volta para rascunho
// Isto NAO publica nada no ar: so muda o status no arquivo. O deploy e um passo separado e tambem exige OK.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { validar, lerPost } from './validar-post.mjs';

const dir = fileURLToPath(new URL('../src/content/posts/', import.meta.url));
const [, , a1, a2] = process.argv;

if (a1 === '--listar' || !a1) {
  for (const f of (await readdir(dir)).filter((x) => x.endsWith('.md'))) {
    const p = lerPost(await readFile(dir + f, 'utf8'));
    if (p && p.status === 'rascunho') console.log(`${f.replace(/\.md$/, '')}  |  ${p.date}  |  ${p.title}`);
  }
  process.exit(0);
}

const arquivo = `${dir}${a1}.md`;
let texto;
try {
  texto = await readFile(arquivo, 'utf8');
} catch {
  console.error(`post "${a1}" não encontrado`);
  process.exit(2);
}

if (a2 === '--reprovar') {
  await writeFile(arquivo, texto.replace(/^status:\s*.+$/m, 'status: rascunho'));
  console.log(`${a1}: voltou para rascunho`);
  process.exit(0);
}

const r = validar(texto);
if (r.status === 'exemplo') {
  console.error('Post de exemplo não pode ser aprovado: ele existe só para a prévia visual.');
  process.exit(1);
}
if (r.erros.length) {
  console.error(`Não aprovado. Corrija antes:\n - ${r.erros.join('\n - ')}`);
  process.exit(1);
}
r.avisos.forEach((a) => console.log(`aviso: ${a}`));

let novo = texto.replace(/^status:\s*.+$/m, 'status: publicado');
if (a2) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(a2)) {
    console.error('data inválida, use AAAA-MM-DD');
    process.exit(2);
  }
  novo = novo.replace(/^date:\s*.+$/m, `date: ${a2}`);
}
await writeFile(arquivo, novo);
console.log(`${a1}: aprovado (status publicado${a2 ? `, data ${a2}` : ''}). Falta o deploy, que é outro passo com OK.`);
