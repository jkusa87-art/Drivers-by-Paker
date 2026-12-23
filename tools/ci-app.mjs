// Uruchamia zainstalowany program i klika w nim jak użytkownik (Chrome DevTools Protocol).
import { spawn } from 'node:child_process'; import fs from 'node:fs';
const p = spawn(process.argv[2], ['--remote-debugging-port=9333', '--enable-logging'], { stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; p.stdout.on('data', (d) => { log += d; }); p.stderr.on('data', (d) => { log += d; });
p.on('error', (e) => console.log('Error: start', e.message)); p.on('exit', (c, s) => console.log('Error: koniec procesu', c, s));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let t; for (let i = 0; i < 60 && !t; i++) { await wait(1000); try { t = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((x) => x.type === 'page'); } catch { /* jeszcze nie działa */ } }
if (!t) { let raw = ''; try { raw = await (await fetch('http://127.0.0.1:9333/json')).text(); } catch (e) { raw = String(e.cause || e); } throw new Error('program się nie uruchomił: ' + raw.replace(/\s+/g, ' ') + ' LOG ' + log.replace(/\s+/g, ' ').slice(0, 3000)); }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
let n = 0; const q = new Map(); ws.onmessage = (m) => { const d = JSON.parse(m.data); if (q.has(d.id)) { q.get(d.id)(d.result); q.delete(d.id); } };
const cdp = (method, params = {}) => new Promise((r) => { q.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })); });
const js = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, returnByValue: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
const until = async (e, what, s = 120) => { for (let i = 0; i < s; i++) { if (await js(e)) { console.log('ok ', what); return; } await wait(1000); } throw new Error(what + ' / ' + await js("document.body.innerText.slice(0,1500)")); };
const shot = async (f) => { fs.mkdirSync('shots', { recursive: true }); fs.writeFileSync(`shots/${f}.png`, Buffer.from((await cdp('Page.captureScreenshot')).data, 'base64')); };
const E = (s) => `!document.querySelector('${s}').hidden`;
await until("!!document.querySelector('#btnGo') && !document.querySelector('#btnGo').disabled", 'skan po uruchomieniu');
console.log(await js("document.querySelector('#appName').textContent+' | '+document.querySelector('#pcName').textContent+' | '+document.querySelector('#pcInfo').textContent"));
if (!await js("document.querySelectorAll('.pc .st-ok, .pc .st-bad').length>1 && document.querySelectorAll('.schema-list button').length>1")) throw new Error('schemat komputera'); console.log(await js("[...document.querySelectorAll('.schema-list button')].map(b=>b.className+' '+b.innerText.replace(/\\n/g,' | ')).join('; ')"));
await js("document.querySelector('#btnGo').click()"); await wait(500); await until("document.querySelector('#status').hidden", 'wyszukiwanie'); if (await js(E('#error'))) throw new Error(await js("document.querySelector('#error').textContent")); await shot('sterowniki');
await js("document.querySelector('[data-tab=pack]').click()"); await until("/\\d/.test(document.querySelector('#planInfo').textContent)", 'plan paczki'); await shot('przed-formatem');
await js("document.querySelector('[data-tab=guard]').click()"); await until("document.querySelector('#guardStatus').hidden", 'ochrona'); await js("document.querySelector('#btnCheck').click()"); await until("document.querySelectorAll('#checkList li').length>=4", 'kontrola'); await shot('ochrona');
await js("document.querySelector('[data-tab=other]').click();document.querySelector('#otherQ').value='Latitude 5420';document.querySelector('#otherForm button').click()"); await until("document.querySelectorAll('[data-pack]').length>0", 'katalogi'); await shot('inny-komputer');
if (await js("!!document.querySelector('#otherList .hint')")) throw new Error('niepełny katalog');
ws.close(); p.kill(); process.exit(0);
