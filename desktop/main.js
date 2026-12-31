'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, clipboard } = require('electron');
require('./menu-pol.js'); // Wklej pod prawym przyciskiem
const idle = require('./zajete.js'); // przed pierwszym ipcMain.handle
const fs = require('fs');
const path = require('path');
const { run, PS_DIR } = require('./lib/run');
const { match } = require('./lib/match');
const vendors = require('./lib/vendors');
const { parts } = require('./lib/parts');
const { chips } = require('./lib/chips');
const pack = require('./lib/pack');
const catalog = require('./lib/catalog');
const demo = require('./lib/demo');
const { undoable, settle } = require('./lib/history');

const WIN = process.platform === 'win32';
const SITE = 'https://pakersoft.com/';
const MAIL = 'pakersoft@gmail.com';
const data = (...p) => path.join(app.getPath('userData'), ...p);
let win = null, shot = null, busy = '', scan = null, updates = [], state = null, store = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 840, minWidth: 820, minHeight: 600, backgroundColor: '#455a64',
    title: 'Drivers by Paker', icon: path.join(__dirname, 'build', 'icon.png'), autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.removeMenu();
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; });
  // Przerwana instalacja sterownika może zostawić komputer bez sieci albo obrazu.
  win.on('close', (e) => { if (busy === 'write') { e.preventDefault(); send('blocked'); } });
  win.on('closed', () => { win = null; });
}
const send = (type, d) => { if (win && !win.isDestroyed()) win.webContents.send('event', { type, data: d }); };

// jedna praca naraz
const job = (kind, fn) => async (_e, ...a) => {
  if (busy) throw new Error('Program jest zajęty. Poczekaj na koniec bieżącej pracy.');
  busy = kind;
  try { return await fn(...a); } finally { busy = ''; }
};

function view() {
  const m = match(scan.devices, updates);
  for (const d of m.devices) { d.chip = vendors.chipVendor(d.ids); d.catalog = !!d.ids.length; }
  state = { pc: scan.pc, info: vendors.describe(scan.pc), ...m, chips: chips(m.devices), parts: parts(m.devices), demo: !WIN };
  return state;
}
async function readScan() {
  scan = WIN ? await run('scan.ps1', undefined, undefined, { timeout: 180000 }) : demo.scan;
  const h = readHistory(); if (settle(h, scan.devices)) try { writeHistory(h); } catch { /* spróbujemy przy następnym skanie */ }
}

ipcMain.handle('scan', job('read', async () => { await readScan(); updates = []; return view(); }));
// urządzenia, które nie odpowiadają: Windows uruchamia je od nowa i jeszcze raz przegląda sprzęt
ipcMain.handle('rescan', job('read', async () => {
  const list = state ? state.devices.filter((d) => d.group === 'issue' && d.code !== 24).map((d) => d.id) : [];
  if (WIN) await run('rescan.ps1', { devices: list }, undefined, { timeout: 120000 });
  await readScan(); return view();
}));
ipcMain.handle('search', job('read', async () => {
  if (!scan) await readScan();
  updates = WIN ? [].concat((await run('search.ps1', undefined, undefined, { timeout: 600000 })).updates || []) : demo.updates;
  return view();
}));

const readHistory = () => { try { const h = JSON.parse(fs.readFileSync(data('history.json'), 'utf8')); return Array.isArray(h) ? h : []; } catch { return []; } };
const writeHistory = (h) => { fs.mkdirSync(data(), { recursive: true }); fs.writeFileSync(data('history.json.tmp'), JSON.stringify(h, null, 1)); fs.renameSync(data('history.json.tmp'), data('history.json')); };

