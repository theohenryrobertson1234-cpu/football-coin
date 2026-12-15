import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  // Explicitly enable Nitro in CI as well as the Lovable sandbox.
  // The wrapper otherwise detects server.ts but can leave Vite with the
  // default index.html entry when the hosting environment is not detected.
  nitro: ({
    serverAssets: [
      {
        baseName: "assets",
        dir: "./assets",
        pattern: "**/*",
        ignore: ["**/*.asset.json"],
      },
    ],
  } as any),
  tanstackStart: {
    srcDirectory: ".",
    server: { entry: "server" },
    router: { routesDirectory: "routes", generatedRouteTree: "routeTree.gen.ts" },
  },
  vite: {
    resolve: {
      alias: {
        "@": fileURLToPath(new URL(".", import.meta.url)),
      },
    },
  },
});
