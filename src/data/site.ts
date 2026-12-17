// Configuracao central do blog da NG Telecom.
// Dados de contato e redes vieram do site oficial (ngtelecom.com.br).

export const site = {
  nome: 'NG Telecom',
  nomeBlog: 'Blog NG Telecom',
  url: 'https://blog.ngtelecom.com.br',
  siteOficial: 'https://ngtelecom.com.br',
  idioma: 'pt-BR',
  titulo: 'Blog NG Telecom | Internet, Wi-Fi e vida conectada',
  descricao:
    'Guias práticos para escolher sua internet, cuidar do Wi-Fi e aproveitar melhor cada momento conectado, escritos pela NG Telecom.',
  telefone: '0800 890 3939',
  telefoneTel: 'tel:08008903939',
  whatsapp: '554432333939',
  instagram: 'https://www.instagram.com/ngtelecom_oficial/',
  facebook: 'https://www.facebook.com/NGtelecomInternet',
  autor: 'Equipe NG Telecom',
  ogPadrao: '/og-padrao.png',
  logoUrl: '/logo-ng-branca.png',
  // Ate o OK final, o blog inteiro fica fora do Google (noindex + robots bloqueado).
  // Para liberar: NG_BLOG_INDEXAR=1 no build de producao.
  indexar: process.env.NG_BLOG_INDEXAR === '1',
  // Inclui posts com status 'exemplo' e 'rascunho' (so para previa local).
  mostrarRascunhos: process.env.NG_BLOG_MOSTRAR_RASCUNHOS === '1',
  // Analitica (GA4, Pixel, Clarity): deixar vazio ate a NG validar os IDs.
  analitica: { ga4: '', metaPixel: '', clarity: '' },
  porPagina: 9,
} as const;

export const categorias = [
  {
    slug: 'guias-praticos',
    nome: 'Guias práticos',
    descricao:
      'Explicações simples sobre fibra óptica, velocidade, banda e tudo o que ajuda você a entender a própria internet.',
  },
  {
    slug: 'internet-na-regiao',
    nome: 'Internet na região',
    descricao:
      'Conteúdo sobre internet de fibra em Mandaguari, Londrina e cidades do norte e centro do Paraná onde a NG atua.',
  },
  {
    slug: 'planos-e-escolhas',
    nome: 'Planos e escolhas',
    descricao:
      'Como comparar planos, escolher a velocidade certa e decidir com clareza, sem letra miúda.',
  },
  {
    slug: 'trabalho-e-diversao',
    nome: 'Trabalho e diversão',
    descricao:
      'Home office, jogos online, streaming e videochamadas: o que a sua conexão precisa ter para cada uso.',
  },
  {
    slug: 'wi-fi-em-casa',
    nome: 'Wi-Fi em casa',
    descricao:
      'Roteador, sinal, mesh e interferência: como fazer o Wi-Fi chegar bem em todos os cômodos.',
  },
] as const;

export type CategoriaSlug = (typeof categorias)[number]['slug'];

export const categoriaSlugs = categorias.map((c) => c.slug) as [CategoriaSlug, ...CategoriaSlug[]];

export function getCategoria(slug: string) {
  return categorias.find((c) => c.slug === slug);
}

export const menuSite = [
  { nome: 'Site NG', href: 'https://ngtelecom.com.br/' },
  { nome: 'NG TV', href: 'https://ngtelecom.com.br/ng-tv/' },
  { nome: 'Dúvidas frequentes', href: 'https://ngtelecom.com.br/duvidas-frequentes/' },
  { nome: 'Quem somos', href: 'https://ngtelecom.com.br/quem-somos/' },
];

export const ctaCobertura = 'https://ngtelecom.com.br/contato/';

export function linkWhatsapp(texto: string) {
  return `https://api.whatsapp.com/send?phone=${site.whatsapp}&text=${encodeURIComponent(texto)}`;
}
