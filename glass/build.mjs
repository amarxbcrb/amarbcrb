// Compile le pont + le moteur Liquid Glass UI en un seul fichier pour le site : ../assets/glass.js
import { build } from 'esbuild';
await build({
  entryPoints: ['src/pont.tsx'],
  outfile: '../assets/glass.js',
  bundle: true, minify: true, format: 'esm', target: ['es2022'],
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'eof', logLevel: 'info',
  banner: { js: '/* Liquid Glass UI (MIT, github.com/bilalgursen/liquid-glass) + React (MIT). Généré par glass/build.mjs, ne pas modifier à la main. */' },
});
