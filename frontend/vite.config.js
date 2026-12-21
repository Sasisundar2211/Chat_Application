import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// API target for the dev-server proxy. Everything the app needs at runtime
// (/auth, /messages, /friends, /pusher, /uploads) is forwarded to the
// backend, so the browser only ever talks to this origin — no CORS needed
// in development and it works behind preview proxies too.
const apiTarget = process.env.VITE_PROXY_TARGET || "http://127.0.0.1:8000";

export default defineConfig({
  plugins: [react()],
  // The ONNX Runtime WASM asset (~27 MB) is only fetched when the Edge AI
  // model is first used, so the advisory limit is raised past it.
  build: { chunkSizeWarningLimit: 700 },
  server: {
    host: "0.0.0.0",
    port: 5173,
    // Allow the Arena preview host (and any other *.e2b.app deployment);
    // Vite 7 rejects unknown Host headers with 403 by default.
    allowedHosts: [".e2b.app"],
    proxy: {
      "/auth": apiTarget,
      "/messages": apiTarget,
      "/friends": apiTarget,
      "/pusher": apiTarget,
      "/uploads": apiTarget,
    },
  },
});
