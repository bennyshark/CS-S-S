// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  output: 'static',
  compressHTML: true,
  build: { inlineStylesheets: 'auto' },
  image: {
    // Pre-graded JPEGs in src/assets/photos are re-encoded to AVIF/WebP at build time.
    responsiveStyles: false,
  },
});
