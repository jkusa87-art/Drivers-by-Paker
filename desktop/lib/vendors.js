'use strict';
// Oficjalne strony wsparcia. Tam, gdzie producent przyjmuje numer w adresie, otwieramy od razu stronę tego komputera (support).
const PC = [
  [/dell|alienware/i, 'Dell', 'https://www.dell.com/support/home/'],
  [/lenovo/i, 'Lenovo', 'https://pcsupport.lenovo.com/'],
  [/hewlett|^hp\b/i, 'HP', 'https://support.hp.com/drivers'],
  [/asus/i, 'ASUS', 'https://www.asus.com/support/download-center/'],
  [/acer|gateway|packard bell/i, 'Acer', 'https://www.acer.com/support'],
  [/micro-star|^msi\b/i, 'MSI', 'https://www.msi.com/support/download'],
  [/gigabyte|aorus/i, 'Gigabyte', 'https://www.gigabyte.com/Support'],
  [/asrock/i, 'ASRock', 'https://www.asrock.com/support/index.asp'],
  [/biostar/i, 'Biostar', 'https://www.biostar-europe.com/app/en/support/download.php'],
  [/super ?micro/i, 'Supermicro', 'https://www.supermicro.com/en/support/resources/downloadcenter/swdownload'],
  [/toshiba|dynabook/i, 'Dynabook', 'https://support.dynabook.com/'],
  [/fujitsu/i, 'Fujitsu', 'https://support.ts.fujitsu.com/'],
  [/samsung/i, 'Samsung', 'https://www.samsung.com/support/'],
  [/huawei/i, 'Huawei', 'https://consumer.huawei.com/en/support/'],
  [/microsoft/i, 'Microsoft', 'https://support.microsoft.com/surface'],
  [/razer/i, 'Razer', 'https://mysupport.razer.com/'],
  [/medion/i, 'Medion', 'https://www.medion.com/service/']
];
const CHIP = { '10DE': ['NVIDIA', 'https://www.nvidia.com/Download/index.aspx'], '1002': ['AMD', 'https://www.amd.com/en/support'], '1022': ['AMD', 'https://www.amd.com/en/support'], '8086': ['Intel', 'https://www.intel.com/content/www/us/en/download-center/home.html'], '8087': ['Intel', 'https://www.intel.com/content/www/us/en/download-center/home.html'] };
const JUNK = /^(system manufacturer|to be filled|default string|o\.?e\.?m|not applicable|system product name|unknown|none)/i;
const clean = (s) => (s && !JUNK.test(s.trim()) ? s.trim() : '');

