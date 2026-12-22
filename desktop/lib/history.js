'use strict';
// Historia instalacji: co da się cofnąć i uzupełnianie wpisów, które Windows dokończył dopiero po restarcie.
const { arr } = require('./match');
const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();
const undoable = (h) => !h.undone && /^oem\d+\.inf$/i.test(h.newInf || '') && !same(h.newInf, h.oldInf);

// Zaraz po instalacji urządzenie może jeszcze pokazywać stary sterownik. Po restarcie poznajemy nowy po wersji.
function settle(history, devices) {
  const by = new Map(arr(devices).map((d) => [String(d.id).toLowerCase(), d])), seen = new Set();
  let changed = false;
  for (const h of history) {   // od najnowszego; starsze wpisy tego samego urządzenia zostają bez zmian
    const id = String(h.device || '').toLowerCase(); if (!id || seen.has(id)) continue;
    const d = by.get(id);
    if (d && !h.undone && same(h.newInf, h.oldInf) && h.version && d.version === h.version && /^oem\d+\.inf$/i.test(d.inf || '') && !same(d.inf, h.oldInf)) { h.newInf = d.inf; changed = true; }
    if (d && h.version === d.version) seen.add(id);
  }
  return changed;
}
module.exports = { undoable, settle };
