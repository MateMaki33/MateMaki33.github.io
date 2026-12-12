// @ts-check
import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import offline from './integrations/offline.mjs';

// https://astro.build/config
export default defineConfig({
  integrations: [vue(), offline()],
  site: 'https://MateMaki33.github.io',
  redirects: {
    '/calculadora': '/escalas/perfusiones',
    '/perfusiones': '/escalas/perfusiones',
    '/quemados': '/codigos/quemados',
  },
});