ipcMain.handle('install', job('write', async ({ ids, restore, withoutRestore }) => {
  if (!state) throw new Error('Najpierw znajdź sterowniki.');
  const items = [];
  for (const d of state.devices) for (const u of [d.best, ...d.extras]) if (u && ids.includes(u.id) && !items.some((i) => i.id === u.id)) items.push({ id: u.id, device: d.id, name: d.name, version: u.version, old: d.version });
  for (const u of state.loose) if (u.kind !== 'firmware' && ids.includes(u.id) && !items.some((i) => i.id === u.id)) items.push({ id: u.id, device: '', name: u.title, version: u.version, old: '' });
  if (!items.length) throw new Error('Nie wybrano żadnego sterownika.');
  if (!WIN) return { results: items.map((i) => ({ ...i, ok: true })), reboot: true };
  const save = (r) => {
    const i = items.find((x) => x.id === r.id);
    // zapis po każdym sterowniku: cofnięcie ma działać także po nagłym wyłączeniu
    if (r.ok) writeHistory([{ at: new Date().toISOString(), name: i.name, version: i.version, old: i.old, update: r.id, device: r.device, oldInf: r.oldInf, oldVer: r.oldVer, newInf: r.newInf, backup: r.backup }, ...readHistory()].slice(0, 200));
  };
  const out = await run('install.ps1', { restore: !!restore, withoutRestore: !!withoutRestore, backupDir: data('backup'), items: items.map(({ id, device }) => ({ id, device })) }, (t, d) => {
    if (t === 'item') { save(d); return; }
    if (t === 'step') send('install', { ...d, total: items.length, name: d.index === undefined ? '' : items[d.index].name });
  });
  return { ...out, results: [].concat(out.results || []).map((r) => ({ ...items.find((i) => i.id === r.id), ...r })) };
}));

ipcMain.handle('history', () => readHistory().map((h) => ({ ...h, canUndo: undoable(h) })));
ipcMain.handle('undo', job('write', async (at) => {
  const h = readHistory(), item = h.find((x) => x.at === at);
  if (!item || !undoable(item)) throw new Error('Tej zmiany nie da się cofnąć automatycznie.');
  const r = await run('undo.ps1', { device: item.device, oldInf: item.oldInf, oldVer: item.oldVer || item.old || '', newInf: item.newInf, backup: item.backup });
  item.undone = r.state; writeHistory(h);
  return { ...r, update: item.update || '' };
}));

// ───── Ochrona: blokada podmiany i kontrola bezpieczeństwa ─────
let demoGuard = { policy: false, hidden: [] };
const guard = (req) => (WIN ? run('guard.ps1', req, undefined, { timeout: 600000 }) : Promise.resolve((demoGuard = req.op === 'policy' ? { ...demoGuard, policy: req.on } : req.op === 'hide' ? { ...demoGuard, hidden: req.on ? [...demoGuard.hidden, { id: req.id, title: (updates.find((u) => u.id === req.id) || {}).title }] : demoGuard.hidden.filter((h) => h.id !== req.id) } : demoGuard)));
const listed = (g) => ({ policy: !!g.policy, hidden: [].concat(g.hidden || []) });
ipcMain.handle('guard:status', job('read', async (list) => listed(await guard({ op: 'status', list: !!list }))));
ipcMain.handle('guard:policy', job('read', async (on) => listed(await guard({ op: 'policy', on: !!on }))));
ipcMain.handle('guard:hide', job('read', async ({ id, on }) => {
  const g = listed(await guard({ op: 'hide', id: String(id), on: !!on, list: true }));
  if (on) updates = updates.filter((u) => u.id !== id);
  return { ...g, state: scan ? view() : null };
}));
ipcMain.handle('check', job('read', async () => {
  const c = WIN ? await run('check.ps1', undefined, undefined, { timeout: 180000 }) : demo.check;
  const unsigned = scan ? scan.devices.filter((d) => d.signed === false && d.version).map((d) => d.name) : [];
  return { ...c, blocked: [].concat(c.blocked || []), unsigned };
}));

// ───── Paczki do innego komputera: katalogi Dell, HP i Lenovo ─────
let packs = null, missing = [];
ipcMain.handle('catalog:search', job('read', async (query) => {
  const file = data('catalog', 'catalog.json');
  if (!packs) {
    let age = Infinity; try { age = Date.now() - fs.statSync(file).mtimeMs; } catch { /* jeszcze nie pobrano */ }
    if (WIN && age > 7 * 864e5) {
      fs.mkdirSync(path.dirname(file), { recursive: true });
      try {
        missing = [].concat((await run('catalog.ps1', { dir: path.dirname(file) }, undefined, { timeout: 300000 })).failed || []);
        // niepełny katalog odświeżamy przy następnym uruchomieniu, a nie za tydzień
        if (missing.length) fs.utimesSync(file, new Date(0), new Date(0));
      } catch (e) { if (age === Infinity) throw e; }
    }
    packs = WIN ? [].concat(JSON.parse(fs.readFileSync(file, 'utf8'))) : demo.packs;
  }
  return { ...catalog.search(packs, String(query).slice(0, 100)), missing };
}));

