import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { capture } from './capture.js';
import { library } from './library.js';

const examples = await library();
const assets = new Map([
  ['/', 'web/index.html'],
  ['/styles.css', 'web/styles.css'],
  ['/app.js', 'web/app.js'],
  ['/formats.js', 'web/formats.js'],
  ['/mark.svg', 'web/mark.svg'],
  ['/inter.woff2', 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'],
  ...examples.map(({ image }) => [image, image.slice(1)]),
]);
const types = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.jpg': 'image/jpeg',
};

export function createApp() {
  let busy = false;
  return createServer(async (req, res) => {
    const host = '127.0.0.1:' + req.socket.localPort;
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    };
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
    );
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.headers.host !== host) return send(403, { error: 'Use http://' + host });
    if (req.method === 'GET') {
      if (req.url === '/library') return send(200, examples);
      const file = assets.get(req.url);
      if (file) {
        try {
          const bytes = await readFile(new URL('../' + file, import.meta.url));
          res.writeHead(200, { 'Content-Type': types[extname(file)] });
          return res.end(bytes);
        } catch {
          return send(500, { error: 'Could not load asset.' });
        }
      }
    }
    if (req.method !== 'POST' || req.url !== '/capture') return send(404, { error: 'Not found' });
    if (
      req.headers.origin !== 'http://' + host ||
      req.headers['content-type'] !== 'application/json'
    ) {
      return send(403, { error: 'Use the local UISwap app.' });
    }
    if (busy) return send(429, { error: 'Another capture is in progress. Try again shortly.' });
    busy = true;
    try {
      let body = '';
      req.setEncoding('utf8');
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 8192) return send(413, { error: 'URL too long.' });
      }
      const { url } = JSON.parse(body);
      send(200, await capture(url, { preview: true }));
    } catch (err) {
      send(400, {
        error: err instanceof SyntaxError ? 'Invalid request.' : err.message.split('\n')[0],
      });
    } finally {
      busy = false;
    }
  });
}
