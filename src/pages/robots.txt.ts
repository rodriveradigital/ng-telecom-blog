import { site } from '../data/site';

// Enquanto NG_BLOG_INDEXAR nao for 1, o blog inteiro fica bloqueado para buscadores.
export function GET() {
  const corpo = site.indexar
    ? `# Robos de busca de IA liberados de forma explicita.
User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: *
Allow: /

Sitemap: ${site.url}/sitemap-index.xml
`
    : `User-agent: *
Disallow: /
`;
  return new Response(corpo, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
