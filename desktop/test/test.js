'use strict';
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { match } = require('../lib/match'), v = require('../lib/vendors'), pack = require('../lib/pack'), { explain } = require('../lib/run'), demo = require('../lib/demo');
const dev = (o) => ({ id: 'X', name: 'x', cls: 'Net', ids: ['PCI\\VEN_1&DEV_2&SUBSYS_3', 'PCI\\VEN_1&DEV_2'], code: 0, version: '2.0.0.0', date: '2022-01-01', inf: 'oem1.inf', ...o });
const upd = (o) => ({ id: 'a', title: 'A - Net - 3.0.0.0', cls: 'Net', hwid: 'pci\\ven_1&dev_2', date: '2023-01-01', size: 1, ...o });
const one = (d, u) => match([d], [].concat(u)).devices[0];

assert.equal(one(dev(), upd()).best.kind, 'newer');
assert.equal(one(dev(), upd({ date: '2021-01-01' })).best, null, 'starszego nie proponujemy');
assert.equal(one(dev({ code: 28, version: '', date: null, inf: '' }), upd({ date: '2015-01-01' })).best.kind, 'missing');
assert.equal(one(dev({ code: 22 }), []).group, 'ok', 'wyłączone przez użytkownika to nie błąd');
assert.equal(one(dev({ cls: 'Display', inf: 'display.inf' }), upd({ date: '2005-01-01' })).best.kind, 'missing');
// dokładniejszy identyfikator (wersja producenta laptopa) przed nowszym ogólnym
assert.equal(one(dev({ code: 28 }), [upd({ id: 'ogolny', date: '2025-01-01' }), upd({ id: 'oem', hwid: 'PCI\\VEN_1&DEV_2&SUBSYS_3' })]).best.id, 'oem');
// firmware nigdy nie trafia do instalacji
for (const f of [{ cls: 'Firmware' }, { hwid: 'UEFI\\RES_{1}' }, { title: 'Dell BIOS 1.2.3' }]) {
  const r = match([dev({ code: 28 })], [upd(f)]); assert.equal(r.devices[0].best, null);
  assert.equal(r.devices[0].firmware.length + r.loose.filter((u) => u.kind === 'firmware').length, 1);
}
// kod 24 ze sterownikiem: to nie jest brak sterownika; z kodem 28 albo gotową aktualizacją zostaje „brakujące”
assert.equal(one(dev({ code: 24 }), []).group, 'issue');
assert.equal(one(dev({ code: 28 }), []).group, 'missing');
assert.equal(one(dev({ code: 24, inf: '' }), []).group, 'missing');
assert.equal(one(dev({ code: 24 }), upd({ date: '2015-01-01' })).group, 'missing');
assert.equal(one(dev(), upd({ cls: 'Extension' })).extras.length, 1);
assert.deepEqual(match(null, null), { devices: [], loose: [] });
assert.equal(match(dev(), upd()).devices.length, 1, 'PowerShell zwija jednoelementowe listy');