// Składany komputer przedstawia się płytą główną, laptop i markowy zestaw nazwą modelu.
function describe(pc) {
  const maker = clean(pc.maker), model = clean(pc.model), board = clean(pc.board), boardMaker = clean(pc.boardMaker);
  const family = clean(pc.family);
  // Lenovo trzyma ludzką nazwę w „Version”, a w „Model” kod, np. 20XW004APB
  const nice = /lenovo/i.test(maker) && family && !/^lenovo$/i.test(family) ? `${family} (${model})` : model;
  const byBoard = !model || !maker || (!pc.laptop && model.toUpperCase() === board.toUpperCase());
  const who = byBoard ? boardMaker || maker : maker, what = byBoard ? board || model : nice;
  const v = PC.find(([re]) => re.test(who));
  const short = v ? v[1] : who.replace(/[, ]+(inc|corp|corporation|co|ltd|technology|computer)\b.*$/i, '');
  const name = what.toLowerCase().startsWith(short.toLowerCase()) ? what : `${short} ${what}`.trim();
  // płyta główna: szukamy na stronie jej producenta, żeby nie trafić na serwisy z przepakowanymi sterownikami
  const site = byBoard && v ? `site:${new URL(v[2]).hostname.split('.').slice(-2).join('.')} ` : '';
  return { name: name || 'PC', board: `${boardMaker} ${board}`.trim(), byBoard, vendor: v ? { name: v[1], url: v[2] } : null,
    search: `https://www.google.com/search?q=${encodeURIComponent(`${site}${name} drivers support`)}` };
}
const LOC = { pl: 'pl-pl', de: 'de-de', fr: 'fr-fr', es: 'es-es', it: 'it-it', nl: 'nl-nl', en: 'en-us' };
const BAD_SN = /^(0+|x+|none|n\/?a|default string|system serial number|to be filled.*|not (applicable|specified).*|o\.?e\.?m\.?|\d{1,4}|123456789)$/i;
// Strona dokładnie tego komputera. copy: numer trafia do schowka, bo strona każe go wpisać (HP, MSI…).
function support(pc, lang) {
  const i = describe(pc); if (!i.vendor) return null;
  const raw = clean(pc.serial), sn = raw.replace(/\s/g, ''), ok = /^[A-Z0-9-]{5,24}$/i.test(sn) && !BAD_SN.test(raw), e = encodeURIComponent(sn), model = clean(pc.model), loc = LOC[lang] || LOC.en;
  if (!i.byBoard) {
    if (i.vendor.name === 'Dell' && /^[A-Z0-9]{5,7}$/i.test(sn) && ok) return { url: `https://www.dell.com/support/home/${loc}/product-support/servicetag/${e}/drivers` };
    if (i.vendor.name === 'Lenovo' && ok) return { url: `https://pcsupport.lenovo.com/${lang === 'en' || !LOC[lang] ? 'us/en' : loc.split('-').reverse().join('/')}/products/${e}` };
    const asus = i.vendor.name === 'ASUS' && /(?:^|[ _])([A-Z]{1,3}\d{3,4}[A-Z]{1,4})(?:_[A-Z0-9]+)?$/i.exec(model);
    if (asus) return { url: `https://www.asus.com/supportonly/${asus[1].toLowerCase()}/helpdesk_download/` };
    const acer = i.vendor.name === 'Acer' && /\b([A-Z]{1,4}\d{2,4}-\d{2}[A-Z]{0,2})\b/i.exec(model);
    if (acer) return { url: `https://www.acer.com/us-en/support/product-support/${acer[1].toUpperCase()}/downloads` };
    if (i.vendor.name === 'HP') return { url: pc.laptop ? 'https://support.hp.com/us-en/drivers/laptops' : 'https://support.hp.com/us-en/drivers/desktops', copy: ok ? sn : '' };
  }
  return { url: i.vendor.url, copy: ok && !i.byBoard ? sn : '' };
}
function chipVendor(ids) {
  for (const id of ids || []) { const m = /VEN_([0-9A-F]{4})|VID_([0-9A-F]{4})/i.exec(id); if (m) { const c = CHIP[(m[1] || m[2]).toUpperCase()]; return c ? { name: c[0], url: c[1] } : null; } }
  return null;
}
// Katalog Microsoft: szukamy po VEN+DEV(+SUBSYS), bez wersji układu
function catalogUrl(ids) {
  const id = (ids || []).find((s) => /(VEN|VID)_/i.test(s)) || (ids || [])[0];
  if (!id) return null;
  return `https://www.catalog.update.microsoft.com/Search.aspx?q=${encodeURIComponent(id.replace(/&REV_[0-9A-F]+/i, ''))}`;
}
/* Co opisują inni właściciele tego modelu: gotowe wyszukiwania na forach. Niczego nie pobieramy ani nie oceniamy sami. */
const TOPICS = { all: ['problem', 'problem'], heat: ['przegrzewa się głośny wentylator', 'overheating fan noise'], start: ['nie włącza się', 'not turning on'], battery: ['bateria nie ładuje', 'battery not charging'], screen: ['ekran miga', 'screen flickering'], usb: ['port USB nie działa', 'USB port not working'], wifi: ['wifi rozłącza', 'wifi disconnecting'], sound: ['brak dźwięku', 'no sound'], slow: ['wolno działa zawiesza się', 'slow freezing'], hinge: ['zawias pęknięta obudowa', 'hinge broken'] };
const COMMUNITY = { Dell: 'dell.com/community', Lenovo: 'forums.lenovo.com', HP: 'h30434.www3.hp.com', Acer: 'community.acer.com', ASUS: 'zentalk.asus.com', MSI: 'forum-en.msi.com' };
function forum(name, maker, topic, where) {
  const t = Object.hasOwn(TOPICS, topic) ? TOPICS[topic] : TOPICS.all, model = String(name || '').replace(/\s*\([^)]*\)/g, '').trim().slice(0, 80), q = encodeURIComponent; if (!model) return null;
  const google = (s) => `https://www.google.com/search?q=${q(s)}`;
  return where === 'reddit' ? `https://www.reddit.com/search/?q=${q(`${model} ${t[1]}`)}` : where === 'elektroda' ? google(`site:elektroda.pl ${model} ${t[0]}`) : where === 'youtube' ? `https://www.youtube.com/results?search_query=${q(`${model} ${t[1]} fix`)}`
    : where === 'ifixit' ? `https://www.ifixit.com/Search?query=${q(model)}` : where === 'maker' && COMMUNITY[maker] ? google(`site:${COMMUNITY[maker]} ${model} ${t[1]}`) : google(`${model} ${t[1]} forum`);
}
module.exports = { describe, support, forum, COMMUNITY, chipVendor, catalogUrl, PC, CHIP };
