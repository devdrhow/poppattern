import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { IncomingMessage } from "node:http";
import { defineConfig, type Plugin } from "vitest/config";
import react from "@vitejs/plugin-react";

const root = dirname(fileURLToPath(import.meta.url));

function rewriteAppDeepLink(req: IncomingMessage): void {
  const raw = req.url ?? "";
  const queryAt = raw.indexOf("?");
  const path = queryAt === -1 ? raw : raw.slice(0, queryAt);
  const query = queryAt === -1 ? "" : raw.slice(queryAt);
  const marker = "/app/";
  const at = path.indexOf(marker);
  if (at === -1) return;
  const prefix = path.slice(0, at + marker.length);
  if (prefix !== "/poppattern/app/" && prefix !== "/app/") return;
  const rest = path.slice(at + marker.length);
  if (rest === "" || rest === "index.html") return;
  const leaf = rest.split("/").pop() ?? "";
  if (leaf.includes(".")) return;
  req.url = `${prefix}index.html${query}`;
}

function appDeepLinkFallback(): Plugin {
  const attach = (middlewares: { use: (fn: (req: IncomingMessage, res: unknown, next: () => void) => void) => void }) => {
    middlewares.use((req, _res, next) => {
      rewriteAppDeepLink(req);
      next();
    });
  };
  return {
    name: "poppattern-app-fallback",
    configureServer(server) {
      attach(server.middlewares);
    },
    configurePreviewServer(server) {
      attach(server.middlewares);
    },
  };
}

export default defineConfig({
  base: "/poppattern/",
  appType: "mpa",
  plugins: [react(), appDeepLinkFallback()],
  build: {
    rollupOptions: {
      input: {
        landing: resolve(root, "index.html"),
        app: resolve(root, "app/index.html"),
      },
    },
  },
  server: { host: true, port: 4173, allowedHosts: true },
  preview: { host: true, port: 4173, allowedHosts: true },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
