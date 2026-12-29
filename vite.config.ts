import { defineConfig } from "vite";

export default defineConfig({
  base: "/kralici-farma/",
  build: {
    target: "es2022",
    assetsInlineLimit: 4096,
  },
  server: {
    port: 5173,
    host: true,
  },
  preview: {
    port: 4173,
    host: true,
  },
});
