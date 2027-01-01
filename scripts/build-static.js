// Builds a hosted, read-only copy of UISwap in dist/. Live capture needs local
// Chrome, so the hosted page links to the setup steps instead of the URL form.
//
// Deploy: node scripts/build-static.js && npx wrangler deploy --assets dist --name uiswap --compatibility-date 2025-01-01
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { library } from '../src/library.js';

const root = new URL('../', import.meta.url);
const dist = new URL('dist/', root);
const read = (path) => readFile(new URL(path, root), 'utf8');
const write = (path, text) => writeFile(new URL(path, dist), text);

function swap(text, from, to) {
  if (text.split(from).length !== 2) throw new Error('Expected one match: ' + String(from));
  return text.replace(from, () => to);
}

await rm(dist, { recursive: true, force: true });
await mkdir(new URL('examples/', dist), { recursive: true });

const entries = await library();
await write('library.json', JSON.stringify(entries));
for (const { image } of entries)
  await cp(new URL(image.slice(1), root), new URL(image.slice(1), dist));
for (const name of ['formats.js', 'mark.svg'])
  await cp(new URL('web/' + name, root), new URL(name, dist));
const inter = 'node_modules/@fontsource-variable/inter/';
await cp(new URL(inter + 'files/inter-latin-wght-normal.woff2', root), new URL('inter.woff2', dist));
await write('licenses.txt', (await read('LICENSE')) + '\n\nInter font\n\n' + (await read(inter + 'LICENSE')));

let html = await read('web/index.html');
html = swap(
  html,
  /<form id="capture">[\s\S]*?<\/form>/,
  `<a
          class="primary run"
          href="https://github.com/creativerezz/uiswap#run-locally"
          target="_blank"
          rel="noopener"
          data-icon="arrow"
          >Run locally</a
        >
        <p class="note">
          Extracting a site uses Chrome on your computer. Browse, compare and download the examples
          here.
        </p>`,
);
html = swap(html, /\n    <\/footer>/, '\n      <a href="/licenses.txt">Licenses</a>\n    </footer>');
await write('index.html', html);

let app = await read('web/app.js');
app = swap(app, /find\('#url'\)\.oninput = [\s\S]*?\n};\n/, '');
app = swap(app, /find\('#capture'\)\.onsubmit = [\s\S]*?\n};\n/, '');
app = swap(app, "fetch('/library')", "fetch('/library.json')");
app = swap(
  app,
  'Could not load examples. Restart the local server and refresh.',
  'Could not load examples. Refresh to try again.',
);
await write('app.js', app);

await write(
  'styles.css',
  (await read('web/styles.css')) +
    `.run {
  flex-direction: row-reverse;
  gap: 13px;
}
.run svg {
  width: 19px;
  height: 19px;
}
.hero .note {
  margin: 18px auto 0;
  font-size: 14px;
}
`,
);

await write(
  '_headers',
  `/*
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'
  Cross-Origin-Resource-Policy: same-origin
  X-Content-Type-Options: nosniff
`,
);
console.log('Built dist/ with ' + entries.length + ' examples');
