import { getCollection, type CollectionEntry } from 'astro:content';
import { site } from '../data/site';

export type Post = CollectionEntry<'posts'>;

export async function getPosts(): Promise<Post[]> {
  const agora = new Date();
  const todos = await getCollection('posts');
  return todos
    .filter((p) =>
      site.mostrarRascunhos ? true : p.data.status === 'publicado' && p.data.date <= agora,
    )
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export const postUrl = (p: Post) => `/${p.data.categoria}/${p.id}/`;

export function tempoLeitura(texto: string | undefined) {
  const palavras = (texto ?? '').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palavras / 200));
}

export function contarPalavras(texto: string | undefined) {
  return (texto ?? '').split(/\s+/).filter(Boolean).length;
}

const fmt = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC', // datas do frontmatter (AAAA-MM-DD) sao lidas como UTC; evita voltar um dia
});
export const formatarData = (d: Date) => fmt.format(d);

export function relacionados(atual: Post, todos: Post[], n = 3) {
  const outros = todos.filter((p) => p.id !== atual.id);
  const mesma = outros.filter((p) => p.data.categoria === atual.data.categoria);
  const resto = outros.filter((p) => p.data.categoria !== atual.data.categoria);
  return [...mesma, ...resto].slice(0, n);
}

export function paginar<T>(itens: T[], pagina: number, tamanho = site.porPagina) {
  const total = Math.max(1, Math.ceil(itens.length / tamanho));
  const inicio = (pagina - 1) * tamanho;
  return { itens: itens.slice(inicio, inicio + tamanho), pagina, total };
}
