import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// Endereço do app no site. Para o Capacitor ou outro lugar: BASE=./ npm run build
const base = process.env.BASE ?? "/calc-farma/";
const icone = { src: "icon-192.png", sizes: "192x192", type: "image/png" };

export default defineConfig({
  base,
  build: { outDir: process.env.SAIDA ?? "dist", emptyOutDir: true },
  plugins: [
    react(), tailwind(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        name: "RBC_Calc Farma", short_name: "Calc Farma", description: "Calcule quantas caixas ou frascos o tratamento precisa: comprimidos, gotas, líquidos, injetáveis e mais. Grátis, sem cadastro e sem internet.",
        lang: "pt-BR", id: base, start_url: base, scope: base, display: "standalone", orientation: "any",
        background_color: "#04163f", theme_color: "#04163f", categories: ["medical", "productivity", "utilities"],
        shortcuts: [
          { name: "Quanto levar", url: base + "#/calcular", icons: [icone] },
          { name: "Histórico", url: base + "#/historico", icons: [icone] },
        ],
        icons: [icone, { src: "icon-512.png", sizes: "512x512", type: "image/png" }, { src: "icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,woff2}"], cleanupOutdatedCaches: true,
        runtimeCaching: [{ urlPattern: ({ url }) => url.pathname === "/rbc-convite.js", handler: "StaleWhileRevalidate", options: { cacheName: "rbc-convite" } }],
      },
    }),
  ],
  test: { include: ["testes/*.test.ts"] },
});
