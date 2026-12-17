import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Blog da NG Telecom. Site estatico, publicado como subdominio.
export default defineConfig({
  site: 'https://blog.ngtelecom.com.br',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [sitemap()],
});
