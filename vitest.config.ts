import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
export default defineConfig({resolve:{alias:{'@':fileURLToPath(new URL('.',import.meta.url))}},test:{environment:'jsdom',setupFiles:['./test/setup.ts'],include:['game/**/*.test.ts','test/**/*.test.tsx'],maxWorkers:2}});
