import { defineConfig } from "vite";
import { resolve } from "path";

export default defineConfig({
  base: "/sinif-savasalari/",
  server: { port: 3000, host: "0.0.0.0" },
  build: { outDir: "dist", sourcemap: false },
  resolve: { alias: { "@": resolve(__dirname, "src") } },
});
