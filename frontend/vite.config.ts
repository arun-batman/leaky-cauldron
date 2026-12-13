import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // GitHub Pages serves a project site under /<repo>/, so the build takes its base path from the environment.
  base: process.env.VITE_BASE_PATH ?? '/',
  server: {
    port: 5173,
    // Forward API calls to the Spring Boot server during development.
    proxy: { '/api': 'http://localhost:8080' },
  },
});
