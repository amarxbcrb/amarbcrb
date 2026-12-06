// Compile le moteur et les composants Liquid Glass UI pour le site :
//   ../assets/glass.js  (le pont + l'API utilisée par le site, React compris)
//   ../assets/glass.css (les classes Tailwind des composants)
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

await build({
  entryPoints: ['src/api.tsx'],
  outfile: '../assets/glass.js',
  bundle: true, minify: true, format: 'esm', target: ['es2022'],
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
  legalComments: 'eof', logLevel: 'info',
  banner: { js: '/* Liquid Glass UI (MIT, github.com/bilalgursen/liquid-glass), UI SDK et React (MIT). Généré par glass/build.mjs, ne pas modifier à la main. */' },
});

execFileSync('npx', ['@tailwindcss/cli', '-i', 'src/glass.css', '-o', '../assets/glass.css', '--minify'], { stdio: 'inherit' });
/* « invisible » sert aussi au site (champs de fichier cachés) : la classe du kit ne s'applique pas à eux */
const css = readFileSync('../assets/glass.css', 'utf8').replace(/(^|[}\s,])\.invisible\{/g, '$1.invisible:not(input){');
writeFileSync('../assets/glass.css', '/* Liquid Glass UI (MIT) : classes Tailwind des composants. Généré par glass/build.mjs. */\n' + css);
