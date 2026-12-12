import { defineConfig } from '@lovable.dev/vite-tanstack-config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  tanstackStart: {
    srcDirectory: '.',
    server: { entry: 'server' },
    router: { routesDirectory: 'routes', generatedRouteTree: 'routeTree.gen.ts' },
    // This game uses Supabase/Telegram APIs directly from the client and has no
    // TanStack server functions. Emit a real SPA shell for external CI builds.
    spa: {
      enabled: true,
      prerender: { outputPath: '/index.html' },
    },
  },
  vite: { resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } } },
});
