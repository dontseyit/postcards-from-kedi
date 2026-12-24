// The server that phones on the same Wi-Fi may ask for anything. Run with node tests/run.mjs.

import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import { serve } from './tools/serve.mjs';

/** Ask for a path exactly as written; fetch would tidy it up first. */
const ask = (port, path, method = 'GET') => new Promise((done, fail) => {
  http.request({ port, path, method, host: '127.0.0.1', agent: false }, (res) => { let body = ''; res.on('data', (d) => { body += d; }); res.on('end', () => done({ status: res.statusCode, body, type: res.headers['content-type'] })); }).on('error', fail).end();
});

export default [
  ['the server gives out the site and nothing else on this computer', async () => {
    const loose = new URL('../shots/not-in-git.txt', import.meta.url);
    fs.mkdirSync(new URL('.', loose), { recursive: true }); fs.writeFileSync(loose, 'mine');
    const site = await serve({ https: false });
    try {
      const page = await ask(site.port, '/?debug');
      assert.deepEqual([page.status, page.type], [200, 'text/html; charset=utf-8']);
      assert.equal((await ask(site.port, '/old')).status, 301, 'a folder without its slash, as GitHub Pages does it');
      for (const path of ['/shots/not-in-git.txt', '/.git/config', '/.claude/settings.local.json', '/../../../../../etc/passwd', '/next/%2e%2e/.git/config', '/next/..%2f.git/config', '//etc/passwd', '/%zz', '/%00', '*', '/constructor']) assert.equal((await ask(site.port, path)).status, 404, path);
      for (const path of ['/', '/old/', '/next/']) assert.equal((await ask(site.port, path)).status, 200, path);
    } finally { site.close(); fs.rmSync(loose); }
  }],
];
