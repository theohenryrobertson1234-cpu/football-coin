import { defineConfig } from '@lovable.dev/vite-tanstack-config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  tanstackStart: {
    srcDirectory: '.',
    server: { entry: 'server' },
    router: { routesDirectory: 'routes', generatedRouteTree: 'routeTree.gen.ts' },
  },
  vite: { resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } } },
});
