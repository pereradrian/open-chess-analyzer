import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import express from "express";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import { createStockfishRouter } from "./server/stockfish/routes.ts";

const root = import.meta.dirname;

/** Serve the same API as server/index.ts while developing */
const api: Plugin = {
  name: "api",
  configureServer(server) {
    const app = express();
    app.use("/api/stockfish", createStockfishRouter());
    server.middlewares.use(app);
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), api],
  resolve: {
    alias: {
      "@": path.resolve(root, "client", "src"),
      "@shared": path.resolve(root, "shared"),
      "@assets": path.resolve(root, "attached_assets"),
    },
  },
  envDir: root,
  root: path.resolve(root, "client"),
  build: {
    outDir: path.resolve(root, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    port: 3000,
    fs: {
      // The client also uses files from shared/ and attached_assets/
      allow: [root],
      deny: ["**/.*"],
    },
  },
});
