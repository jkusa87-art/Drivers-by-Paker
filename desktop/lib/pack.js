'use strict';
// Paczka „Przed formatem”: wybór pakietów i pliki, które działają bez programu.
const fs = require('fs');
const path = require('path');
const { arr, cmpVersion } = require('./match');

const PRINT = /^(printer|printqueue)$/i;
// Z kilku wersji tego samego pakietu zostaje najnowsza oraz ta, której komputer używa.
function choose(rawDrivers, devices, { printers = false } = {}) {
  const used = new Set(arr(devices).map((d) => String(d.inf || '').toLowerCase()));
  const best = new Map(), out = [];
  const list = arr(rawDrivers).filter((d) => printers || !PRINT.test(d.cls));
  const key = (d) => `${d.original}|${d.provider}|${d.cls}`.toLowerCase();
  const newer = (a, b) => (a.date || '').localeCompare(b.date || '') || cmpVersion(a.version, b.version);
  for (const d of list) { const b = best.get(key(d)); if (!b || newer(d, b) > 0) best.set(key(d), d); }
  for (const d of list) if (used.has(d.inf.toLowerCase()) || best.get(key(d)) === d) out.push(d);
  return out;
}
const safeName = (s) => String(s).replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60).replace(/[. ]+$/, '') || 'PC';
function freeName(parent, base) { let n = base, i = 2; while (fs.existsSync(path.join(parent, n))) n = `${base} (${i++})`; return path.join(parent, n); }

const CMD = ['@echo off', 'chcp 65001 >nul', 'title Drivers by Paker', 'set "SELF=%~f0"',
  'fltmc >nul 2>&1 || (powershell -NoProfile -Command "Start-Process -FilePath $env:SELF -Verb RunAs" & exit /b)',
  'powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0install.ps1"', 'pause', ''].join('\r\n');

function writeFiles(dir, script, info, readme, cmdName) {
  fs.writeFileSync(path.join(dir, 'pack.json'), JSON.stringify(info, null, 1), 'utf8');
  fs.copyFileSync(script, path.join(dir, 'install.ps1'));
  fs.writeFileSync(path.join(dir, cmdName), CMD, 'ascii');
  fs.writeFileSync(path.join(dir, 'README.txt'), '\ufeff' + readme.replace(/\r?\n/g, '\r\n'), 'utf8');
}
function readPack(dir) {
  let info;
  try { info = JSON.parse(fs.readFileSync(path.join(dir, 'pack.json'), 'utf8').replace(/^\ufeff/, '')); } catch { throw new Error('W tym folderze nie ma paczki sterowników.'); }
  if (info.format !== 1 || !Array.isArray(info.drivers)) throw new Error('W tym folderze nie ma paczki sterowników.');
  return info;
}
module.exports = { choose, safeName, freeName, writeFiles, readPack, CMD };
