import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
export default defineConfig({ plugins: [react()], define: { __VERSAO__: '"teste"' }, test: { environment: "jsdom", include: ["testes/unidade/**/*.test.{ts,tsx}"], setupFiles: ["testes/unidade/preparo.ts"], testTimeout: 20000 } });
