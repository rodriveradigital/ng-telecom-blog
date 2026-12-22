# Fluxo de posts do blog da NG Telecom

Modelo de publicação automática (agenda, redator, validador, capa, deploy). Projeto **exclusivo da NG**: repositório, segredos e variáveis próprios, sem ligação com sistemas de outros clientes ou da agência. **A validação humana acontece uma vez, na estrutura e na criação do projeto.** Depois que a automação é ligada, o blog toca sozinho: sem aprovação post a post.

## Como roda

```
segunda, quarta e sexta de manhã: rotina do Claude na nuvem (.github/prompts/blog-post.md)
  1. já existe post de hoje? se sim, para
  2. escreve 1 post a partir da pauta, valida e envia para o main

a cada envio para o main: GitHub Actions (.github/workflows/publicar.yml)
  3. valida de novo (se falhar, nada é publicado e o GitHub avisa por e-mail)
  4. gera a capa: foto do Pexels (imageQuery) ou capa de marca
  5. monta o site, publica no GitHub Pages, confere no ar e avisa o IndexNow
```

## Chaves

| Item no repositório | Efeito |
|---|---|
| Variável `BLOG_INDEXAR=1` | Sem isso o blog fica `noindex` e não aparece no Google |
| Segredo `PEXELS_API_KEY` | Opcional: fotos nas capas |

Para pausar as publicações, desligue a rotina em claude.ai.

## Endereço

GitHub Pages com domínio próprio `blog.ngtelecom.com.br`. No DNS da NG: CNAME `blog` para `rodriveradigital.github.io`, sem proxy.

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
