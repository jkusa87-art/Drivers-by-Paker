/* Paker: tłumaczenia interfejsu (14 języków). Klucz = tekst polski; obcy język podmieniany w DOM i przez T().
   Kolejność kolumn: pl, en, de, fr, es, it, pt, nl, cs, sk, uk, ru, tr, zh. Język: z systemu, a gdy go nie ma na liście: angielski. */
(function () {
  'use strict';
  var CODES = ['pl', 'en', 'de', 'fr', 'es', 'it', 'pt', 'nl', 'cs', 'sk', 'uk', 'ru', 'tr', 'zh'];
  var NAMES = { pl: 'Polski', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', it: 'Italiano', pt: 'Português', nl: 'Nederlands', cs: 'Čeština', sk: 'Slovenčina', uk: 'Українська', ru: 'Русский', tr: 'Türkçe', zh: '中文' };
  var KEY = 'paker-lang';
  function sys() {
    var l = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en']);
    for (var i = 0; i < l.length; i++) { var c = String(l[i]).slice(0, 2).toLowerCase(); if (CODES.indexOf(c) >= 0) return c; }
    return 'en';
  }
  function pref() { var v = null; try { v = localStorage.getItem(KEY); } catch (e) { /* brak dostępu */ } return CODES.indexOf(v) >= 0 ? v : 'system'; }
  var lang = pref() === 'system' ? sys() : pref(), idx = CODES.indexOf(lang);
  var RAW = /*RAW*/;
  var exact = {}, pats = [];
  RAW.split('\n').forEach(function (line) {
    var f = line.split('|'); if (f.length < 14) return;
    f = f.map(function (s) { return s.replace(/\\n/g, '\n'); });
    exact[f[0]] = f;
    if (/\{\d\}/.test(f[0])) {
      var order = [], src = f[0].replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d)\}/g, function (m, n) { order.push(+n); return '([\\s\\S]+?)'; });
      pats.push({ re: new RegExp('^' + src + '$'), order: order, row: f, len: f[0].length });
    }
  });
  pats.sort(function (a, b) { return b.len - a.len; });
  function fill(tpl, args) { return tpl.replace(/\{(\d)\}/g, function (m, n) { return args[+n] != null ? args[+n] : m; }); }
  function tr(s) {
    if (idx <= 0) return null;
    var r = exact[s]; if (r) return r[idx];
    for (var i = 0; i < pats.length; i++) {
      var m = pats[i].re.exec(s); if (!m) continue;
      var args = []; for (var k = 0; k < pats[i].order.length; k++) { var sub = exact[m[k + 1]]; args[pats[i].order[k]] = sub ? sub[idx] : m[k + 1]; }
      return fill(pats[i].row[idx], args);
    }
    return null;
  }
  function T(key) { var a = Array.prototype.slice.call(arguments, 1); var t = tr(fill(key, a)); return t != null ? t : fill(key, a); }
  var busy = false, ATTRS = ['title', 'placeholder', 'aria-label'];
  function node(n) {
    if (n.nodeType === 3) {
      var p = n.parentNode; if (p && (p.nodeName === 'SCRIPT' || p.nodeName === 'STYLE' || p.nodeName === 'TEXTAREA')) return;
      var v = n.nodeValue, m = /^(\s*)([\s\S]*?)(\s*)$/.exec(v); if (!m[2]) return;
      var t = tr(m[2].replace(/\s+/g, ' ')); if (t != null && t !== m[2]) n.nodeValue = m[1] + t + m[3];
    } else if (n.nodeType === 1) {
      if (n.nodeName === 'SCRIPT' || n.nodeName === 'STYLE' || n.hasAttribute('data-notr')) return;
      for (var i = 0; i < ATTRS.length; i++) { var a = n.getAttribute(ATTRS[i]); if (a) { var ta = tr(a); if (ta != null && ta !== a) n.setAttribute(ATTRS[i], ta); } }
      for (var c = n.firstChild; c; c = c.nextSibling) node(c);
    }
  }
  var obs = null;
  function run(root) { busy = true; try { node(root); } finally { busy = false; } }
  function start() {
    document.documentElement.lang = lang;
    run(document.body);
    var tt = tr(document.title); if (tt) document.title = tt;
    if (idx > 0) {
      obs = new MutationObserver(function (list) {
        if (busy) return; busy = true;
        try {
          list.forEach(function (m) {
            if (m.type === 'childList') m.addedNodes.forEach(node);
            else if (m.type === 'characterData') node(m.target);
            else if (m.type === 'attributes') node(m.target);
          });
        } finally { busy = false; }
      });
      obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    }
    var sel = document.getElementById('lang');
    if (sel) {
      sel.innerHTML = '<option value="system">' + (idx === 0 ? 'Język systemu' : (T('Język systemu'))) + '</option>' + CODES.map(function (c) { return '<option value="' + c + '">' + NAMES[c] + '</option>'; }).join('');
      sel.value = pref();
      sel.addEventListener('change', function () { try { localStorage.setItem(KEY, sel.value); } catch (e) { /* ignoruj */ } location.reload(); });
    }
  }
  window.PakerI18n = { lang: lang, T: T, names: NAMES, codes: CODES };
  window.T = T;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 0); }); else setTimeout(start, 0);
})();

