import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import {startupImports} from './scripts/startup-imports.ts';
import {devSecurity, privateWatchIgnored} from './scripts/dev-security.ts';
export default defineConfig({
  plugins: [devSecurity(), react(), startupImports()], base: './',
  server: {
    host: '127.0.0.1',
    fs: { strict: true, allow: ['.'], deny: ['.env', '.env.*', '**/*.{pem,key}', '**/.git/**', '**/.private/**', '**/docs/**'] },
    watch: { ignored: privateWatchIgnored },
  },
  preview: { host: '127.0.0.1' },
  // Some WebKit versions retain a failed modulepreload resource even across a
  // reload (https://bugs.webkit.org/show_bug.cgi?id=270357). Native imports still
  // split routes, and a normal retry can fetch a previously failed chunk again.
  build: {
    target: 'es2020', modulePreload: false,
    rollupOptions: {
      output: {
        assetFileNames: asset => asset.originalFileNames.some(filename => /^src\/assets\/story-books\/[\w-]+\.(?:webp|mp3)$/.test(filename))
          ? 'assets/story-books/[name]-[hash][extname]'
          : 'assets/[name]-[hash][extname]',
      },
    },
  },
});
