// Packages the production build as a shareable page: artifacts/app/index.html plus every built
// script and stylesheet (app.js, app.css, and lazily loaded chunks such as SVGO's), plus fonts.
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
const dist = new URL('../dist/', import.meta.url);
const out = new URL('../artifacts/app/', import.meta.url);
mkdirSync(out, { recursive: true });
// The build names files with a content hash (vite.config.ts). The page's own script and stylesheet are
// renamed to app.js and app.css so the published page keeps stable paths; lazily loaded chunks keep their
// hashed names, because the script imports them by those names (nothing imports the entry back).
const html = readFileSync(new URL('index.html', dist), 'utf8');
const entry = html.match(/src="\.\/([^"]+\.js)"/)[1], css = html.match(/href="\.\/([^"]+\.css)"/)[1];
const rename = (f) => (f === entry ? 'app.js' : f === css ? 'app.css' : f);
const files = [];
for (const f of readdirSync(dist).filter((f) => f.endsWith('.js') || f.endsWith('.css'))) {
  const to = rename(f);
  files.push(to);
  if (!f.endsWith('.js')) { copyFileSync(new URL(f, dist), new URL(to, out)); continue; }
  // Escape non-ASCII as \uXXXX: valid JavaScript in strings, regexes and identifiers, and some hosts
  // refuse files that contain characters such as U+FFFD literally.
  const src = readFileSync(new URL(f, dist), 'utf8');
  writeFileSync(new URL(to, out), src.replace(/[^\x00-\x7f]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`));
}
// Fonts (self-hosted woff2), copied as they are.
const fontsIn = new URL('fonts/', dist), fontsOut = new URL('fonts/', out);
mkdirSync(fontsOut, { recursive: true });
const fonts = readdirSync(fontsIn).filter((f) => f.endsWith('.woff2'));
for (const f of fonts) copyFileSync(new URL(f, fontsIn), new URL(f, fontsOut));
files.push(...fonts.map((f) => `fonts/${f}`));
writeFileSync(new URL('index.html', out), `<title>Construction Tool</title>
<link rel="stylesheet" href="app.css">
<div id="app"></div>
<script type="module" src="app.js"></script>
`);
console.log(`wrote artifacts/app: ${files.join(', ')}`);
