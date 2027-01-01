// dist/ 를 크롬으로 한 번 돌려 본다. 끝나면 서버와 크롬을 끈다. node tools/look.mjs 저장할폴더 단계파일.mjs [너비 높이]
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import os from 'node:os'; import { pathToFileURL } from 'node:url';
const [, , out, steps, W = '390', H = '844'] = process.argv, T = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2' };
fs.mkdirSync(out, { recursive: true });
const srv = http.createServer((q, r) => { let p = path.join('dist', decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[p.split('.').pop()] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }).listen(0, '127.0.0.1');
await new Promise((r) => srv.once('listening', r));
const base = `http://127.0.0.1:${srv.address().port}/`, port = 9300 + Math.floor(Math.random() * 500), prof = fs.mkdtempSync(path.join(os.tmpdir(), 'mot-')), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--no-first-run', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
const quit = async (n) => { chrome.kill(); srv.close(); await sleep(400); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {} process.exit(n); };
setTimeout(() => { console.log('시간 넘음'); quit(1); }, 58000);
let t; for (let i = 0; i < 100 && !t; i++) { await sleep(150); try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch {} }
const ws = new WebSocket(t.webSocketDebuggerUrl), wait = new Map(); let id = 0; await new Promise((r) => (ws.onopen = r));
ws.onmessage = (e) => { const m = JSON.parse(e.data); if (wait.has(m.id)) { wait.get(m.id)(m.result ?? m.error); wait.delete(m.id); } else if (m.method === 'Runtime.exceptionThrown') console.log('오류', m.params.exceptionDetails.exception?.description?.slice(0, 300) ?? m.params.exceptionDetails.text); };
const c = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (x) => { const r = await c('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) console.log('오류', x.slice(0, 60), r.exceptionDetails.exception?.description?.slice(0, 200)); return r.result?.value; };
const shot = async (n) => fs.writeFileSync(`${out}/${n}.png`, Buffer.from((await c('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
const until = async (x, ms = 15000) => { const s = Date.now(); while (Date.now() - s < ms) { if (await ev(x)) return true; await sleep(60); } console.log('안 나옴', x); return false; };
const go = async (u) => { await c('Page.navigate', { url: base + u }); await sleep(700); };
const size = (w, h) => c('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: +(process.env.DPR ?? 1), mobile: w < 600 });
await c('Page.enable'); await c('Runtime.enable'); await c('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: +(process.env.DPR ?? 1), mobile: +W < 600 });
await (await import(pathToFileURL(steps).href)).default({ go, size, ev, shot, until, sleep, log: console.log });
await quit(0);
