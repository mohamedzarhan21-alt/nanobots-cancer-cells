import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const THREE_PACKAGES = ["/node_modules/three/", "/@react-three/", "/node_modules/troika", "/node_modules/meshline"];

const proxy = {
  "/api": { target: process.env.VITE_API_TARGET ?? "http://127.0.0.1:8000", changeOrigin: false },
};

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy },
  preview: { port: 5173, proxy },
  optimizeDeps: {
    include: ["three", "@react-three/fiber", "@react-three/drei", "motion/react", "lucide-react", "react-router-dom", "react-i18next", "i18next"],
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          return THREE_PACKAGES.some((part) => id.includes(part)) ? "three" : undefined;
        },
      },
    },
  },
  test: { environment: "node", include: ["src/**/*.test.ts"] },
});
