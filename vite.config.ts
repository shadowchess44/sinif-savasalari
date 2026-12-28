import { defineConfig } from "vite";

export default defineConfig({
  base: "/sinif-savasalari/",
  build: {
    target: "es2022",
    outDir: "dist",
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes("@babylonjs/core")) return "babylon";
          return undefined;
        },
      },
    },
  },
  server: { host: "0.0.0.0", port: 3000 },
});
