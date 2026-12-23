// A real browser for the checks here: serves the site like GitHub Pages (HTTP/2, gzip) and drives a headless Chrome.
// Chrome comes from $CHROME, or from Playwright's cache. The certificate is made for each run. No dependencies.

import http2 from 'node:http2';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const KEYS = { Tab: 9, Enter: 13, Escape: 27, ' ': 32, End: 35, Home: 36, ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Backspace: 8 };
const MIME = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', woff2: 'font/woff2', png: 'image/png' };
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function findChrome() {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = path.join(os.homedir(), 'Library/Caches/ms-playwright');
  const found = fs.existsSync(cache) ? fs.readdirSync(cache, { recursive: true }).filter((f) => f.endsWith('/chrome-headless-shell')).sort() : [];
  if (!found.length) throw new Error('No Chrome found. Set CHROME to the path of a Chrome or Chromium.');
  return path.join(cache, found.at(-1));
}

/** Serve the site and start Chrome. @returns {{url, page(options), close()}} */
export async function open() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kedi-check-')), key = path.join(dir, 'key.pem'), cert = path.join(dir, 'cert.pem');
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', key, '-out', cert, '-days', '2', '-subj', '/CN=127.0.0.1'], { stdio: 'ignore' });
  const server = http2.createSecureServer({ key: fs.readFileSync(key), cert: fs.readFileSync(cert) }, (req, res) => {
    let file = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split('?')[0])));
    if (file.endsWith('/')) file += 'index.html';
    if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); res.end(); return; }
    const type = path.extname(file).slice(1), text = /html|js|css|svg/.test(type), body = fs.readFileSync(file);
    res.writeHead(200, { 'content-type': MIME[type] || 'application/octet-stream', 'cache-control': 'max-age=600', ...(text ? { 'content-encoding': 'gzip' } : {}) });
    res.end(text ? zlib.gzipSync(body) : body);
  });
  await new Promise((done) => { server.listen(0, '127.0.0.1', done); });

  const chrome = spawn(findChrome(), ['--remote-debugging-port=0', `--user-data-dir=${path.join(dir, 'profile')}`, '--ignore-certificate-errors', '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const address = await new Promise((done, fail) => {
    let out = '';
    chrome.stderr.on('data', (d) => { out += d; const m = out.match(/ws:\/\/\S+/); if (m) done(m[0]); });
    chrome.on('exit', () => fail(new Error(`Chrome stopped: ${out}`)));
  });
  const socket = new WebSocket(address), waiting = new Map(), listeners = new Set();
  await new Promise((done) => { socket.onopen = done; });
  socket.onmessage = (e) => {
    const m = JSON.parse(e.data), call = waiting.get(m.id);
    if (!call) { listeners.forEach((fn) => fn(m)); return; }
    waiting.delete(m.id);
    if (m.error) call.fail(new Error(`${call.method}: ${m.error.message}`)); else call.done(m.result);
  };
  let calls = 0;
  const send = (method, params = {}, sessionId) => new Promise((done, fail) => { const id = ++calls; waiting.set(id, { done, fail, method }); socket.send(JSON.stringify({ id, method, params, sessionId })); });

  /** A page in a context of its own, with its own storage. `before` is script that runs before the page's. */
  async function page({ width = 390, height = 844, dpr = 3, cpu = 1, net = null, reduced = false, before = '' } = {}) {
    const { browserContextId } = await send('Target.createBrowserContext');
    const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (method, params) => send(method, params, sessionId), requests = new Map(), errors = [];
    const listen = (m) => {
      if (m.sessionId !== sessionId) return;
      const p = m.params;
      if (m.method === 'Network.requestWillBeSent') requests.set(p.requestId, { url: p.request.url, from: p.timestamp });
      if (m.method === 'Network.responseReceived' && p.response.status >= 400) errors.push(`${p.response.status} ${p.response.url}`);
      if (m.method === 'Network.loadingFinished') Object.assign(requests.get(p.requestId) ?? {}, { bytes: p.encodedDataLength, to: p.timestamp });
      if (m.method === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description || p.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' '));
    };
    listeners.add(listen);
    await Promise.all(['Page', 'Network', 'Runtime'].map((d) => s(`${d}.enable`)));
    const mobile = width < 900 || height < 500;
    await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: dpr, mobile });
    await s('Emulation.setTouchEmulationEnabled', { enabled: mobile });
    if (reduced) await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    if (cpu > 1) await s('Emulation.setCPUThrottlingRate', { rate: cpu });
    if (net) await s('Network.emulateNetworkConditions', { offline: false, latency: net.rtt, downloadThroughput: net.down * 125000, uploadThroughput: net.up * 125000 });
    if (before) await s('Page.addScriptToEvaluateOnNewDocument', { source: before });
    const evaluate = async (expression) => {
      const { result, exceptionDetails } = await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
      return result.value;
    };
    const until = async (expression, seconds = 10) => {
      for (const end = Date.now() + seconds * 1000; Date.now() < end; await sleep(50)) { const v = await evaluate(expression).catch(() => null); if (v) return v; }
      return null;
    };
    return {
      s, requests, errors, evaluate, until,
      go: (to) => s('Page.navigate', { url: to }), reload: () => s('Page.reload'),
      async press(key, modifiers = 0) { for (const type of ['keyDown', 'keyUp']) await s('Input.dispatchKeyEvent', { type, key, code: key === ' ' ? 'Space' : key, modifiers, windowsVirtualKeyCode: KEYS[key], ...(type === 'keyDown' && { Enter: '\r', ' ': ' ' }[key] ? { text: { Enter: '\r', ' ': ' ' }[key] } : {}) }); },
      type: (text) => s('Input.insertText', { text }),
      /** A finger or a mouse, down and along these points of the window, and up. */
      async drag(points) {
        const at = (type, [x, y]) => s('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1 });
        await at('mousePressed', points[0]); for (const point of points.slice(1)) await at('mouseMoved', point); await at('mouseReleased', points.at(-1));
      },
      /** Tap the middle of what a selector finds, as a finger does; `at` picks another point, 0 to 1. */
      async tap(selector, at = [0.5, 0.5]) {
        const where = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width * ${at[0]}, r.top + r.height * ${at[1]}]; })()`);
        if (!where) throw new Error(`Nothing to tap: ${selector}`);
        const [x, y] = where, mouse = (type, more) => s('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...more });
        await mouse('mousePressed'); await mouse('mouseReleased');
      },
      async shot(file) { fs.writeFileSync(file, Buffer.from((await s('Page.captureScreenshot', { format: 'png' })).data, 'base64')); },
      async close() { listeners.delete(listen); await send('Target.disposeBrowserContext', { browserContextId }); },
    };
  }
  return {
    url: `https://127.0.0.1:${server.address().port}/`, page,
    async close() {
      const gone = new Promise((done) => { chrome.on('exit', done); });
      socket.close(); chrome.kill(); server.close(); await gone;
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}