// ───── Paczka „Przed formatem” ─────
const listOf = (printers) => pack.choose(store, scan.devices, { printers });
ipcMain.handle('pack:plan', job('read', async () => {
  if (!scan) await readScan();
  store = WIN ? [].concat((await run('store.ps1', undefined, undefined, { timeout: 600000 })).drivers || []) : demo.drivers;
  const sum = (l) => ({ count: l.length, size: l.reduce((a, d) => a + (d.size || 0), 0) });
  return { base: sum(listOf(false)), all: sum(listOf(true)) };
}));
ipcMain.handle('pack:create', job('write', async ({ printers, online, text, readme, polish }) => {
  if (!store) throw new Error('Najpierw odczytaj sterowniki.');
  const pick = await dialog.showOpenDialog(win, { properties: ['openDirectory', 'createDirectory'] });
  if (pick.canceled || !pick.filePaths[0]) return null;
  const list = listOf(printers), ups = [];
  // z sieci dokładamy tylko to, czego brakuje, i co nie wymaga osobnej licencji
  if (online && state) for (const d of state.devices) if (d.best && d.best.kind === 'missing' && !d.best.eula && !ups.some((u) => u.id === d.best.id)) ups.push({ ...d.best, name: d.name });
  const need = list.reduce((a, d) => a + d.size, 0) + ups.reduce((a, u) => a + u.size * 3, 0) + 20e6;
  const fsInfo = await fs.promises.statfs(pick.filePaths[0]);
  if (fsInfo.bavail * fsInfo.bsize < need) throw new Error('Za mało miejsca w wybranym folderze.');
  const info = vendors.describe(scan.pc);
  const dir = pack.freeName(pick.filePaths[0], pack.safeName(`Drivers ${info.name}`) + ' ' + new Date().toISOString().slice(0, 10));
  fs.mkdirSync(dir);
  let r;
  if (WIN) r = await run('export.ps1', { dir, infs: list.map((d) => d.inf), updates: ups.map((u) => u.id) }, (t, d) => { if (t === 'step') send('pack', { ...d, name: (list.find((x) => x.inf === d.name) || {}).original || (ups.find((u) => u.id === d.name) || {}).name || d.name }); });
  else r = { done: list.map((d) => ({ key: d.inf, dir: 'drivers\\' + d.inf.replace('.inf', '') })), failed: [] };
  const done = [].concat(r.done || []), failed = [].concat(r.failed || []);
  if (!done.length) throw new Error('Nie udało się zapisać żadnego sterownika.');
  const label = (key) => { const d = list.find((x) => x.inf === key), u = ups.find((x) => x.id === key); return d ? { name: `${d.provider} ${d.original} ${d.version}`, cls: d.cls } : { name: u.title, cls: u.cls }; };
  const cmd = polish ? 'INSTALUJ.cmd' : 'INSTALL.cmd';
  pack.writeFiles(dir, path.join(PS_DIR, 'pack-install.ps1'), { format: 1, created: new Date().toISOString(), pc: info.name, model: scan.pc.model, os: scan.pc.os, text, drivers: done.map((d) => ({ dir: d.dir, ...label(d.key) })) }, String(readme).replace('{folder}', path.basename(dir)), cmd);
  return { dir, count: done.length, cmd, failed: failed.map((k) => label(k).name) };
}));
ipcMain.handle('pack:pick', job('read', async () => {
  const pick = await dialog.showOpenDialog(win, { properties: ['openDirectory'] });
  if (pick.canceled || !pick.filePaths[0]) return null;
  if (!scan) await readScan();
  const info = pack.readPack(pick.filePaths[0]);
  packDir = pick.filePaths[0];
  return { pc: String(info.pc), count: info.drivers.length, other: info.model !== scan.pc.model, here: vendors.describe(scan.pc).name };
}));
let packDir = null;
ipcMain.handle('pack:install', job('write', async () => {
  if (!packDir) throw new Error('W tym folderze nie ma paczki sterowników.');
  if (!WIN) return { ok: 3, skip: 1, failed: [], reboot: true };
  // uruchamiamy własną kopię skryptu, nie tę z pendrive'a
  return run('pack-install.ps1', undefined, (t, d) => { if (t === 'step') send('pack', d); }, { args: ['-Pack', packDir, '-Json'] });
}));

