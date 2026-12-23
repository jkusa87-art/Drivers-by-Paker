'use strict';
(() => {
  const $ = (s) => document.querySelector(s), api = window.paker, T = window.T;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const mb = (n) => (n >= 1e9 ? (n / 1e9).toFixed(1) + ' GB' : Math.max(1, Math.round(n / 1e6)) + ' MB');
  const say = (e) => T(String((e && e.message) || e).replace(/^Error invoking remote method '[^']*': (Error: )?/, ''));
  let st = null, searched = false, busy = false, off = new Set();

  const LAPTOP = '<svg viewBox="0 0 108 76" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"><rect x="18" y="6" width="72" height="48" rx="5"/><path d="M6 62h96l-5 8H11z"/><path d="M42 30l8 8 16-17" stroke="#f26522" stroke-width="6" stroke-linecap="round"/></svg>';
  const DESKTOP = '<svg viewBox="0 0 108 76" fill="none" stroke="currentColor" stroke-width="4" stroke-linejoin="round"><rect x="6" y="8" width="62" height="42" rx="5"/><path d="M37 50v14M22 66h30"/><rect x="78" y="6" width="24" height="62" rx="4"/><path d="M85 16h10M85 24h10"/><path d="M24 28l8 8 16-17" stroke="#f26522" stroke-width="6" stroke-linecap="round"/></svg>';

  // „by Paker” w nazwie na pomarańczowo, po przetłumaczeniu nagłówka
  document.addEventListener('DOMContentLoaded', () => setTimeout(() => { const h = $('#appName'), t = h.textContent.replace(/\s*by Paker$/, ''); h.innerHTML = `${esc(t)} <span class="by" data-notr>by Paker</span>`; }, 0));

  // ───── zakładki ─────
  const tabs = [...document.querySelectorAll('nav [data-tab]')];
  function show(name) {
    tabs.forEach((b) => { b.setAttribute('aria-selected', b.dataset.tab === name); $('#tab-' + b.dataset.tab).hidden = b.dataset.tab !== name; });
    if (name === 'pack' && !plan) loadPlan();
    if (name === 'history') loadHistory();
    if (name === 'guard' && !guardSeen) loadGuard();
  }
  tabs.forEach((b) => { b.onclick = () => show(b.dataset.tab); });

  function ask(title, html, yes) {
    $('#cTitle').textContent = title; $('#cBody').innerHTML = html; $('#cYes').textContent = yes; $('#cNo').hidden = yes === 'OK';
    const d = $('#confirm'); d.returnValue = ''; d.showModal();
    return new Promise((ok) => { $('#cYes').onclick = () => d.close('yes'); $('#cNo').onclick = () => d.close(''); d.onclose = () => ok(d.returnValue === 'yes'); });
  }
  function setBusy(v) { busy = v; document.querySelectorAll('.lock, #btnGo, #btnPack, #btnPackInstall').forEach((b) => { b.disabled = v; }); if (!v) buttons(); }
  function status(text, value, max) { $('#status').hidden = !text; $('#statusText').textContent = text || ''; const b = $('#bar'); if (value == null) b.removeAttribute('value'); else { b.max = max; b.value = value; } }
  function error(id, e) { $(id).hidden = !e; $(id).textContent = e ? say(e) : ''; }

  // ───── sterowniki ─────
  const selected = () => { const m = new Map(); if (st) { for (const d of st.devices) for (const u of [d.best, ...d.extras]) if (u && !off.has(u.id)) m.set(u.id, u); for (const u of st.loose) if (u.kind !== 'firmware' && !off.has(u.id)) m.set(u.id, u); } return [...m.values()]; };
  function buttons() {
    const n = selected().length, b = $('#btnGo');
    const odd = st && searched && !n ? st.devices.filter((d) => d.group === 'missing' || d.group === 'issue').length : 0;
    b.disabled = busy || !st || (searched && !n && !odd);
    b.textContent = !searched ? T('Znajdź sterowniki') : n ? T('Zainstaluj wybrane ({0})', n) : odd ? T('Pokaż, co sprawdzić ({0})', odd) : T('Nic do instalacji');
    $('#ctaNote').textContent = !searched ? T('Sterowniki pochodzą z Windows Update i są podpisane.') : n ? T('Do pobrania: {0}', mb(selected().reduce((a, u) => a + u.size, 0))) : odd ? T('Nowych sterowników nie ma.') : '';
    $('#btnPack').disabled = busy || !plan; $('#btnPackInstall').disabled = busy;
  }
  const extraBtns = (d) => (d.chip ? `<button data-open="chip" data-id="${esc(d.id)}">${esc(d.chip.name)}</button>` : '') + (d.catalog ? `<button data-open="catalog" data-id="${esc(d.id)}">${T('Katalog Microsoft')}</button>` : '') + `<button data-copy="${esc(d.ids[0] || d.id)}">${T('Kopiuj ID')}</button>`;
  function why(d) {
    if (d.generic) return T('Działa na ogólnym sterowniku Windows, bez akceleracji grafiki');
    if (d.code === 28) return T('Brak sterownika');
    if (d.code === 14) return T('Czeka na ponowne uruchomienie');
    if (d.group === 'issue') return T({ 10: 'Urządzenie nie może się uruchomić (kod 10). Pomaga ponowne uruchomienie albo sterownik od producenta komputera.', 24: 'Windows nie widzi teraz tego układu (kod 24). Sterownik jest. Zwykle układ jest uśpiony, bo nic nie jest do niego podłączone, na przykład port USB-C lub Thunderbolt.', 43: 'Urządzenie zgłosiło usterkę (kod 43). Odłącz je i podłącz ponownie albo uruchom komputer ponownie.' }[d.code] || 'Sterownik jest, ale urządzenie zgłasza kod {0}.', d.code);
    if (d.problem) return T('Urządzenie zgłasza błąd (kod {0})', d.code);
    return '';
  }
  function row(d, u, extra) {
    const now = d && d.version ? `${esc(d.version)}${d.date ? ` <span class="s">${esc(d.date)}</span>` : ''}` : '–';
    const reason = d && !extra ? why(d) : '';
    return `<div class="item"${d && !extra ? ` data-dev="${esc(d.id)}"` : ''}><span>${u ? `<input type="checkbox" class="lock" data-u="${esc(u.id)}" ${off.has(u.id) ? '' : 'checked'} aria-label="${esc(d ? d.name : u.title)}">` : ''}</span>
      <div><div class="n" data-notr>${esc(d ? d.name || d.ids[0] || d.id : u.title)}</div>${reason ? `<div class="bad">${reason}</div>` : ''}
        <div class="s">${extra ? T('Dodatek do sterownika') + ' · ' : ''}<span data-notr>${esc(u ? `Windows Update · ${u.provider} · ${mb(u.size)}` : d.provider || d.ids[0] || '')}</span>${!u && searched && d && d.problem && d.group !== 'issue' ? ` · ${T('Windows Update nie ma tego sterownika')}` : ''}</div></div>
      <div class="v" data-notr>${extra || !d ? '' : now}${u ? `<br><b>→ ${esc(u.version || '')} <span>${esc(u.date || '')}</span></b>` : ''}</div>
      <div class="a">${d && !u ? extraBtns(d) : ''}</div></div>`;
  }
  const oldRow = (d, u) => `<div class="item"><span></span><div><div class="n" data-notr>${esc(d.name)}</div><div class="s" data-notr>${esc(u.title)}</div></div><div class="v" data-notr>${esc(d.version)} <span class="s">${esc(d.date)}</span><br><span class="bad">→ ${esc(u.version)} ${esc(u.date)}</span></div><div class="a"><button class="lock" data-hide="${esc(u.id)}">${T('Zablokuj')}</button></div></div>`;
  const group = (title, sub, rows, closed) => !rows.length ? '' : closed
    ? `<details class="group"><summary>${title} (${rows.length}) <span class="sub">${sub}</span></summary>${rows.join('')}</details>`
    : `<section class="group"><h3>${title} (${rows.length}) <span class="sub">${sub}</span></h3>${rows.join('')}</section>`;
  function chipRow(c) {
    const d = st.devices.find((x) => x.id === c.id) || {}, first = (st.pc.laptop || st.pc.aio) && st.info.vendor, reason = c.kind === 'gpu' ? why(d) : '';
    return `<div class="item"><span></span><div><div class="n" data-notr>${esc(c.name || T('Chipset {0}', c.vendor))}</div>${reason ? `<div class="bad">${reason}</div>` : ''}${first ? `<div class="s">${T('Najpierw sprawdź sterownik od producenta komputera.')}</div>` : ''}</div>
      <div class="v" data-notr>${c.version ? `${esc(c.version)} <span class="s">${esc(c.date)}</span>` : ''}</div>
      <div class="a">${first ? `<button data-open="vendor">${esc(st.info.vendor.name)}</button>` : ''}<button data-open="tool" data-id="${esc(c.id)}">${esc(c.tool.name)}</button></div></div>`;
  }
  /* problemy opisywane przez innych właścicieli tego modelu */
  const TOPIC = [['all', 'Wszystkie'], ['heat', 'Przegrzewanie i wentylator'], ['start', 'Nie włącza się'], ['battery', 'Bateria i ładowanie'], ['screen', 'Ekran'], ['usb', 'Porty USB'], ['wifi', 'Wi-Fi'], ['sound', 'Dźwięk'], ['slow', 'Zacina się'], ['hinge', 'Zawiasy i obudowa']];
  let topic = 'all';
  const forum = (info) => `<section class="group" id="forum"><h3>${T('Problemy z tym modelem')} <span class="sub">${T('Zobacz, co piszą inni właściciele. Wybierz temat, a potem miejsce.')}</span></h3>
    <div class="topics" role="group">${TOPIC.map(([k, n]) => `<button data-topic="${k}" aria-pressed="${k === topic}">${T(n)}</button>`).join('')}</div>
    <div class="places">${[['elektroda', 'Elektroda'], ['reddit', 'Reddit'], ...(['Dell', 'Lenovo', 'HP', 'Acer', 'ASUS', 'MSI'].includes(info.vendor && info.vendor.name) ? [['maker', T('Forum {0}', info.vendor.name)]] : []), ['youtube', 'YouTube'], ['ifixit', 'iFixit'], ['web', T('Cały internet')]].map(([k, n]) => `<button data-place="${k}">${esc(n)} ↗</button>`).join('')}</div></section>`;
  function render() {
    const { pc, info } = st;
    $('#demo').hidden = !st.demo;
    $('#pcArt').innerHTML = pc.laptop ? LAPTOP : DESKTOP;
    $('#pcName').textContent = info.name;
    $('#pcInfo').textContent = [info.byBoard ? '' : info.board, pc.bios && `BIOS ${pc.bios}${pc.biosDate ? ` (${pc.biosDate})` : ''}`, pc.os].filter(Boolean).join(' · ');
    $('#btnVendor').hidden = !info.vendor; if (info.vendor) $('#btnVendor').textContent = T('Strona wsparcia {0}', info.vendor.name);
    $('#btnSerial').hidden = !pc.serial;
    $('#schema').hidden = !st.parts.length; if (st.parts.length) window.PakerSchema.draw($('#schema'), { parts: st.parts, laptop: pc.laptop, T, esc, go: goTo });
    const by = (g) => st.devices.filter((d) => d.group === g);
    const missing = by('missing').map((d) => row(d, d.best)), newer = by('newer').map((d) => row(d, d.best)), issue = by('issue').map((d) => row(d, null));
    const seen = new Set(), extras = [];
    for (const d of st.devices) for (const u of d.extras) if (!seen.has(u.id)) { seen.add(u.id); extras.push(row(d, u, true)); }
    // bez urządzenia nie ma czego zapisać w kopii ani cofnąć, więc mówimy o tym przed instalacją
    const away = st.loose.filter((u) => u.kind !== 'firmware').map((u) => row(null, u));
    const fw = [...st.devices.flatMap((d) => d.firmware), ...st.loose.filter((u) => u.kind === 'firmware')];
    const fwRows = [...new Map(fw.map((u) => [u.id, u])).values()].map((u) => `<div class="item"><span></span><div><div class="n" data-notr>${esc(u.title)}</div></div><div class="v" data-notr>${esc(u.date || '')}</div><div class="a">${info.vendor ? `<button data-open="vendor">${esc(info.vendor.name)}</button>` : ''}</div></div>`);
    const good = by('ok').filter((d) => d.version).sort((a, b) => (/microsoft/i.test(a.provider) - /microsoft/i.test(b.provider)) || a.name.localeCompare(b.name)).map((d) => row(d, null));
    $('#list').innerHTML = group(T('Brakujące i z błędem'), '', missing)
      + (issue.length ? `<div id="issues">${group(T('Sterownik jest, ale sprawdź urządzenie'), T('Jeśli wszystko działa, możesz to zostawić.'), issue)}<div class="issue-acts"><button class="lock" id="btnAgain">${T('Wykryj ponownie')}</button><button class="lock" id="btnBoot">${T('Uruchom komputer ponownie')}</button>${info.vendor ? `<button data-open="vendor">${T('Strona wsparcia {0}', info.vendor.name)}</button>` : ''}</div></div>` : '')
      + group(T('Nowsze wersje'), T('Jeśli wszystko działa, nie musisz ich instalować.'), newer) + group(T('Windows może wgrać starszą wersję'), T('Zablokuj, jeśli obecny sterownik działa dobrze.'), st.devices.flatMap((d) => d.older.map((u) => oldRow(d, u)))) + group(T('Dodatki'), '', extras)
      + group(T('Bez podłączonego urządzenia'), T('Podłącz urządzenie i wyszukaj ponownie. Bez niego program nie zrobi kopii i nie cofnie tej instalacji.'), away)
      + group(T('Grafika i chipset'), T('Najnowszą wersję pobierzesz narzędziem producenta układu.'), st.chips.map(chipRow))
      + group(T('BIOS i firmware'), T('Tych program nie instaluje. Zrób to narzędziem producenta.'), fwRows, true)
      + (!missing.length ? `<p class="empty">${T('Żadnemu urządzeniu nie brakuje sterownika.')}</p>` : '')
      + (info.name && info.name !== 'PC' ? forum(info) : '')
      + group(T('W porządku'), '', good, true);
    buttons();
  }
  // Kliknięta część schematu: przewija do jej urządzeń i na chwilę je podświetla.
  function goTo(ids) {
    const rows = [...document.querySelectorAll('#list [data-dev]')].filter((x) => ids.includes(x.dataset.dev)); if (!rows.length) return;
    for (const r of rows) { const d = r.closest('details'); if (d) d.open = true; r.classList.remove('flash'); void r.offsetWidth; r.classList.add('flash'); }
    rows[0].scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  // Domyślnie zaznaczone są tylko brakujące; działających nie ruszamy bez decyzji użytkownika.
  function preselect() { off = new Set(); for (const d of st.devices) { if (d.best && d.best.kind !== 'missing') off.add(d.best.id); if (d.group !== 'missing') d.extras.forEach((u) => off.add(u.id)); } st.loose.forEach((u) => off.add(u.id)); for (const d of st.devices) if (d.best && d.best.kind === 'missing') off.delete(d.best.id); }
  async function work(text, fn) { setBusy(true); error('#error'); status(T(text)); try { return await fn(); } catch (e) { error('#error', e); return null; } finally { status(''); setBusy(false); } }
  async function scan() { const r = await work('Sprawdzam urządzenia…', () => api.scan()); if (r) { st = r; searched = false; off = new Set(); render(); } return r; }
  async function search() { const r = await work('Szukam w Windows Update. To może potrwać kilka minut…', () => api.search()); if (r) { st = r; searched = true; preselect(); render(); } }

  async function install(withoutRestore) {
    const list = selected();
    if (!withoutRestore) {
      const eula = list.filter((u) => u.eula);
      const ok = await ask(T('Zainstalować sterowniki ({0})?', list.length), `<ul data-notr>${list.map((u) => `<li>${esc(u.title)}</li>`).join('')}</ul>
        <p>${T('Najpierw powstanie punkt przywracania i kopia obecnych sterowników. Ekran może mrugnąć, a sieć na chwilę zniknąć.')}</p>
        ${eula.length ? `<p>${T('Instalując, akceptujesz licencje:')}</p>${eula.map((u) => `<div class="eula" data-notr>${esc(u.eula)}</div>`).join('')}` : ''}`, T('Zainstaluj'));
      if (!ok) return;
    }
    const r = await work(withoutRestore ? 'Instaluję…' : 'Tworzę punkt przywracania…', () => api.install({ ids: list.map((u) => u.id), restore: !withoutRestore, withoutRestore: !!withoutRestore }));
    if (!r) return;
    if (r.stopped === 'restore') {
      if (await ask(T('Nie udało się utworzyć punktu przywracania'), `<p>${T('Ochrona systemu jest pewnie wyłączona. Kopie obecnych sterowników i tak powstaną, więc zmiany da się cofnąć w zakładce Historia. Kontynuować?')}</p>`, T('Kontynuuj'))) await install(true);
      return;
    }
    const WHY = { reboot: T('Windows czeka na ponowne uruchomienie. Uruchom komputer ponownie i zainstaluj ten sterownik jeszcze raz.'), '0x80240016': T('Windows Update instaluje teraz coś innego. Spróbuj za chwilę.') };
    const good = r.results.filter((x) => x.ok), bad = r.results.filter((x) => !x.ok);
    const restart = await ask(T('Zainstalowano: {0} z {1}', good.length, r.results.length), `${bad.length ? `<p class="bad">${T('Nie udało się:')}</p><ul data-notr>${bad.map((x) => `<li>${esc(x.name)}${WHY[x.code] ? `<br><small>${esc(WHY[x.code])}</small>` : ` (${esc(x.code)})`}</li>`).join('')}</ul>` : ''}${r.reboot ? `<p>${T('Aby dokończyć, uruchom komputer ponownie. Zapisz najpierw otwarte pliki.')}</p>` : ''}`, r.reboot ? T('Uruchom ponownie') : 'OK');
    if (r.reboot && restart) { api.restart(); return; }
    if (await scan()) await search();
  }
  $('#btnGo').onclick = () => (!searched ? search() : selected().length ? install() : goTo(st.devices.filter((d) => d.group === 'missing' || d.group === 'issue').map((d) => d.id)));
  async function again() { const r = await work('Wykrywam sprzęt od nowa…', () => api.rescan()); if (r) { const n = r.devices.filter((d) => d.group === 'issue').length; st = r; preselect(); render(); if (!n) { status(T('Wszystko odpowiada.')); $('#bar').hidden = true; setTimeout(() => { status(''); $('#bar').hidden = false; }, 6000); } } }
  $('#list').addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (b && b.dataset.topic) { topic = b.dataset.topic; for (const x of $('#forum').querySelectorAll('[data-topic]')) x.setAttribute('aria-pressed', x === b); } if (b && b.dataset.place) api.open({ what: 'forum', url: { topic, where: b.dataset.place } });
    if (e.target.id === 'btnAgain') again();
    if (e.target.id === 'btnBoot' && await ask(T('Uruchomić komputer ponownie?'), `<p>${T('Zapisz najpierw otwarte dokumenty.')}</p>`, T('Uruchom ponownie'))) api.restart();
  });
  $('#btnVendor').onclick = () => vendorPage();
  /* strona dokładnie tego komputera; gdy producent każe wpisać numer, mamy go już w schowku */
  async function vendorPage() { const r = await api.open({ what: 'vendor', lang: window.PakerI18n.lang }); if (r && r.copied) { status(T('Numer seryjny {0} jest skopiowany. Wklej go na stronie producenta (Ctrl+V).', r.copied)); $('#bar').hidden = true; setTimeout(() => { status(''); $('#bar').hidden = false; }, 12000); } }
  $('#btnSearchModel').onclick = () => api.open({ what: 'search' });
  const copied = (b) => { const t = b.textContent; b.textContent = T('Skopiowano'); setTimeout(() => { b.textContent = t; }, 1200); };
  $('#btnSerial').onclick = (e) => { api.copy(st.pc.serial); copied(e.target); };
  $('#list').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.hide) { hide(b.dataset.hide); return; }
    if (b.dataset.open === 'vendor') vendorPage(); else if (b.dataset.open) api.open({ what: b.dataset.open, device: b.dataset.id }); else if (b.dataset.copy) { api.copy(b.dataset.copy); copied(b); }
  };
  $('#list').onchange = (e) => {
    const id = e.target.dataset.u; if (!id) return;
    if (e.target.checked) off.delete(id); else off.add(id);
    document.querySelectorAll(`[data-u="${CSS.escape(id)}"]`).forEach((x) => { x.checked = e.target.checked; }); buttons();
  };

  // ───── przed formatem ─────
  let plan = null;
  function planText() { const p = $('#packPrinters').checked ? plan.all : plan.base; $('#planInfo').textContent = T('Do zapisania: {0} sterowników, {1}', p.count, mb(p.size)); }
  function packStatus(text, value, max) { $('#packStatus').hidden = !text; $('#packText').textContent = text || ''; const b = $('#packBar'); if (value == null) b.removeAttribute('value'); else { b.max = max; b.value = value; } }
  async function packWork(text, fn) { setBusy(true); error('#packError'); $('#packResult').hidden = true; packStatus(T(text)); try { return await fn(); } catch (e) { error('#packError', e); return null; } finally { packStatus(''); setBusy(false); } }
  async function loadPlan() {
    if (busy) { $('#planInfo').textContent = T('Program jest zajęty. Poczekaj na koniec bieżącej pracy.'); return; }
    plan = await packWork('Odczytuję sterowniki…', () => api.packPlan()); if (plan) planText(); else $('#planInfo').textContent = ''; buttons();
  }
  $('#packPrinters').onchange = () => plan && planText();
  function packResult(html) { $('#packResult').innerHTML = html; $('#packResult').hidden = false; }
  $('#btnPack').onclick = async () => {
    const online = $('#packOnline').checked, polish = window.PakerI18n.lang === 'pl', cmd = polish ? 'INSTALUJ.cmd' : 'INSTALL.cmd';
    if (online && !searched) { const found = await packWork('Szukam w Windows Update. To może potrwać kilka minut…', () => api.search()); if (!found) return; st = found; searched = true; preselect(); render(); }
    const text = { other: T('Uwaga: to inny komputer niż ten z paczki:'), ask: T('Kontynuować? (T/N)'), done: T('Zainstalowano:'), skip: T('Pominięto:'), fail: T('Błędy:'), reboot: T('Uruchom komputer ponownie, aby dokończyć.') };
    const readme = [`${T('Sterowniki by Paker')}: ${st.info.name}`, '', T('Uruchom plik {0} i zgódź się na pytanie Windows. Internet nie jest potrzebny.', cmd), '', T('Instalator Windows 11 wymaga sieci, a Wi-Fi nie działa? Naciśnij Shift+F10 (na części laptopów Fn+Shift+F10) i uruchom ten plik z wiersza poleceń.'), `"D:\\{folder}\\${cmd}"`, ''].join('\n');
    const r = await packWork('Zapisuję paczkę…', () => api.packCreate({ online, printers: $('#packPrinters').checked, text, readme, polish }));
    if (!r) return;
    packResult(`<h3 class="good">${T('Paczka gotowa: {0} sterowników', r.count)}</h3><p data-notr>${esc(r.dir)}</p>${r.failed.length ? `<p class="bad">${T('Nie udało się zapisać:')}</p><ul data-notr>${r.failed.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}<p>${T('Po formacie uruchom z tego folderu plik {0}.', r.cmd)}</p><button id="openPack">${T('Otwórz folder')}</button>`);
    $('#openPack').onclick = () => api.folder(r.dir);
  };
  $('#btnPackInstall').onclick = async () => {
    const p = await packWork('Czytam paczkę…', () => api.packPick()); if (!p) return;
    if (!await ask(T('Wgrać sterowniki z paczki ({0})?', p.count), `<p data-notr><b>${esc(p.pc)}</b></p>${p.other ? `<p class="bad">${T('Ta paczka pochodzi z innego komputera. Windows wgra tylko pasujące sterowniki.')}</p>` : ''}<p>${T('Wgrywaj tylko paczki, które sam przygotowałeś.')}</p>`, T('Zainstaluj'))) return;
    const r = await packWork('Instaluję…', () => api.packInstall()); if (!r) return;
    packResult(`<h3>${T('Zainstalowano: {0}, pominięto: {1}', r.ok, r.skip)}</h3>${[].concat(r.failed || []).length ? `<p class="bad">${T('Nie udało się:')}</p><ul data-notr>${[].concat(r.failed).map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}${r.reboot ? `<p>${T('Uruchom komputer ponownie, aby dokończyć.')}</p>` : ''}`);
    await scan();
  };

  // ───── ochrona ─────
  let guardSeen = false;
  async function sideWork(box, text, fn) { const bar = $(`#${box}Status`), t = $(`#${box}Text`); setBusy(true); error(`#${box}Error`); bar.hidden = false; t.textContent = T(text); try { return await fn(); } catch (e) { error(`#${box}Error`, e); return null; } finally { bar.hidden = true; setBusy(false); } }
  function showHidden(list) { $('#hiddenList').innerHTML = list.length ? list.map((h) => `<div class="kv"><span data-notr>${esc(h.title)}</span> <button class="lock" data-unhide="${esc(h.id)}">${T('Odblokuj')}</button></div>`).join('') : `<p class="note">${T('Nic nie jest zablokowane.')}</p>`; }
  async function loadGuard() { if (busy) return; const g = await sideWork('guard', 'Sprawdzam…', () => api.guardStatus(false)); if (g) { guardSeen = true; $('#policy').checked = g.policy; } }
  $('#policy').onchange = async (e) => { const on = e.target.checked; const g = await sideWork('guard', 'Zapisuję…', () => api.guardPolicy(on)); e.target.checked = g ? g.policy : !on; };
  $('#btnHidden').onclick = async () => { const g = await sideWork('guard', 'Szukam w Windows Update. To może potrwać kilka minut…', () => api.guardStatus(true)); if (g) showHidden(g.hidden); };
  $('#hiddenList').onclick = async (e) => { const id = e.target.dataset && e.target.dataset.unhide; if (!id) return; const g = await sideWork('guard', 'Zapisuję…', () => api.guardHide({ id, on: false })); if (g) showHidden(g.hidden); };
  async function hide(id) { const g = await work('Zapisuję…', () => api.guardHide({ id, on: true })); if (g) { st = g.state; render(); showHidden(g.hidden); } }
  $('#btnCheck').onclick = async () => {
    const c = await sideWork('guard', 'Sprawdzam…', () => api.check()); if (!c) return;
    const li = (kind, text, names) => `<li class="${kind}">${text}${names && names.length ? `<div class="s note" data-notr>${names.map(esc).join(', ')}</div>` : ''}</li>`;
    $('#checkList').innerHTML = (c.pxBad ? li('warn', T('Sterownik PxHlpa64.sys {0} może zapętlić start Windows 11. Zaktualizuj lub odinstaluj program, który go używa (zwykle stary program do nagrywania płyt).', c.px)) : li('ok', T('Nie ma sterownika znanego z blokowania startu Windows 11.')))
      + (c.blocked.length ? li('warn', T('Windows odrzucił te sterowniki w ostatnich 30 dniach. Poszukaj nowszej wersji programu, do którego należą:'), c.blocked) : li('ok', T('Windows nie odrzucił żadnego sterownika w ostatnich 30 dniach.')))
      + (c.unsigned.length ? li('warn', T('Sterowniki bez podpisu:'), c.unsigned) : li('ok', T('Wszystkie sterowniki są podpisane.')))
      + li(c.integrity ? 'ok' : 'info', T(c.integrity ? 'Integralność pamięci jest włączona.' : 'Integralność pamięci jest wyłączona.'))
      + (c.blocklist === false ? li('info', T('Lista blokowanych, niebezpiecznych sterowników jest wyłączona.')) : '');
  };

  // ───── inny komputer ─────
  $('#otherForm').onsubmit = async (e) => {
    e.preventDefault(); const q = $('#otherQ').value.trim(); if (!q || busy) return;
    const r = await sideWork('other', 'Szukam w katalogach producentów…', () => api.catalog(q)); if (!r) return;
    $('#otherList').innerHTML = (r.missing.length ? `<div class="hint">${T('Nie udało się pobrać katalogu: {0}', r.missing.join(', '))}</div>` : '') + (r.total ? `<section class="group"><h3>${T('Znaleziono: {0}', r.total)} <span class="sub">${T('Po pobraniu sprawdź sumę SHA-256.')}</span></h3>${r.items.map((p) => `<div class="item"><span></span><div><div class="n" data-notr>${esc(p.m)}</div><div class="s" data-notr>${esc(p.v)} · ${esc(p.os)}${p.id ? ` · ${esc(p.id.split(',').slice(0, 6).join(', '))}` : ''}</div></div><div class="v" data-notr>${esc(p.d)}${p.s ? `<br>${mb(p.s)}` : ''}</div><div class="a">${p.h ? `<button data-sum="${esc(p.h)}">${T('Kopiuj SHA-256')}</button>` : ''}<button class="dark" data-pack="${esc(p.u)}">${T('Pobierz')}</button></div></div>`).join('')}</section>` : `<p class="empty">${T('Nie ma takiego modelu w katalogach Dell, HP i Lenovo. Sprawdź stronę producenta.')}</p>`);
  };
  $('#otherList').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.pack) api.open({ what: 'pack', url: b.dataset.pack }); else { api.copy(b.dataset.sum); copied(b); } };

  // ───── historia ─────
  async function loadHistory(msg) {
    const h = await api.history();
    $('#historyList').innerHTML = (msg ? `<div class="hint">${esc(msg)}</div>` : '') + (h.length ? `<section class="group">${h.map((x) => `<div class="item"><span></span><div><div class="n" data-notr>${esc(x.name)}</div><div class="s" data-notr>${esc(new Date(x.at).toLocaleString(window.PakerI18n.lang))}</div></div><div class="v" data-notr>${esc(x.old || '–')} → ${esc(x.version)}</div><div class="a">${x.undone === 'lost' ? `<span class="bad">${T('Poprzedni nie wrócił')}</span>` : x.undone ? T('Cofnięto') : x.canUndo ? `<button class="lock" data-undo="${esc(x.at)}">${T('Cofnij')}</button>` : ''}</div></div>`).join('')}</section>` : `<p class="empty">${T('Tu pojawią się sterowniki zainstalowane tym programem. Większość można cofnąć.')}</p>`);
  }
  $('#historyList').onclick = async (e) => {
    const at = e.target.dataset && e.target.dataset.undo; if (!at || busy) return;
    if (!await ask(T('Cofnąć ten sterownik?'), `<p>${T('Program usunie nowy sterownik i przywróci poprzedni.')}</p>`, T('Cofnij'))) return;
    setBusy(true); let msg, r; try { r = await api.undo(at); msg = r.state === 'lost' ? T('Nowy sterownik usunięto, ale poprzedni nie wrócił. Użyj punktu przywracania albo Menedżera urządzeń.') : r.reboot ? T('Uruchom komputer ponownie, aby dokończyć.') : r.state === 'other' ? T('Nowy sterownik usunięto. Windows wybrał inny niż poprzednio, sprawdź, czy urządzenie działa.') : T('Cofnięto'); } catch (err) { msg = say(err); } setBusy(false);
    await loadHistory(msg); if (st) await scan();
    if (r && r.update && r.state !== 'lost' && await ask(T('Zablokować ten sterownik?'), `<p>${T('Windows Update może wgrać go ponownie. Blokadę zdejmiesz w zakładce Ochrona.')}</p>`, T('Zablokuj'))) {
      setBusy(true); try { const g = await api.guardHide({ id: r.update, on: true }); if (g.state) { st = g.state; render(); } showHidden(g.hidden); msg += ' · ' + T('Sterownik zablokowany.'); } catch (err) { msg += ' · ' + say(err); } setBusy(false);
      await loadHistory(msg);
    }
  };

  api.on(({ type, data }) => {
    if (type === 'blocked') { status(T('Trwa instalacja. Nie zamykaj programu.')); packStatus($('#tab-pack').hidden ? '' : T('Trwa instalacja. Nie zamykaj programu.')); }
    if (type === 'install' && data.step === 'wait') status(T('Windows kończy inną instalację. Czekam…') + ' ' + data.name, data.index + 0.5, data.total);
    else if (type === 'install' && data.step !== 'restore') status(T(data.step === 'download' ? 'Pobieram {0}/{1}:' : 'Instaluję {0}/{1}:', data.index + 1, data.total) + ' ' + data.name, data.index + (data.step === 'install' ? 0.5 : 0), data.total);
    if (type === 'pack') packStatus(`${data.index}/${data.total} ${data.name}`, data.index, data.total);
  });

  $('#btnSite').onclick = () => api.open({ what: 'site' });
  $('#btnFeedback').onclick = async () => { $('#fbImg').src = await api.feedbackShot(); $('#fbSend').disabled = !$('#fbText').value.trim(); $('#fb').showModal(); };
  $('#fbText').oninput = () => { $('#fbSend').disabled = !$('#fbText').value.trim(); };
  $('#fbCancel').onclick = () => $('#fb').close();
  $('#fbSend').onclick = async () => { await api.feedbackSend({ kind: $('#fbKind').value, text: $('#fbText').value, withShot: $('#fbShot').checked, withInfo: $('#fbInfo').checked }); $('#fb').close(); };
  scan();
})();
