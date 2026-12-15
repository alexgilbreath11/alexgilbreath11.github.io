import { defineConfig } from 'vite';
import { cpSync } from 'node:fs';
export default defineConfig({
  optimizeDeps: { entries: ['index.html', 'eye.html'] },
  plugins: [{
    name: 'preserve-original-portfolio-assets',
    transform(code, id) {
      if (id.includes('/brain/') && id.endsWith('.js')) {
        return code.replace('https://unpkg.com/three@0.184.0/build/three.module.js', 'three');
      }
    },
    closeBundle() {
      for (const path of ['brain', 'spine', 'theme.css', '.image-slots.state.json']) {
        cpSync(path, `dist/${path}`, { recursive: true });
      }
    }
  }],
  build: { rollupOptions: { input: { main: 'index.html', eye: 'eye.html' }, output: { manualChunks: { three: ['three'], motion: ['gsap', 'gsap/ScrollTrigger', 'lenis'] } } } }
});
