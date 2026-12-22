import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categoriaSlugs } from './data/site';

// Cada post e um arquivo .md em src/content/posts/. O fluxo automatico so precisa
// criar o arquivo com este frontmatter; o status controla o que vai para o ar.
const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().min(20).max(90),
    description: z.string().min(80).max(165),
    categoria: z.enum(categoriaSlugs),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    // exemplo  = conteudo de previa (nunca vai para producao)
    // rascunho = gerado pelo fluxo, aguardando aprovacao
    // publicado = aprovado; entra no build quando date <= hoje
    status: z.enum(['exemplo', 'rascunho', 'publicado']).default('rascunho'),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    imageQuery: z.string().optional(),
    keywords: z.array(z.string()).default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    autor: z.string().default('Equipe NG Telecom'),
  }),
});

export const collections = { posts };
