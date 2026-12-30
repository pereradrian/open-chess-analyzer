import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import express from "express";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import { createStockfishRouter } from "./server/stockfish/routes.ts";

const root = import.meta.dirname;
const outDir = path.resolve(root, "dist/public");

/** Serve the same API as server/index.ts while developing */
const api: Plugin = {
  name: "api",
  configureServer(server) {
    const app = express();
    app.use("/api/stockfish", createStockfishRouter());
    server.middlewares.use(app);
  },
};

/** Write /sw.js with the list of all the built files, to open the app offline */
const serviceWorker: Plugin = {
  name: "service-worker",
  apply: "build",
  closeBundle() {
    const source = fs.readFileSync(
      path.join(root, "client/service-worker.js"),
      "utf8"
    );
    const files = fs
      .readdirSync(outDir, { recursive: true, withFileTypes: true })
      .filter(
        file =>
          file.isFile() && !file.name.startsWith(".") && file.name !== "sw.js"
      )
      .map(file => path.join(file.parentPath, file.name))
      .sort();
    if (files.length === 0) return; // The build failed
    // The version changes with any file, so browsers notice every release
    const hash = createHash("sha256").update(source);
    files.forEach(file =>
      hash.update(file.slice(outDir.length)).update(fs.readFileSync(file))
    );
    const urls = files.map(file => {
      const url = "/" + path.relative(outDir, file).split(path.sep).join("/");
      return url === "/index.html" ? "/" : url;
    });
    fs.writeFileSync(
      path.join(outDir, "sw.js"),
      source
        .replace("__VERSION__", hash.digest("hex").slice(0, 12))
        .replace('["__FILES__"]', JSON.stringify(urls))
    );
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss(), api, serviceWorker],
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
    outDir,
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
