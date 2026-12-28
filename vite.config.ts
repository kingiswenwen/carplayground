import {cp} from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import {approvedIds, visibleAsset} from './content/showroom.mjs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import {startupImports} from './scripts/startup-imports.ts';
import {devSecurity, privateWatchIgnored} from './scripts/dev-security.ts';
export default defineConfig({
  plugins: [devSecurity(), react(), startupImports(), {
    name: 'reviewed-vehicle-assets',
    // Embed only tiny, transparent renders of reviewed cars in the lazy showroom
    // chunk. No extra request per bay or separate, stale catalogue to maintain.
    resolveId(id) {
      if (id === 'virtual:vehicle-thumbs') return '\0' + id;
    },
    async load(id) {
      if (id !== '\0virtual:vehicle-thumbs') return;
      const entries = await Promise.all([...approvedIds].map(async car => {
        const file = path.resolve('public/media/rendered-cars', car.toLowerCase() + '-front-left.webp');
        this.addWatchFile(file);
        const bytes = await sharp(file).resize(96).webp({quality: 65, alphaQuality: 70}).toBuffer();
        return [car, 'data:image/webp;base64,' + bytes.toString('base64')];
      }));
      return 'export default ' + JSON.stringify(Object.fromEntries(entries));
    },
    async writeBundle(options) {
      if (!options.dir) throw Error('缺少展厅构建目录');
      await cp('public',options.dir,{recursive:true,filter: file => visibleAsset(path.relative('public', file))});
    },
  }], base: './',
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
    copyPublicDir: false, target: 'es2020', modulePreload: false,
    rollupOptions: {
      output: {
        assetFileNames: asset => {
          if (asset.originalFileNames.some(filename =>
            /^src\/game\/valley\/assets\/(?:(?:horizon|surfaces|pickup-front|bay-base)\.webp|(?:pickup|harbour|transit|island-cars)\.glb|toys\.mp3)$/.test(filename)
          )) return 'assets/valley/[name]-[hash][extname]';
          const packaged = asset.originalFileNames.map(filename =>
            /^src\/assets\/(story-books|voices|town|pages|talk)\/[\w-]+\.(?:webp|mp3)$/.exec(filename)?.[1],
          ).find(Boolean);
          return `assets/${packaged ? `${packaged}/` : ''}[name]-[hash][extname]`;
        },
      },
    },
  },
});
