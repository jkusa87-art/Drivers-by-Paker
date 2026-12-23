'use strict';
// Dopasowuje urządzenia do części komputera na schemacie. Bez sterownika Windows nie podaje klasy, zostaje kod PCI/USB.
const { arr } = require('./match');
const ORDER = ['gpu', 'sound', 'wifi', 'bt', 'lan', 'usb', 'storage', 'chipset', 'camera', 'input', 'finger', 'other'];
const PCI = [[/^03/, 'gpu'], [/^04(01|03|80)/, 'sound'], [/^0280/, 'wifi'], [/^0D11/, 'bt'], [/^0200/, 'lan'], [/^0C03/, 'usb'], [/^01/, 'storage'], [/^(06|0C05|0880|1180|0780)/, 'chipset'], [/^(0805|FF00)/, 'storage']];
const USB = [[/^E0/, 'bt'], [/^0E/, 'camera'], [/^01/, 'sound'], [/^08/, 'storage'], [/^03/, 'input'], [/^02/, 'lan']];
const CLS = { display: 'gpu', monitor: 'gpu', media: 'sound', bluetooth: 'bt', usb: 'usb', diskdrive: 'storage', scsiadapter: 'storage', hdc: 'storage', cdrom: 'storage', camera: 'camera', keyboard: 'input', mouse: 'input', biometric: 'finger', system: 'chipset' };
const VIRTUAL = /^(ROOT|SWD|BTH|BTHENUM|BTHLE|\{|HTREE|STORAGE|TS_|TERMINPUT|VMS_|COMPOSITE)/i;

function code(d, re, list) {
  for (const id of arr(d.ids)) { const m = re.exec(id); if (m) { const hit = list.find(([r]) => r.test(m[1].toUpperCase())); if (hit) return hit[1]; } }
  return '';
}
function partOf(d) {
  const cls = String(d.cls || '').toLowerCase(), name = String(d.name || ''), first = String(arr(d.ids)[0] || d.id || '');
  if (/^(softwaredevice|audioendpoint|printqueue|volume|volumesnapshot|firmware|extension|softwarecomponent)$/.test(cls)) return '';
  const virtual = VIRTUAL.test(first), pci = code(d, /&?CC_([0-9A-F]{4,6})/i, PCI);
  if (cls === 'net') { if (virtual) return ''; return pci === 'wifi' || /wi-?fi|wireless|wlan|802\.11|bezprzewod/i.test(name) ? 'wifi' : 'lan'; }
  if (cls === 'image') return /cam|kamer/i.test(name) ? 'camera' : '';
  if (cls === 'bluetooth') return virtual && !/^BTH\\MS_BTHBRB/i.test(first) ? '' : 'bt';
  if (cls === 'hidclass') return /touch|precision|synaptics|elan/i.test(name) ? 'input' : '';
  if (cls === 'system') return pci === 'chipset' || (d.problem && /^PCI/i.test(first)) ? 'chipset' : d.problem ? 'other' : '';
  if (CLS[cls]) return virtual && cls !== 'media' && cls !== 'monitor' ? (d.problem ? 'other' : '') : virtual && cls === 'media' ? '' : CLS[cls];
  if (pci) return pci;
  const usb = code(d, /USB\\(?:DEVCLASS|CLASS)_([0-9A-F]{2})/i, USB); if (usb) return usb;
  if (!d.problem) return '';
  if (/ethernet/i.test(name)) return 'lan';
  if (/^(HDAUDIO|INTELAUDIO|SOUNDWIRE)/i.test(first)) return 'sound';
  return 'other';
}
/** [{part,state,names,ids}] – bad: brak sterownika lub błąd, note: sterownik jest, ale urządzenie nie odpowiada, warn: jest nowsza wersja, ok: działa. */
function parts(devices) {
  const by = new Map();
  for (const d of arr(devices)) {
    const part = partOf(d); if (!part) continue;
    const p = by.get(part) || { part, state: 'ok', names: [], ids: [] }; by.set(part, p);
    const s = d.group === 'missing' ? 'bad' : d.group === 'issue' ? 'note' : d.group === 'newer' ? 'warn' : 'ok', rank = { ok: 0, warn: 1, note: 2, bad: 3 };
    const item = { name: d.name || arr(d.ids)[0] || d.id, id: d.id, s };
    if (rank[s] > rank[p.state]) p.state = s;
    p.names.push(item);
  }
  // najpierw winowajca, potem prawdziwy układ zamiast ogólnych „urządzeń” Microsoftu
  for (const p of by.values()) { p.names.sort((a, b) => (b.s === 'bad') - (a.s === 'bad') || (b.s === 'note') - (a.s === 'note') || (b.s === 'warn') - (a.s === 'warn') || /\bmonitor\b/i.test(a.name) - /\bmonitor\b/i.test(b.name)); p.ids = p.names.map((x) => x.id); p.count = p.names.length; p.names = [...new Set(p.names.filter((x) => p.state === 'ok' || x.s === p.state).map((x) => x.name))].slice(0, 4); }
  return ORDER.filter((k) => by.has(k)).map((k) => by.get(k));
}
module.exports = { parts, partOf, ORDER };
