'use strict';
// Łączy urządzenia z wynikami Windows Update i ocenia, co jest potrzebne.
const arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const IGNORED = new Set([0, 22, 45]); // działa, wyłączone przez użytkownika, odłączone

// Kody Menedżera urządzeń, przy których winny jest sterownik. Przy pozostałych (np. 10, 24, 43) sterownik jest, a nie odpowiada samo urządzenie.
const DRIVER_CODES = new Set([1, 3, 18, 28, 31, 32, 37, 39, 40, 48, 52]);
const isProblem = (d) => !IGNORED.has(d.code || 0);
// ogólny sterownik ekranu z Windows: działa, ale bez akceleracji
const isGeneric = (d) => /^display$/i.test(d.cls) && /^(basicdisplay|display)\.inf$/i.test(d.inf);
const isFirmware = (u, d) => /firmware|bios/i.test(u.cls || '') || /^UEFI\\/i.test(u.hwid || '') || /\b(firmware|bios)\b/i.test(u.title || '') || /^firmware$/i.test((d && d.cls) || '');
const isExtra = (u) => /^(extension|softwarecomponent|software component)s?$/i.test(u.cls || '');

function titleVersion(t) { const m = /(\d+(?:\.\d+){2,3})\)?\s*$/.exec(t || ''); return m ? m[1] : ''; }
function cmpVersion(a, b) {
  const x = String(a || '').split('.').map(Number), y = String(b || '').split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
}
const newer = (a, b) => (a.date || '').localeCompare(b.date || '') || cmpVersion(a.version, b.version);

function match(rawDevices, rawUpdates) {
  const devices = arr(rawDevices).map((d) => ({ ...d, ids: arr(d.ids).map((s) => String(s).toUpperCase()), problem: isProblem(d), generic: isGeneric(d), updates: [] }));
  const loose = [];
  for (const raw of arr(rawUpdates)) {
    const u = { ...raw, version: titleVersion(raw.title) };
    const id = String(u.hwid || '').toUpperCase();
    const hits = id ? devices.filter((d) => d.ids.includes(id)) : [];
    if (!hits.length) { loose.push({ ...u, kind: isFirmware(u) ? 'firmware' : 'extra' }); continue; }
    for (const d of hits) {
      const extra = isExtra(u);
      const need = d.problem || d.generic;
      const kind = isFirmware(u, d) ? 'firmware' : extra ? 'extra' : need ? 'missing' : !d.date || newer(u, d) > 0 ? 'newer' : 'older';
      d.updates.push({ ...u, kind, rank: d.ids.indexOf(id) });
    }
  }
  for (const d of devices) {
    // dokładniejszy identyfikator wygrywa z nowszą datą: w laptopach to zwykle wersja producenta
    d.updates.sort((a, b) => a.rank - b.rank || newer(b, a));
    d.best = d.updates.find((u) => u.kind === 'missing' || u.kind === 'newer') || null;
    d.extras = d.updates.filter((u) => u.kind === 'extra');
    d.firmware = d.updates.filter((u) => u.kind === 'firmware');
    // starsza wersja, którą Windows Update ma w kolejce: to ona potrafi zastąpić sterownik wgrany ręcznie
    d.older = d.updates.filter((u) => u.kind === 'older');
    d.group = d.problem && !d.best && d.inf && !DRIVER_CODES.has(d.code) ? 'issue' : d.problem || d.generic ? 'missing' : d.best ? 'newer' : 'ok';
    delete d.updates;
  }
  return { devices, loose };
}
module.exports = { match, arr, titleVersion, cmpVersion, isProblem, isFirmware };
