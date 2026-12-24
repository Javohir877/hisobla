import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" — sayt GitHub Pages'da (/hisobla/) ham, Android ilova ichida ham ishlashi uchun
// Ishlab chiqish serverida /kredit/ ham asosiy index.html ni oladi — ildiz doim "/"
const devBase = { name: "dev-base", apply: "serve", transformIndexHtml: html => html.replace('<base href="./"', '<base href="/"') };

export default defineConfig({
  base: "./",
  plugins: [react(), devBase],
  build: { outDir: "dist", target: "es2020", assetsInlineLimit: 0 }
});
