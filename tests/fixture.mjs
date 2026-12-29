import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
export async function fixture() {
  mkdirSync('test-results', { recursive: true });
  const env = {
    ...process.env,
    PORT: '0',
    HOST: '127.0.0.1',
    COOKIE_SECURE: 'false',
    SMTP_URL: '',
    CAMPUS_DB: 'test-results/' + randomUUID() + '.sqlite',
  };
  const cli = (...args) =>
    execFileSync(process.execPath, ['server/admin.mjs', ...args], {
      env,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    })
      .trim()
      .split(' ')
      .at(-1);
  const password = cli();
  const server = spawn(process.execPath, ['server/index.mjs'], {
    env,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const [line] = await once(server.stdout, 'data');
  return { base: String(line).trim().split(' ').at(-1), password, cli, stop: () => server.kill() };
}
