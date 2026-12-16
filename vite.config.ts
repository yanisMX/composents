import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? "/composents/" : "/",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      {
        find: "@/components/ui",
        replacement: path.resolve(__dirname, "./registry/default/ui"),
      },
      {
        find: "@/components/blocks",
        replacement: path.resolve(__dirname, "./registry/default/blocks"),
      },
      {
        find: "@/components/app",
        replacement: path.resolve(__dirname, "./registry/default/app"),
      },
      {
        find: "@/components/ai",
        replacement: path.resolve(__dirname, "./registry/default/ai"),
      },
      {
        find: "@/components/motion",
        replacement: path.resolve(__dirname, "./registry/default/motion"),
      },
      {
        find: "@/components/three",
        replacement: path.resolve(__dirname, "./registry/default/three"),
      },
      {
        find: "@registry",
        replacement: path.resolve(__dirname, "./registry"),
      },
      {
        find: "@",
        replacement: path.resolve(__dirname, "./src"),
      },
    ],
  },
})
