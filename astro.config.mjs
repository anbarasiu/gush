import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { generateSW } from 'workbox-build';

// Writes sw.js at the same address the old Gatsby site used, so it replaces that worker for returning visitors.
const offline = {
  name: 'offline',
  hooks: {
    'astro:build:done': async ({ dir, logger }) => {
      const root = fileURLToPath(dir);
      const { count, size } = await generateSW({
        globDirectory: root,
        globPatterns: ['**/*.{html,js,css,jpg,png,webmanifest}', '**/*-latin-*.woff2'],
        swDest: root + 'sw.js',
        inlineWorkboxRuntime: true,
        sourcemap: false,
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        importScripts: ['/replace-old-site.js'],
        globIgnores: ['replace-old-site.js'],
        // Fonts for other alphabets are kept once a writer has needed them.
        runtimeCaching: [{ urlPattern: /\/_astro\/.*\.woff2$/, handler: 'CacheFirst' }],
      });
      logger.info(`${count} files (${Math.round(size / 1024)} KB) available offline`);
    },
  },
};

export default defineConfig({
  site: 'https://gush.anbuu.in',
  integrations: [react(), offline],
});
