import { defineConfig } from "vite";

export default defineConfig({
  server: {
    proxy: {
      "/health": "http://localhost:3001",
      "/palindromes": "http://localhost:3001",
    },
  },
});
