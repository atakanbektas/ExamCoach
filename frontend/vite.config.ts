import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({
  plugins: [react()],
  build: {rollupOptions:{output:{manualChunks:{react:["react","react-dom","react-router-dom"],mui:["@mui/material","@mui/icons-material","@emotion/react","@emotion/styled"],markdown:["react-markdown"]}}}},
  server: {
    host: "0.0.0.0",
    port: 5173,
    proxy: { "/api": process.env.EXAMCOACH_API ?? "http://127.0.0.1:5080" },
  },
});
