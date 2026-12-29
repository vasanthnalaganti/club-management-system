import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { z } from 'zod';
import { atomic, ensure } from './db.mjs';
import { auth, current } from './auth.mjs';
import { change, snapshot } from './campus.mjs';
const dev = process.argv.includes('--dev');
const port = Number(process.env.PORT || (dev ? 5173 : 4173));
const host = process.env.HOST || '127.0.0.1';
const rates = new Map();
const authRoutes = ['register', 'login', 'logout', 'password', 'forgot', 'reset'];
function limit(ip) {
  const now = Date.now();
  for (const [k, v] of rates) if (v.until <= now) rates.delete(k);
  const bucket = rates.get(ip) || { until: now + 60000, count: 0 };
  rates.set(ip, bucket);
  ensure(++bucket.count <= 25, 'Too many attempts. Try again in one minute.', 429);
}
async function api(req, res, path) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  let user;
  if (path === '/api/state' && req.method === 'GET') user = current(req);
  else {
    ensure(
      req.method === 'POST' && req.headers['content-type']?.split(';')[0] === 'application/json',
      'Send a JSON POST request.',
      400,
    );
    ensure(!req.headers.origin || new URL(req.headers.origin).host === req.headers.host);
    const action = path.slice(5);
    if (authRoutes.includes(action) || action === 'checkin') limit(req.socket.remoteAddress);
    const chunks = [];
    let n = 0;
    for await (const chunk of req) {
      n += chunk.length;
      ensure(n <= 256000, 'Request too large.', 413);
      chunks.push(chunk);
    }
    let data;
    try {
      data = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      ensure(false, 'Invalid JSON.', 400);
    }
    ensure(data && typeof data === 'object', 'Missing request data.', 400);
    if (authRoutes.includes(action)) user = await auth(action, data, req, res);
    else {
      atomic(() => change(action, data, current(req)));
      user = current(req);
    }
  }
  res.end(JSON.stringify(snapshot(user)));
}
const mime = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};
async function serve(path, res) {
  const file = extname(path) ? path : '/index.html';
  ensure(
    /^\/(assets\/)?[\w.-]+$/.test(file) && Object.hasOwn(mime, extname(file)),
    'File not found.',
    404,
  );
  const bytes = await readFile('dist' + file).catch(() => null);
  ensure(bytes, 'File not found. Run npm run build first.', 404);
  res.setHeader('Content-Type', mime[extname(file)]);
  res.end(bytes);
}
const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path.startsWith('/api/')) await api(req, res, path);
    else if (vite) vite.middlewares(req, res);
    else await serve(path, res);
  } catch (error) {
    const issue = error instanceof z.ZodError ? error.issues[0] : null;
    const status = issue ? 400 : error.status || 500;
    if (status === 500) console.error(error);
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        error: issue
          ? issue.path.join(' ') + ' ' + issue.message
          : status === 500
            ? 'Request failed. Please try again.'
            : error.message,
      }),
    );
  }
});
const vite = dev
  ? await (
      await import('vite')
    ).createServer({
      server: {
        middlewareMode: true,
        hmr: { server },
        fs: {
          deny: [
            '.env',
            '.env.*',
            '**/.data/**',
            '**/test-results/**',
            '**/server/**',
            '**/*.sqlite*',
            '**/.git/**',
            '*.{crt,pem}',
          ],
        },
      },
    })
  : null;
server.listen(port, host, () =>
  console.log(`CampusSync running at http://${host}:${server.address().port}`),
);
