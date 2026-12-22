# Fluxo de posts do blog da NG Telecom

Modelo de publicação automática (agenda, redator, validador, capa, deploy). Projeto **exclusivo da NG**: repositório, segredos, variáveis e projeto Cloudflare Pages próprios, sem ligação com sistemas de outros clientes ou da agência. **A validação humana acontece uma vez, na estrutura e na criação do projeto.** Depois que a automação é ligada, o blog toca sozinho: sem aprovação post a post.

## Como roda (depois de ligado)

```
segunda, quarta e sexta, 08:45 (São Paulo), GitHub Actions
  1. confere os segredos
  2. estado: já existe post de hoje? (se sim, não faz nada)
  3. Claude Code (Sonnet) escreve 1 post a partir da pauta  ->  src/content/posts/<slug>.md
  4. conferência de arquivos: só post, capa e pauta podem mudar; data tem de ser a de hoje
  5. validador de estilo e marca (scripts/validar-post.mjs)  ->  se reprovar, 1 rodada de correção; se reprovar de novo, NADA é publicado
  6. gera a capa: foto do Pexels pelo tema (imageQuery) ou, sem foto, capa de marca (scripts/gen-capa.mjs)
  7. build + deploy no Cloudflare Pages (projeto ng-blog)
  8. commit e push do post no Git
  9. confere no ar (200, RSS, noindex coerente) e avisa o IndexNow
(falha em qualquer passo: o GitHub avisa por e-mail quem administra o repositório)
```

O Claude só escreve texto. Não tem terminal nem acesso às chaves do Cloudflare: tudo que mexe em chave, deploy e commit é feito pelos passos fixos.

## Duas chaves de segurança

| Variável do repositório | Efeito |
|---|---|
| `BLOG_AUTOMACAO=on` | Sem isso o workflow não roda (nem no horário, nem na mão). O repositório nasce desligado. |
| `BLOG_INDEXAR=1` | Sem isso o blog fica `noindex` e o `robots.txt` bloqueia tudo: pode receber posts, mas não aparece no Google. |

Ordem sugerida de liberação, depois da validação: (1) ligar `BLOG_AUTOMACAO` e rodar uma vez na mão, (2) conferir o primeiro post no ar, (3) ligar `BLOG_INDEXAR` quando o blog estiver pronto para o público e o destino do WordPress antigo estiver decidido.

## Estrutura

| Arquivo | Papel |
|---|---|
| `CLAUDE.md` | Guia de estilo e de marca (regras de escrita + guia de marca da NG) |
| `.github/prompts/blog-post.md` | Instruções do redator automático |
| `.github/prompts/blog-corrigir.md` | Instruções da rodada de correção |
| `.github/workflows/blog-3-por-semana.yml` | Orquestração |
| `pauta/pauta.json` | Fila de temas; a rotina repõe 3 temas quando restam menos de 3 |
| `scripts/validar-post.mjs` | Validador (SEO e marca); roda também antes de todo build |
| `scripts/blog-ci.mjs` | Passos fixos: estado, conferência de arquivos, verificação no ar |
| `scripts/gen-capa.mjs` | Capa 1200x675: foto do Pexels ou capa com o visual da NG |
| `scripts/indexnow.mjs` | Aviso ao Bing, só com `BLOG_INDEXAR=1` |
| `scripts/aprovar.mjs` | Opcional: fluxo manual para posts escritos à mão com `status: rascunho` |

## Para ligar (tudo isso depende de OK explícito)

1. Repositório privado exclusivo da NG (`rodriveradigital/ng-telecom-blog`): criado e com o projeto enviado.
2. Cadastrar os segredos `ANTHROPIC_API_KEY`, `CLOUDFLARE_API_TOKEN` (permissão Cloudflare Pages Edit) e `CLOUDFLARE_ACCOUNT_ID`, todos criados só para a NG (chave de API da Anthropic e token do Cloudflare próprios, nunca reaproveitados de outro projeto).
3. Criar o projeto Pages: `npx wrangler pages project create ng-blog --production-branch=main`.
4. Criar o domínio `blog.ngtelecom.com.br` no projeto Pages e o CNAME no DNS da NG (Cloudflare onde o DNS da NG está hospedado).
5. Ligar `BLOG_AUTOMACAO=on` e rodar o workflow na mão. Só depois, `BLOG_INDEXAR=1`.

## Regras de pauta

- Evitar os temas que já existem no WordPress (`ja_no_wordpress` na pauta) para não canibalizar busca.
- Um post por palavra-chave principal; misturar intenções (informacional, comercial, local).
- Fatos oficiais permitidos: 18 anos, mais de 40 mil clientes, sede em Mandaguari, fibra com banda simétrica, suporte local de 8h às 20h em dias úteis.
- Preço só com "consulte condições". Depoimento só com avaliação real.

## Pendências conhecidas

- **Blog antigo no WordPress** (`ngtelecom.com.br/blog/`, mais de 25 artigos nos mesmos temas): decidir entre migrar, redirecionar ou manter os dois antes de ligar `BLOG_INDEXAR`.
- **Capas:** foto do banco gratuito Pexels, escolhida pelo `imageQuery` do post (segredo `PEXELS_API_KEY`). Sem chave ou sem resultado, sai a capa de marca. A origem de cada foto fica em `pauta/fotos.json`. Fotos próprias da NG podem substituir o arquivo em `public/capas/`.
- **Fonte do corpo:** Nunito Sans no lugar da Ample Soft Pro (comercial, sem arquivo).
- **Analítica** (GA4, Pixel, Clarity): campos vazios em `src/data/site.ts` até a NG validar os IDs.