// ───── Linki: tylko z naszej listy albo złożone tutaj ─────
ipcMain.handle('open', (_e, { what, device, url: link, lang }) => {
  if (what === 'forum') { const f = state && link && vendors.forum(state.info.name, state.info.vendor && state.info.vendor.name, link.topic, link.where); if (f) shell.openExternal(f); return null; }
  if (what === 'vendor' && state && scan) { const v = vendors.support(scan.pc, lang); if (!v) return null; if (v.copy) clipboard.writeText(v.copy); shell.openExternal(v.url); return { copied: v.copy || '' }; }
  const d = state && device && state.devices.find((x) => x.id === device);
  const chip = state && device && state.chips.find((x) => x.id === device);
  const url = what === 'tool' ? chip && chip.tool.url : what === 'site' ? SITE : what === 'pack' ? (catalog.okUrl(link) ? link : null) : !state ? null : what === 'vendor' ? state.info.vendor && state.info.vendor.url : what === 'search' ? state.info.search
    : what === 'catalog' && d ? vendors.catalogUrl(d.ids) : what === 'chip' && d && d.chip ? d.chip.url : null;
  if (url) shell.openExternal(url);
});
ipcMain.handle('copy', (_e, text) => clipboard.writeText(String(text).slice(0, 4000)));
ipcMain.handle('folder', (_e, dir) => (typeof dir === 'string' && fs.existsSync(path.join(dir, 'pack.json')) ? shell.openPath(dir) : null));
ipcMain.handle('restart', async () => { if (WIN && !busy) require('child_process').execFile(path.join(process.env.SystemRoot, 'System32', 'shutdown.exe'), ['/r', '/t', '5']); });

// Prześlij uwagi: zrzut okna trafia do schowka, wiadomość otwiera się w Gmailu
ipcMain.handle('feedback:shot', async () => { shot = await win.webContents.capturePage(); return shot.toDataURL(); });
ipcMain.handle('feedback:send', async (_e, { kind, text, withShot, withInfo }) => {
  const info = withInfo ? `\n\n---\n- Drivers: ${app.getVersion()}\n- System: ${(scan && scan.pc.os) || process.platform}\n- PC: ${scan ? vendors.describe(scan.pc).name : '?'}` : '';
  if (withShot && shot) clipboard.writeImage(shot);
  const body = String(text || '').slice(0, 1500) + info + (withShot && shot ? '\n\n(Ctrl+V)' : '');
  await shell.openExternal(`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(MAIL)}&su=${encodeURIComponent(`[${String(kind).slice(0, 20)}] Drivers by Paker`)}&body=${encodeURIComponent(body)}`);
});

// Bez administratora nie da się instalować sterowników: uruchamiamy się ponownie z pytaniem Windows o zgodę.
function elevate() {
  if (!WIN) return false;
  const { execFileSync } = require('child_process'), sys = (...a) => path.join(process.env.SystemRoot, 'System32', ...a);
  try { execFileSync(sys('fltmc.exe'), { windowsHide: true, stdio: 'ignore' }); return false; } catch { /* zwykłe uprawnienia */ }
  try {
    execFileSync(sys('WindowsPowerShell', 'v1.0', 'powershell.exe'), ['-NoProfile', '-Command', 'Start-Process -FilePath $env:PAKER_EXE -Verb RunAs -ErrorAction Stop'], { windowsHide: true, stdio: 'ignore', env: { ...process.env, PAKER_EXE: process.execPath } });
  } catch { dialog.showErrorBox('Drivers by Paker', app.getLocale().startsWith('pl') ? 'Program potrzebuje zgody administratora, aby czytać i instalować sterowniki.' : 'The program needs administrator permission to read and install drivers.'); }
  return true;
}
if (elevate()) app.exit(0);
else if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.whenReady().then(() => {
    createWindow();
    const work = require('./praca.js')({ app, window: () => win, idle, may: () => !busy }); work.restore(); // aktualizacja otwartego programu
    require('./wznowienie.js')(app, work.save);
  });
  app.on('window-all-closed', () => app.quit());
}
