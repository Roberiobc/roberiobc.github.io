// Gera o app publicado em ../biblia-concordancia/ (mesmo endereço de sempre: quem já instalou recebe a atualização).
// Os dados (data/), ícones, sw.js, manifest.json, instalar.js e conta.js já moram naquela pasta e NÃO são apagados.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import fs from "node:fs";
// a versão do app é a mesma do sw.js (um lugar só para trocar)
const VERSAO = fs.readFileSync(new URL("../biblia-concordancia/sw.js", import.meta.url), "utf8").match(/VERSAO = "([^"]+)"/)[1];
export default defineConfig({
  base: "./",
  define: { __VERSAO__: JSON.stringify(VERSAO) },
  plugins: [react()],
  publicDir: "../biblia-concordancia",
  worker: { format: "iife", rollupOptions: { output: { entryFileNames: "assets/busca.js" } } },
  build: {
    outDir: "../biblia-concordancia", emptyOutDir: false, copyPublicDir: false, target: "es2020",
    rollupOptions: { output: { entryFileNames: "assets/app.js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/app[extname]" } }
  }
});
