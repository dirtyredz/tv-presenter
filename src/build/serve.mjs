// Local preview server for dist/site: `node src/build/serve.mjs [port]` (localhost only).
// Mirrors the ANU Caddy headers that matter: no-cache on JSON, noindex.
import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const site = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist', 'site');
const port = Number(process.argv[2]) || 8098;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.mp4': 'video/mp4', '.txt': 'text/plain'
};

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  let file = normalize(join(site, path));
  if (!file.startsWith(site + sep) && file !== site) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) { res.writeHead(404).end('not found'); return; }
  const ext = extname(file).toLowerCase();
  const headers = { 'Content-Type': types[ext] || 'application/octet-stream', 'X-Robots-Tag': 'noindex, nofollow' };
  if (ext === '.json') headers['Cache-Control'] = 'no-cache';
  res.writeHead(200, headers);
  createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`preview: http://localhost:${port}/ (Ctrl+C to stop)`));
