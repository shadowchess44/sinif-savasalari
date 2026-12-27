import { defineConfig } from "vite";

export default defineConfig({
  base: "/sinif-savasalari/",
  build: { target: "es2022", outDir: "dist" },
  server: { host: "0.0.0.0", port: 3000 },
});