const pc = (o) => ({ maker: '', model: '', family: '', board: '', boardMaker: '', ...o });
assert.equal(v.describe(pc({ maker: 'LENOVO', model: '20XW004APB', family: 'ThinkPad X1 Carbon Gen 9', laptop: true })).name, 'Lenovo ThinkPad X1 Carbon Gen 9 (20XW004APB)');
assert.equal(v.describe(pc({ maker: 'HP', model: 'HP EliteBook 840 G8', laptop: true })).name, 'HP EliteBook 840 G8');
const sup = (o, l) => v.support(pc({ laptop: true, ...o }), l);
assert.equal(sup({ maker: 'Dell Inc.', model: 'Vostro 3480', serial: 'GH4VZ23' }, 'pl').url, 'https://www.dell.com/support/home/pl-pl/product-support/servicetag/GH4VZ23/drivers');
assert.equal(sup({ maker: 'LENOVO', model: '20T7S0JW00', serial: 'PF2W2GLT' }, 'pl').url, 'https://pcsupport.lenovo.com/pl/pl/products/PF2W2GLT');
assert.equal(sup({ maker: 'LENOVO', model: '20T7S0JW00', serial: 'PF2W2GLT' }, 'uk').url, 'https://pcsupport.lenovo.com/us/en/products/PF2W2GLT');
assert.equal(sup({ maker: 'ASUSTeK COMPUTER INC.', model: 'VivoBook_ASUSLaptop X515EA_X515EA', serial: 'M1N0CV123456789' }).url, 'https://www.asus.com/supportonly/x515ea/helpdesk_download/');
assert.equal(sup({ maker: 'Acer', model: 'Aspire A515-56', serial: 'NXA1GEP0011230ABCD3400' }).url, 'https://www.acer.com/us-en/support/product-support/A515-56/downloads');
assert.deepEqual(sup({ maker: 'HP', model: 'HP EliteBook 840 G8', serial: '5CG1234ABC' }), { url: 'https://support.hp.com/us-en/drivers/laptops', copy: '5CG1234ABC' });
for (const serial of ['', 'To be filled by O.E.M.', 'Default string', '0000000', 'System Serial Number']) { const r = sup({ maker: 'Dell Inc.', model: 'X', serial }); assert.equal(r.url, 'https://www.dell.com/support/home/'); assert.equal(r.copy, ''); }
assert.equal(v.forum('Dell Inspiron 5406 2n1', 'Dell', 'usb', 'maker'), 'https://www.google.com/search?q=site%3Adell.com%2Fcommunity%20Dell%20Inspiron%205406%202n1%20USB%20port%20not%20working');
assert.match(v.forum('Lenovo ThinkPad E14 (20T7)', 'Lenovo', 'constructor', 'reddit'), /reddit\.com\/search\/\?q=Lenovo%20ThinkPad%20E14%20problem$/);
const diy = v.describe(pc({ maker: 'System manufacturer', model: 'System Product Name', boardMaker: 'ASUSTeK COMPUTER INC.', board: 'PRIME B550-PLUS' }));
assert.equal(diy.name, 'ASUS PRIME B550-PLUS'); assert.ok(diy.byBoard);
assert.equal(v.describe(pc({ maker: 'Micro-Star International Co., Ltd.', model: 'MS-7C56', boardMaker: 'Micro-Star International Co., Ltd.', board: 'B550-A PRO (MS-7C56)' })).vendor.name, 'MSI');
assert.equal(v.describe(pc({})).name, 'PC');
assert.match(decodeURIComponent(diy.search), /q=site:asus\.com ASUS PRIME B550-PLUS /, 'płyta główna: szukanie tylko u producenta');
assert.equal(v.describe(pc({ maker: 'BIOSTAR Group', model: 'B650MP-E PRO', boardMaker: 'BIOSTAR Group', board: 'B650MP-E PRO' })).vendor.name, 'Biostar');
assert.equal(v.describe(pc({ maker: 'Supermicro', model: 'Super Server', boardMaker: 'Supermicro', board: 'X11SCE-F' })).vendor.name, 'Supermicro');
assert.doesNotMatch(decodeURIComponent(v.describe(pc({ maker: 'HP', model: 'HP EliteBook 840 G8', laptop: true })).search), /site:/);
assert.equal(v.chipVendor(['PCI\\VEN_10DE&DEV_1']).name, 'NVIDIA'); assert.equal(v.chipVendor(['ACPI\\X']), null);
assert.ok(!/REV_/.test(v.catalogUrl(['PCI\\VEN_1&DEV_2&REV_20'])));

