import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  base: "/plate/",
  server: { port: 4173, strictPort: true },
  // VPS deployment config for cortexbuildpro.com/plate/ subpath
});
