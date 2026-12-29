import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const csc = join(process.env.SystemRoot ?? '', 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'), windows = process.platform === 'win32' && existsSync(csc);
const PORT = 8290, HOME = `http://127.0.0.1:${PORT}`, big = Buffer.alloc(3_000_000, 'x');
let dir = '', exe = ''; const started: ChildProcess[] = [];
const start = (...args: string[]) => { const p = spawn(exe, ['--plain', '--port', String(PORT), ...args]); started.push(p); return p; };
const ended = (p: ChildProcess) => new Promise<number | null>((ok) => p.on('exit', ok));
const answers = async (url: string) => { for (let i = 0; i < 60; i++) { try { return await fetch(url); } catch { await new Promise((r) => setTimeout(r, 100)); } } throw new Error(`${url} never answered`); };
/** Sends the bytes as they are. fetch() would tidy up the path first. */
const raw = (text: string) => new Promise<string>((ok, no) => { const s = connect(PORT, '127.0.0.1', () => s.write(text)); let out = ''; s.on('data', (d) => (out += d)); s.on('close', () => ok(out)); s.on('error', no); });
const ask = (path: string, method = 'GET') => raw(`${method} ${path} HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n`);

// The program runs on Windows only, and so does this file. On GitHub it is skipped.
describe.skipIf(!windows)('the program of the offline copy', () => {
  beforeAll(async () => {
    dir = mkdtempSync(join(tmpdir(), 'labs-test-')); exe = join(dir, 'labs.exe');
    execFileSync(csc, ['/nologo', '/target:winexe', '/codepage:65001', `/out:${exe}`, '/r:System.Drawing.dll', '/r:System.Windows.Forms.dll', resolve('offline/Program.cs')]);
    mkdirSync(join(dir, 'files/games/one/assets'), { recursive: true }); mkdirSync(join(dir, 'files-of-others'));
    writeFileSync(join(dir, 'files/index.html'), '<p>مرحبًا'); writeFileSync(join(dir, 'files/games/one/index.html'), 'one'); writeFileSync(join(dir, 'files/games/one/assets/big.js'), big);
    writeFileSync(join(dir, 'secret.txt'), 'secret'); writeFileSync(join(dir, 'files-of-others/secret.txt'), 'secret');
    start('--room', '127.0.0.2'); await answers(HOME);
  }, 30_000);
  afterAll(async () => { await Promise.all(started.filter((p) => p.exitCode === null).map((p) => { const e = ended(p); p.kill(); return e; })); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); });

  it('hands out pages, programs and folders with their types', async () => {
    const r = await fetch(`${HOME}/?x=1`); expect(r.headers.get('content-type')).toBe('text/html; charset=utf-8'); expect(await r.text()).toBe('<p>مرحبًا'); expect(r.headers.get('cache-control')).toBe('no-cache');
    expect(await (await fetch(`${HOME}/games/one/`)).text()).toBe('one');
    const js = await fetch(`${HOME}/games/one/assets/big.js`); expect(js.headers.get('content-type')).toMatch('text/javascript'); expect(js.headers.get('cache-control')).toMatch('immutable'); expect((await js.arrayBuffer()).byteLength).toBe(big.length);
  });
  it('reports a missing file, so that the app can say that a game did not load', async () => { for (const p of ['/games/two/index.html', '/games', '/none.js']) expect((await fetch(HOME + p)).status).toBe(404); });
  it('never leaves its folder', async () => {
    for (const p of ['/../secret.txt', '/..%2fsecret.txt', '/%2e%2e/secret.txt', '/..%5csecret.txt', '/games/../../secret.txt', '/../files-of-others/secret.txt', '//../secret.txt', '/c:/windows/win.ini', '/C%3A%5Cwindows%5Cwin.ini', '/index.html::$DATA', '/%00', '/..;/secret.txt']) {
      const out = await ask(p); expect(out, p).toMatch(/^HTTP\/1\.1 404/); expect(out, p).not.toContain('secret');
    }
  });
  it('only reads', async () => { for (const m of ['POST', 'PUT', 'DELETE', 'OPTIONS']) expect(await ask('/', m)).toMatch(/^HTTP\/1\.1 405/); expect(await ask('/', 'HEAD')).toMatch(/^HTTP\/1\.1 200[^]*\r\n\r\n$/); });
  it('survives nonsense and endless headers', async () => {
    expect(await raw('hello\r\n\r\n')).toMatch(/^HTTP\/1\.1 400/); expect(await raw(`GET / HTTP/1.1\r\nX: ${'a'.repeat(17_000)}`).catch(() => '431')).toMatch('431'); expect((await fetch(HOME)).status).toBe(200);
  });
  it('serves a whole class at once, also while other browsers keep idle connections', async () => {
    const idle = Array.from({ length: 60 }, () => connect(PORT, '127.0.0.2'));
    const sizes = await Promise.all(Array.from({ length: 120 }, async (_, i) => (await (await fetch(`http://127.0.0.2:${PORT}/games/one/assets/big.js?${i}`)).arrayBuffer()).byteLength));
    expect(new Set(sizes)).toEqual(new Set([big.length])); idle.forEach((s) => s.destroy());
  }, 20_000);
  it('leaves the first one running when it is started twice', async () => { expect(await ended(start())).toBe(0); expect((await fetch(HOME)).status).toBe(200); });
  it('stops at once when the games are not next to it', async () => {
    const alone = join(dir, 'alone'); mkdirSync(alone); const copy = join(alone, 'labs.exe'); execFileSync('cmd', ['/c', 'copy', exe, copy]);
    const p = spawn(copy, ['--plain']); expect(await ended(p)).toBe(1);
  });
});
