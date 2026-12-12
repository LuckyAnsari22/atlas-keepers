import { defineConfig } from 'vite';
// Forge serves Custom UI from a sub-path, so assets must be relative.
export default defineConfig({ base: './', build: { outDir: 'dist' } });
