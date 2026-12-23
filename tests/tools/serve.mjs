// The site from this computer, for a phone on the same Wi-Fi: node tests/tools/serve.mjs, and Ctrl+C to stop.
// Browsers keep sharing and copying for https. Try those with --https: its certificate is made on the spot, so the
// phone warns about it once. Gives out only files that git knows; anyone on the same Wi-Fi can open them meanwhile.

import http from 'node:http';
import http2 from 'node:http2';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url)), PORT = 8017;
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png' };

/** This computer's own addresses on its networks. */
const addresses = () => Object.values(os.networkInterfaces()).flat().filter((a) => a.family === 'IPv4' && !a.internal).map((a) => a.address);

function certificate() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kedi-key-')), key = path.join(dir, 'key.pem'), cert = path.join(dir, 'cert.pem');
  try {
    execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '30', '-subj', '/CN=Postcards from Kedi', '-addext', `subjectAltName=${['127.0.0.1', ...addresses()].map((a) => `IP:${a}`).join()}`], { stdio: 'ignore' });
    return { key: fs.readFileSync(key), cert: fs.readFileSync(cert) };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

/** Serve the site the way GitHub Pages does (HTTP/2 with https, gzip). @returns {Promise<{port: number, close(): void}>} */
export async function serve({ https = true, host = '127.0.0.1', port = 0, cache = 'max-age=600' } = {}) {
  const files = new Set(execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean));
  const answer = (req, res) => {
    let file = req.url;
    try { file = decodeURIComponent(file.split('?')[0]).replace(/^\//, ''); } catch { /* not an address: no file has that name */ }
    if (files.has(`${file}/index.html`)) { res.writeHead(301, { location: `/${file}/` }); res.end(); return; }
    if (!file || file.endsWith('/')) file += 'index.html';
    if (!files.has(file) || !fs.existsSync(ROOT + file)) { res.writeHead(404); res.end(); return; }
    const type = path.extname(file).slice(1), text = /html|js|css|svg/.test(type), body = fs.readFileSync(ROOT + file);
    res.writeHead(200, { 'content-type': MIME[type] || 'application/octet-stream', 'cache-control': cache, ...(text ? { 'content-encoding': 'gzip' } : {}) });
    res.end(text ? zlib.gzipSync(body) : body);
  };
  const server = https ? http2.createSecureServer({ ...certificate(), allowHTTP1: true }, answer) : http.createServer(answer);
  await new Promise((done, fail) => { server.once('error', fail); server.listen(port, host, done); });
  return { port: server.address().port, close: () => { server.close(); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const https = process.argv.includes('--https'), { port } = await serve({ https, host: '0.0.0.0', port: PORT, cache: 'no-store' });
  console.log(`Open one of these here and on a phone on the same Wi-Fi. Ctrl+C stops it.\n${addresses().map((a) => `  http${https ? 's' : ''}://${a}:${port}/next/`).join('\n') || '  No network found.'}`);
}
