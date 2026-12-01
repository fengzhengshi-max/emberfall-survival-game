// Local static server for playtesting Emberfall: `node serve.ts`
// serves game/ at / and screenshots/ at /screenshots/ on port 8080.
// Standard library only; no external requests are made.
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const PORT = 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

const server = createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://localhost');
  let path = decodeURIComponent(url.pathname);
  if (path === '/') path = '/index.html';
  // Try game/ first, then screenshots/ (for /screenshots/*.jpg).
  const candidates = [join(here, 'game', path), join(here, path)];
  const file = candidates.find((c) => {
    const n = normalize(c);
    return (n.startsWith(join(here, 'game')) || n.startsWith(join(here, 'screenshots'))) && existsSync(n);
  });
  if (!file) {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('not found\n');
    return;
  }
  res.writeHead(200, {
    'content-type': TYPES[extname(file)] || 'application/octet-stream',
    'cache-control': 'no-store', // dev server: never serve a stale build
  });
  res.end(readFileSync(file));
});

server.listen(PORT, () => {
  console.log(`Emberfall dev server: http://localhost:${PORT}/`);
});