const c = pack.choose(demo.drivers, demo.scan.devices).map((d) => d.inf);
assert.deepEqual(c, ['oem12.inf', 'oem7.inf', 'oem19.inf', 'oem21.inf'], 'bez starej wersji i drukarek, z rozszerzeniami');
assert.ok(pack.choose(demo.drivers, [dev({ inf: 'oem6.inf' })]).some((d) => d.inf === 'oem6.inf'), 'używana wersja zostaje, nawet starsza');
assert.equal(pack.safeName('A/B:C*? "x"...'), 'A B C x');
assert.ok(pack.CMD.includes('\r\n') && !/[^\r]\n/.test(pack.CMD) && !/[^\x00-\x7f]/.test(pack.CMD));
const t = fs.mkdtempSync(path.join(os.tmpdir(), 'dp-'));
pack.writeFiles(t, path.join(__dirname, '../lib/ps/pack-install.ps1'), { format: 1, drivers: [] }, 'a\nb', 'INSTALL.cmd');
assert.equal(pack.readPack(t).format, 1); assert.throws(() => pack.readPack(os.tmpdir())); fs.rmSync(t, { recursive: true });
assert.match(explain('0x8024402C'), /internet/); assert.match(explain('0x80240022'), /0x80240022/);
// PowerShell 5.1 bez BOM psuje polskie znaki
for (const f of fs.readdirSync(path.join(__dirname, '../lib/ps'))) assert.equal(fs.readFileSync(path.join(__dirname, '../lib/ps', f)).subarray(0, 3).toString('hex'), 'efbbbf', f);
const old = one(dev({ cls: 'Display' }), upd({ date: '2020-01-01' })); assert.equal(old.older.length, 1); assert.equal(old.group, 'ok');
const { search, okUrl } = require('../lib/catalog'); const f = (q) => search(demo.packs, q).items.map((p) => p.v + p.os.slice(8, 10));
assert.deepEqual(f('latitude 5420'), ['Dell11', 'Dell10']); assert.deepEqual(f('lat 542'), []); assert.deepEqual(f('20XW004APB'), ['Lenovo11']);
assert.deepEqual(f('880d'), ['HP11']); assert.deepEqual(f('EliteBook 840 G8').length, 1); assert.deepEqual(f('zły'), [], 'obcy adres odrzucony'); assert.deepEqual(f('  '), []);
assert.ok(!okUrl('https://downloads.dell.com.zly.pl/x') && !okUrl('http://downloads.dell.com/x') && okUrl('https://downloads.dell.com/x'));
const { undoable, settle } = require('../lib/history');
const hist = (o) => ({ device: 'X', version: '2.0.0.0', oldInf: 'oem1.inf', newInf: 'oem1.inf', ...o });
let h = [hist()]; assert.ok(!undoable(h[0]));
assert.ok(!settle(h, [dev({ version: '1.0.0.0' })]) && !undoable(h[0]), 'przed restartem nic się nie zmienia');
assert.ok(settle(h, dev({ id: 'x', inf: 'oem5.inf' })) && h[0].newInf === 'oem5.inf' && undoable(h[0]), 'po restarcie cofanie wraca');
h = [hist({ newInf: 'oem8.inf' }), hist()]; assert.ok(!settle(h, [dev({ inf: 'oem8.inf' })]), 'starszy wpis nie przejmuje sterownika z nowszego');
h = [hist({ undone: 'ok' })]; assert.ok(!settle(h, [dev({ inf: 'oem5.inf' })]));
const { chips, nvidiaVersion } = require('../lib/chips');
assert.equal(nvidiaVersion('32.0.15.6636'), '566.36'); assert.equal(nvidiaVersion('31.0.15.5152'), '551.52'); assert.equal(nvidiaVersion('27.21.14.5671'), '456.71'); assert.equal(nvidiaVersion('32.0.16.123'), '601.23'); assert.equal(nvidiaVersion(''), '');
const gpu = (ven, o) => dev({ id: ven, cls: 'Display', ids: [`PCI\\VEN_${ven}&DEV_1`, `PCI\\VEN_${ven}&CC_0300`], provider: 'x', ...o }), tools = (l) => chips(match(l, []).devices).map((c) => c.kind + ':' + c.tool.name);
const host = (ven) => dev({ id: 'H', cls: 'System', ids: [`PCI\\VEN_${ven}&DEV_2&CC_060000`] });
assert.deepEqual(tools([gpu('10DE', { version: '32.0.15.6636' }), host('1022')]), ['gpu:NVIDIA App', 'chipset:AMD Auto-Detect']);
assert.deepEqual(tools([gpu('10DE', { version: '30.0.14.7212' })]), ['gpu:NVIDIA'], 'NVIDIA App wymaga 551.52');
assert.deepEqual(tools([gpu('10DE', { cls: '', version: '', code: 28, provider: '' })]), ['gpu:NVIDIA'], 'karta bez sterownika też jest rozpoznana');
assert.equal(chips(match([gpu('10DE', { version: '10.0.26100.1', provider: 'Microsoft', inf: 'display.inf' })], []).devices)[0].version, '10.0.26100.1', 'numeru Windows nie udajemy numeru NVIDIA');
assert.deepEqual(tools([gpu('1002'), host('1022')]), ['gpu:AMD Auto-Detect'], 'jedno narzędzie AMD do grafiki i chipsetu');
assert.deepEqual(tools([gpu('8086'), gpu('10DE', { version: '32.0.15.6636' }), host('8086')]), ['gpu:Intel Driver & Support Assistant', 'gpu:NVIDIA App']);
assert.deepEqual(tools([dev({ id: 'V', cls: 'Display', ids: ['ROOT\\VIRTUALDISPLAY'] }), dev()]), [], 'ekran wirtualny i zwykłe urządzenie pomijamy');
for (const c of chips(match([gpu('10DE'), gpu('1002'), gpu('8086')], []).devices)) assert.match(c.tool.url, /^https:\/\/(www\.)?(nvidia|amd|intel)\.com\//);
// tytuły z prawdziwego Windows Update: wersja bywa w nawiasie, a data nie jest wersją
const { titleVersion } = require('../lib/match');
assert.equal(titleVersion('Apple, Inc. USBDevice Driver Update (552.0.0.0)'), '552.0.0.0');
assert.equal(titleVersion('HP Image Driver Update (63.8.7466.0)'), '63.8.7466.0');
assert.equal(titleVersion('Hewlett-Packard - USB - 6/1/2018 12:00:00 AM - 46.2.2631.18152'), '46.2.2631.18152');
assert.equal(titleVersion('Silicon Laboratories Inc. - Ports - 11.2.0.167'), '11.2.0.167');
assert.equal(titleVersion('Sterownik bez wersji'), '');
{ // schemat komputera: urządzenie trafia do właściwej części, także bez klasy (brak sterownika)
  const { partOf, parts } = require('../lib/parts'), d = (cls, ids, name = '', problem = false) => partOf({ cls, ids, name, problem });
  const cases = [['gpu', 'Display', ['PCI\\VEN_10DE&CC_0300']], ['gpu', '', ['PCI\\VEN_10DE', 'PCI\\CC_0302'], '', true], ['sound', '', ['PCI\\CC_0403'], '', true], ['sound', '', ['HDAUDIO\\FUNC_01&VEN_10EC'], 'High Definition Audio', true], ['wifi', 'Net', ['PCI\\VEN_8086&CC_0280']], ['wifi', 'Net', ['USB\\VID_0BDA'], 'Realtek 8812 Wireless LAN'], ['lan', 'Net', ['PCI\\VEN_10EC&CC_0200'], 'Realtek PCIe GbE'], ['lan', '', ['PCI\\CC_020000'], '', true], ['', 'Net', ['ROOT\\VMS_MP'], 'Hyper-V'], ['', 'Net', ['BTH\\MS_BTHPAN'], 'Bluetooth PAN'], ['bt', '', ['USB\\VID_8087', 'USB\\Class_E0&SubClass_01'], '', true], ['camera', 'Image', ['USB\\VID_1'], 'USB Camera'], ['', 'Image', ['USB\\VID_1'], 'HP Scan'], ['storage', 'DiskDrive', ['SCSI\\DiskNVMe']], ['chipset', '', ['PCI\\CC_0C0500'], 'Kontroler SMBus', true], ['chipset', 'System', ['PCI\\CC_0601']], ['', 'System', ['ACPI\\PNP0C02']], ['other', '', ['ACPI\\SMO8810'], '', true], ['', 'SoftwareDevice', ['SWD\\X']], ['usb', 'USB', ['PCI\\CC_0C0330']]];
  for (const [want, ...a] of cases) assert.strictEqual(d(...a), want, JSON.stringify(a));
  const list = parts([{ cls: 'Display', ids: ['PCI\\A'], name: 'A', id: '1', group: 'ok' }, { cls: 'Display', ids: ['PCI\\B'], name: 'B', id: '2', group: 'missing' }, { cls: 'USB', ids: ['PCI\\C'], name: 'C', id: '3', group: 'newer' }]);
  assert.deepStrictEqual(list.map((p) => [p.part, p.state, p.ids[0], p.names]), [['gpu', 'bad', '2', ['B']], ['usb', 'warn', '3', ['C']]]);
}
console.log('OK: logika');
