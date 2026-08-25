import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"

// ASTRO is a 100% client-side app: no server, no login, no database.
// Everything (chats, tasks, notes, ids, settings) lives in browser localStorage.
export default defineConfig({
  plugins: [react()],
  base: "./",
  server: { port: 5173, open: true },
  build: { outDir: "dist", sourcemap: false },
})
