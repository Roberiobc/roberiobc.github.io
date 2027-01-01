import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// Endereço onde o app fica no site. Em outro repositório: BASE=/nome-do-repositorio/ npm run build
const base = process.env.BASE ?? "/mind-flow-pro/";

export default defineConfig({
  base,
  build: { outDir: process.env.SAIDA ?? "dist", emptyOutDir: true, chunkSizeWarningLimit: 2000 },
  plugins: [
    react(), tailwind(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        name: "RBC_MIND FLOW PRO", short_name: "Mind Flow Pro", description: "Transforme texto em mapa mental automaticamente, com modelos prontos para farmácias, vendas e metas. Grátis, sem anúncios, sem cadastro e sem internet.",
        lang: "pt-BR", id: base, start_url: base, scope: base, display: "standalone", orientation: "any",
        background_color: "#0B1120", theme_color: "#0B1120", categories: ["productivity", "education"],
        share_target: { action: base, method: "GET", params: { title: "titulo", text: "texto", url: "link" } },
        shortcuts: [
          { name: "Novo mapa", url: base + "?novo", icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }] },
          { name: "Criar mapa de um texto", url: base + "?colar", icons: [{ src: "icon-192.png", sizes: "192x192", type: "image/png" }] },
        ],
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,woff2}"], maximumFileSizeToCacheInBytes: 4_000_000, cleanupOutdatedCaches: true,
        runtimeCaching: [{ urlPattern: ({ url }) => url.pathname === "/rbc-convite.js", handler: "StaleWhileRevalidate", options: { cacheName: "rbc-convite" } }],
      },
    }),
  ],
  test: { include: ["testes/*.test.ts"] },
});
