'use strict';
// Uruchamia skrypty z lib/ps. Dane idą przez stdin (JSON), nigdy przez wiersz poleceń.
const { spawn } = require('child_process');
const path = require('path');

const PS_DIR = path.join(__dirname, 'ps').replace(/app\.asar(?=[\\/])/, 'app.asar.unpacked');
const POWERSHELL = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

function run(script, input, onEvent = () => {}, { args = [], timeout = 0, exe = POWERSHELL } = {}) {
  return new Promise((resolve, reject) => {
    // PSModulePath po PowerShellu 7 psuje moduły Windows PowerShell 5.1; bez zmiennej system ustawi własną
    const env = { ...process.env }; for (const k of Object.keys(env)) if (k.toLowerCase() === 'psmodulepath') delete env[k];
    const p = spawn(exe, ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(PS_DIR, script), ...args], { windowsHide: true, env });
    let rest = '', errText = '', result, error, timer;
    const line = (s) => {
      let m; try { m = JSON.parse(s); } catch { return; }
      if (m.t === 'result') result = m.d; else if (m.t === 'error') error = m.d; else onEvent(m.t, m.d);
    };
    if (timeout) timer = setTimeout(() => { error = 'Windows zbyt długo nie odpowiadał.'; p.kill(); }, timeout);
    p.stdout.setEncoding('utf8'); p.stderr.setEncoding('utf8');
    p.stdout.on('data', (c) => { rest += c; const a = rest.split(/\r?\n/); rest = a.pop(); a.forEach(line); });
    p.stderr.on('data', (c) => { if (errText.length < 2000) errText += c; });
    p.on('error', () => { clearTimeout(timer); reject(new Error('Nie udało się uruchomić PowerShell.')); });
    p.on('close', () => {
      clearTimeout(timer); if (rest) line(rest);
      if (error) reject(new Error(explain(error)));
      else if (result !== undefined) resolve(result);
      else { console.error(script, errText); reject(new Error('PowerShell nie zwrócił danych.')); }
    });
    p.stdin.on('error', () => {});
    p.stdin.end(input === undefined ? '' : JSON.stringify(input));
  });
}

// Najczęstsze kody Windows Update po ludzku
const OFFLINE = ['0x8024402C', '0x80072EE7', '0x80072EFD', '0x80072EE2', '0x80072EFE', '0x8024401C', '0x80072F8F', '0x8024500C', '0x80240438'];
function explain(e) {
  const code = String(e);
  if (OFFLINE.includes(code)) return 'Brak połączenia z Windows Update. Sprawdź internet albo użyj paczki „Przed formatem”.';
  if (code === '0x8024002E' || code === '0x80070422') return 'Windows Update jest wyłączony na tym komputerze.';
  if (code === '0x80240016') return 'Windows Update instaluje teraz coś innego. Spróbuj za chwilę.';
  if (code === 'reboot') return 'Windows czeka na ponowne uruchomienie. Uruchom komputer ponownie i zainstaluj ten sterownik jeszcze raz.';
  return /^0x/.test(code) ? `Błąd Windows Update: ${code}` : code;
}
module.exports = { run, explain, PS_DIR };
