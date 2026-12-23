'use strict';
// Dane przykładowe: podgląd interfejsu poza Windows i testy.
const dev = (name, cls, ids, o = {}) => ({ id: `${ids[0]}\\3&11583659`, name, cls, maker: o.provider || '', ids, code: 0, version: '10.0.26100.1', date: '2006-06-21', provider: 'Microsoft', inf: 'machine.inf', signed: true, ...o });
const scan = {
  pc: { maker: 'Dell Inc.', model: 'Latitude 5420', family: '', boardMaker: 'Dell Inc.', board: '01M3M4', serial: 'ABC1234', bios: '1.38.0', biosDate: '2024-09-12', os: 'Microsoft Windows 11 Pro (26100)', laptop: true },
  devices: [
    dev('Kontroler sieci', '', ['PCI\\VEN_8086&DEV_A0F0&SUBSYS_00748086&REV_20', 'PCI\\VEN_8086&DEV_A0F0', 'PCI\\CC_0280'], { code: 28, version: '', date: null, provider: '', inf: '' }),
    dev('Nieznane urządzenie', '', ['ACPI\\VEN_SMO&DEV_8810', 'ACPI\\SMO8810'], { code: 28, version: '', date: null, provider: '', inf: '' }),
    dev('Microsoft Basic Display Adapter', 'Display', ['PCI\\VEN_8086&DEV_9A49&SUBSYS_0A201028&REV_01', 'PCI\\VEN_8086&DEV_9A49'], { inf: 'display.inf' }),
    dev('Realtek Audio', 'MEDIA', ['INTELAUDIO\\FUNC_01&VEN_10EC&DEV_0236&SUBSYS_10280A20'], { version: '6.0.9175.1', date: '2021-06-01', provider: 'Realtek Semiconductor Corp.', inf: 'oem12.inf' }),
    dev('Intel(R) Ethernet Connection (13) I219-LM', 'Net', ['PCI\\VEN_8086&DEV_15FB&SUBSYS_0A201028'], { version: '12.19.2.45', date: '2023-05-11', provider: 'Intel', inf: 'oem7.inf' }),
    dev('Goodix Fingerprint', 'Biometric', ['USB\\VID_27C6&PID_63BC'], { version: '3.0.115.60', date: '2022-01-10', provider: 'Goodix', inf: 'oem19.inf' }),
    dev('NVIDIA GeForce MX450', 'Display', ['PCI\\VEN_10DE&DEV_1F97&SUBSYS_0A201028', 'PCI\\VEN_10DE&DEV_1F97'], { version: '32.0.15.6636', date: '2024-12-03', provider: 'NVIDIA', inf: 'oem31.inf' }),
    dev('Intel(R) Wireless Bluetooth(R)', 'Bluetooth', ['USB\\VID_8087&PID_0026'], { version: '23.60.0.1', date: '2024-05-01', provider: 'Intel', inf: 'oem22.inf' }),
    dev('Intel(R) USB 3.1 eXtensible Host Controller', 'USB', ['PCI\\VEN_8086&DEV_A0ED', 'PCI\\CC_0C0330']),
    dev('NVMe KIOXIA 512GB', 'DiskDrive', ['SCSI\\DiskNVMe____KIOXIA']),
    dev('Intel(R) LPC Controller', 'System', ['PCI\\VEN_8086&DEV_A082', 'PCI\\CC_0601']),
    dev('Integrated Webcam', 'Camera', ['USB\\VID_0BDA&PID_5520']),
    dev('HID-compliant touch pad', 'HIDClass', ['HID\\DELL0A20&Col02']),
    dev('System Firmware 1.38.0', 'Firmware', ['UEFI\\RES_{AAAA}'], { inf: 'oem3.inf' })
  ]
};
const up = (n, title, cls, hwid, date, size, provider) => ({ id: `00000000-0000-0000-0000-00000000000${n}`, title, model: title.split(' - ')[1] || title, provider, cls, hwid, date, size, eula: null });
const updates = [
  up(1, 'Intel - Net - 23.60.1.2', 'Net', 'PCI\\VEN_8086&DEV_A0F0', '2024-06-11', 48e6, 'Intel'),
  up(2, 'Intel Corporation - Display - 31.0.101.5333', 'Display', 'PCI\\VEN_8086&DEV_9A49&SUBSYS_0A201028&REV_01', '2024-02-27', 610e6, 'Intel Corporation'),
  up(3, 'Realtek Semiconductor Corp. - MEDIA - 6.0.9600.1', 'MEDIA', 'INTELAUDIO\\FUNC_01&VEN_10EC&DEV_0236&SUBSYS_10280A20', '2023-11-21', 92e6, 'Realtek Semiconductor Corp.'),
  up(4, 'Dell, Inc. - Firmware - 1.40.1', 'Firmware', 'UEFI\\RES_{AAAA}', '2024-12-01', 24e6, 'Dell, Inc.'),
  up(5, 'Goodix - Biometric - 3.0.100.10', 'Biometric', 'USB\\VID_27C6&PID_63BC', '2021-01-10', 9e6, 'Goodix')
];
const drivers = [['oem12.inf', 'hdxdell.inf', 'MEDIA', 'Realtek', '6.0.9175.1', '2021-06-01', 210e6], ['oem7.inf', 'e1d.inf', 'Net', 'Intel', '12.19.2.45', '2023-05-11', 2e6], ['oem6.inf', 'e1d.inf', 'Net', 'Intel', '12.18.9.10', '2020-05-11', 2e6], ['oem19.inf', 'goodix.inf', 'Biometric', 'Goodix', '3.0.115.60', '2022-01-10', 14e6], ['oem21.inf', 'ext.inf', 'Extension', 'Dell', '1.2.3.4', '2022-02-02', 1e6], ['oem30.inf', 'print.inf', 'Printer', 'Foxit', '1.0.0.0', '2022-02-02', 30e6]]
  .map(([inf, original, cls, provider, version, date, size]) => ({ inf, original, cls, provider, version, date, size }));
const check = { integrity: true, blocklist: true, px: '3.1.10', pxBad: true, blocked: ['oldtool.sys'] };
const pk = (v, m, id, os, d, s, u) => ({ v, m, id, os, d, s, u, h: 'ab'.repeat(32) });
const packs = [
  pk('Dell', 'Latitude 5420', '0A20', 'Windows 11 x64', '2024-06-20', 2.4e9, 'https://downloads.dell.com/a/5420-win11.exe'),
  pk('Dell', 'Latitude 5420', '0A20', 'Windows 10 x64', '2023-04-10', 2.1e9, 'https://downloads.dell.com/a/5420-win10.exe'),
  pk('HP', 'HP EliteBook 840 G8 Notebook PC', '880D', 'Windows 11 64-bit, 23H2', '2024-02-01', 1.6e9, 'https://ftp.hp.com/pub/softpaq/sp1.exe'),
  pk('Lenovo', 'Lenovo ThinkPad X1 Carbon Gen 9', '20XW,20XX', 'Windows 11 22H2', '2023-01-18', 0, 'https://download.lenovo.com/pccbbs/mobiles/a.exe'),
  pk('Dell', 'Zły', '0000', 'Windows 11', '2024-01-01', 1, 'https://example.com/a.exe')
];
module.exports = { scan, updates, drivers, check, packs };
