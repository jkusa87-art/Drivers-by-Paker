'use strict';
// Karta graficzna i chipset: który układ siedzi w komputerze i które oficjalne narzędzie ma do niego sterownik.
// Program tylko otwiera stronę producenta. Regulaminy NVIDIA i Intela zabraniają automatom przeszukiwania i pobierania.
const { arr, cmpVersion } = require('./match');
const NAME = { '10DE': 'NVIDIA', '1002': 'AMD', '1022': 'AMD', '8086': 'Intel' };
const TOOL = {
  app: { name: 'NVIDIA App', url: 'https://www.nvidia.com/en-us/software/nvidia-app/' },
  NVIDIA: { name: 'NVIDIA', url: 'https://www.nvidia.com/Download/index.aspx' },
  AMD: { name: 'AMD Auto-Detect', url: 'https://amd.com/drivers' },
  Intel: { name: 'Intel Driver & Support Assistant', url: 'https://www.intel.com/content/www/us/en/support/detect.html' }
};
const NVIDIA_APP_MIN = '551.52';
const vendorOf = (d) => { for (const id of arr(d.ids)) { const m = /^PCI\\VEN_([0-9A-F]{4})/i.exec(id); if (m) return NAME[m[1].toUpperCase()] || ''; } return ''; };
const pciClass = (d, code) => arr(d.ids).some((id) => new RegExp(`&CC_${code}`, 'i').test(id));

// Windows pokazuje 32.0.15.6636, NVIDIA tę samą wersję nazywa 566.36
function nvidiaVersion(v) {
  const digits = String(v || '').split('.').slice(2).map((p, i) => (i ? p.padStart(4, '0') : p)).join('').slice(-5);
  return /^\d{5}$/.test(digits) ? `${digits.slice(0, 3)}.${digits.slice(3)}` : '';
}

function chips(devices) {
  const out = [];
  for (const d of arr(devices)) {
    const vendor = vendorOf(d);
    // bez sterownika urządzenie nie ma klasy Display, zostaje kod klasy PCI (03 = grafika)
    if (!vendor || !(/^display$/i.test(d.cls || '') || pciClass(d, '03'))) continue;
    const own = !d.generic && !/^microsoft$/i.test(d.provider || '');   // sterownik Microsoftu ma numer Windows, nie producenta układu
    const nv = vendor === 'NVIDIA' && own ? nvidiaVersion(d.version) : '';
    const tool = nv && cmpVersion(nv, NVIDIA_APP_MIN) >= 0 ? TOOL.app : TOOL[vendor];
    out.push({ id: d.id, kind: 'gpu', vendor, name: d.name, version: nv || d.version || '', date: d.date || '', tool });
  }
  // chipset poznajemy po mostku głównym procesora (06 00); narzędzie tego samego producenta wystarczy pokazać raz
  const host = arr(devices).find((d) => pciClass(d, '0600') && /^(AMD|Intel)$/.test(vendorOf(d)));
  if (host && !out.some((c) => c.vendor === vendorOf(host))) out.push({ id: host.id, kind: 'chipset', vendor: vendorOf(host), name: '', version: '', date: '', tool: TOOL[vendorOf(host)] });
  return out;
}
module.exports = { chips, nvidiaVersion };
