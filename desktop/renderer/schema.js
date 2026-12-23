'use strict';
/* Schemat komputera: części świecą na zielono (sterownik jest) albo czerwono (brak). Rysunek własny, bez plików graficznych. */
window.PakerSchema = (() => {
  const chip = (x, y, w, h) => { let p = ''; for (let i = 6; i < w - 3; i += 8) p += `M${x + i} ${y - 4}v4M${x + i} ${y + h}v4`; for (let i = 6; i < h - 3; i += 8) p += `M${x - 4} ${y + i}h4M${x + w} ${y + i}h4`; return `<path class="pins" d="${p}"/><rect class="body" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/><rect class="core" x="${x + w * .22}" y="${y + h * .22}" width="${w * .56}" height="${h * .56}" rx="2"/>`; };
  const fan = (x, y, r) => `<circle class="body" cx="${x}" cy="${y}" r="${r}"/><g transform="translate(${x} ${y})"><g class="spin">${[0, 60, 120, 180, 240, 300].map((a) => `<path class="blade" transform="rotate(${a})" d="M0 0C${r * .1} ${-r * .5} ${r * .55} ${-r * .7} ${r * .5} ${-r * .78}A${r * .92} ${r * .92} 0 0 0 0 ${-r * .9}Z"/>`).join('')}<circle class="core" r="${r * .2}"/></g></g>`;
  const waves = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path class="wave" d="M-7 -8a10 10 0 0 1 14 0"/><path class="wave w2" d="M-12 -14a18 18 0 0 1 24 0"/><path class="wave w3" d="M-17 -20a26 26 0 0 1 34 0"/></g>`;
  const plug = (x, y, d) => `<rect class="body" x="${x}" y="${y}" width="24" height="18" rx="3"/><path class="pins" d="M${x + 5} ${y + 5}v8M${x + 10} ${y + 5}v8M${x + 15} ${y + 5}v8M${x + 20} ${y + 5}v8"/><path class="cable" d="${d}"/>`;
  const rune = (x, y) => `<path class="sign" d="M${x - 4} ${y - 4}l8 8-4 4v-16l4 4-8 8"/>`;
  const grille = (x, y, n, m) => { let s = ''; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) s += `<circle class="dotg" cx="${x + i * 8}" cy="${y + j * 8}" r="2.3"/>`; return s; };
  const g = (part, inner) => `<g class="part" data-part="${part}" tabindex="0" role="button">${inner}</g>`;

  const LAPTOP = () => `<svg viewBox="0 0 640 400" class="pc" role="group">
    <rect class="hull" x="146" y="34" width="348" height="182" rx="13"/><path class="hull" d="M130 224h380q6 0 9 6l66 136q4 10-7 10H62q-11 0-7-10l66-136q3-6 9-6z"/><rect class="hinge" x="176" y="214" width="288" height="11" rx="4"/>
    <path class="pcb" d="M144 232h352l33 70H111z"/>
    ${g('gpu', `<rect class="screen" x="160" y="50" width="320" height="152" rx="5"/><path class="shine" d="M160 202l104-152h70L230 202z"/><path class="curve" d="M196 170l44-48 38 30 52-66 40 44 66-52"/><path class="trace" d="M385 238V206"/>${chip(362, 242, 46, 42)}`)}
    ${g('camera', '<circle class="body" cx="320" cy="42" r="5.5"/><circle class="core" cx="320" cy="42" r="2.4"/>')}
    ${g('wifi', `<path class="trace" d="M462 236V222H488V52"/>${waves(490, 32, 38)}${waves(150, 32, -38)}<path class="trace" d="M440 246H430V228H152V52"/><rect class="body" x="440" y="238" width="44" height="20" rx="3"/><rect class="core" x="448" y="243" width="14" height="10" rx="2"/><circle class="dotg" cx="472" cy="248" r="3"/>`)}
    ${g('bt', `<rect class="body" x="450" y="268" width="28" height="24" rx="4"/>${rune(464, 280)}`)}
    ${g('storage', '<rect class="body" x="152" y="240" width="66" height="20" rx="3"/><path class="pins" d="M148 244v12"/><rect class="core" x="160" y="244" width="16" height="12" rx="1"/><rect class="core" x="180" y="244" width="16" height="12" rx="1"/>')}
    ${g('chipset', chip(290, 246, 48, 38))}
    ${g('sound', `<path class="trace" d="M226 278H112V316"/><path class="trace" d="M243 290V304H534V316"/>${chip(230, 266, 26, 20)}${grille(84, 324, 7, 5)}${grille(510, 324, 7, 5)}`)}
    ${g('input', `${[0, 1].map((r) => Array.from({ length: 20 }, (_, i) => `<rect class="key" x="${153 + i * 17 - r * 3}" y="${308 + r * 10}" width="14" height="8" rx="1.5"/>`).join('')).join('')}<rect class="body" x="252" y="332" width="136" height="38" rx="5"/>`)}
    ${g('finger', '<rect class="body" x="452" y="336" width="26" height="26" rx="6"/><path class="sign" d="M459 354v-6a6 6 0 0 1 12 0v5M463 356v-8a2 2 0 0 1 4 0v9"/>')}
    ${g('usb', `<rect class="port" x="84" y="272" width="24" height="16" rx="2"/>${plug(56, 271, 'M56 280C30 280 34 330 4 336')}`)}
    ${g('lan', `<rect class="port" x="533" y="270" width="24" height="20" rx="2"/>${plug(562, 271, 'M586 280C612 280 606 330 636 336')}`)}</svg>`;

  const DESKTOP = () => `<svg viewBox="0 0 640 400" class="pc" role="group">
    <path class="hull" d="M100 222h30l5 24H95z"/><rect class="hull" x="14" y="82" width="202" height="142" rx="9"/><rect class="hull" x="300" y="18" width="284" height="356" rx="15"/><rect class="glass" x="314" y="32" width="256" height="328" rx="8"/><path class="hull" d="M330 374h34v10h-34zM520 374h34v10h-34z"/>
    <rect class="pcb" x="328" y="44" width="188" height="214" rx="5"/><g class="ram"><rect x="468" y="58" width="7" height="92" rx="1"/><rect x="480" y="58" width="7" height="92" rx="1"/><rect x="492" y="58" width="7" height="92" rx="1"/></g>
    <rect class="psu" x="322" y="296" width="104" height="58" rx="5"/><circle class="psu2" cx="374" cy="325" r="20"/>
    ${g('chipset', `${fan(418, 106, 36)}${chip(456, 224, 34, 24)}<path class="trace" d="M430 142V168"/>`)}
    ${g('gpu', `<rect class="screen" x="24" y="92" width="182" height="122" rx="4"/><path class="shine" d="M24 214l74-122h48L72 214z"/><path class="curve" d="M44 192l28-34 26 22 34-52 26 34 30-40"/><path class="cable" d="M318 196C262 196 262 152 216 152"/><rect class="body" x="318" y="170" width="206" height="48" rx="6"/><path class="pins" d="M318 176v36"/>${fan(368, 194, 19)}${fan(420, 194, 19)}${fan(472, 194, 19)}`)}
    ${g('camera', '<rect class="body" x="101" y="70" width="28" height="13" rx="5"/><circle class="core" cx="115" cy="76.500" r="4"/>')}
    ${g('sound', `<path class="cable" d="M300 240C246 240 252 290 208 290"/><path class="trace" d="M340 238H300"/>${chip(344, 228, 26, 20)}${[34, 162].map((x) => `<rect class="body" x="${x}" y="254" width="40" height="66" rx="6"/><circle class="core" cx="${x + 20}" cy="268" r="6"/><circle class="coreo" cx="${x + 20}" cy="296" r="14"/><circle class="core" cx="${x + 20}" cy="296" r="6"/>`).join('')}`)}
    ${g('wifi', `<path class="trace" d="M338 66H300"/><rect class="body" x="338" y="56" width="36" height="20" rx="3"/><rect class="core" x="344" y="61" width="12" height="10" rx="2"/><path class="ant" d="M300 66L276 40M300 72L268 62"/>${waves(272, 36, -42)}`)}
    ${g('bt', `<rect class="body" x="340" y="84" width="26" height="24" rx="4"/>${rune(353, 96)}`)}
    ${g('lan', `<rect class="port" x="296" y="118" width="22" height="20" rx="2"/>${plug(268, 119, 'M268 128C240 128 250 60 236 40C228 26 190 34 150 28')}`)}
    ${g('usb', `<rect class="port" x="574" y="112" width="12" height="20" rx="2"/><rect class="port" x="574" y="142" width="12" height="20" rx="2"/><rect class="body" x="590" y="112" width="38" height="20" rx="4"/><path class="pins" d="M586 117v10"/><circle class="core" cx="616" cy="122" r="3.500"/>`)}
    ${g('storage', '<rect class="body" x="446" y="276" width="110" height="34" rx="4"/><rect class="core" x="454" y="284" width="42" height="18" rx="2"/><circle class="dotg" cx="544" cy="293" r="3"/><rect class="body" x="446" y="318" width="110" height="34" rx="4"/><rect class="core" x="454" y="326" width="42" height="18" rx="2"/><circle class="dotg" cx="544" cy="335" r="3"/><path class="trace" d="M500 276V252"/>')}
    ${g('input', `<rect class="body" x="28" y="340" width="142" height="34" rx="5"/>${[0, 1, 2].map((r) => Array.from({ length: 12 }, (_, i) => `<rect class="key" x="${34 + i * 11}" y="${345 + r * 9}" width="8.500" height="6.500" rx="1.200"/>`).join('')).join('')}<rect class="body" x="184" y="338" width="24" height="38" rx="12"/><path class="pins" d="M196 344v9"/>`)}
    ${g('finger', '<rect class="body" x="226" y="346" width="26" height="26" rx="6"/><path class="sign" d="M233 364v-6a6 6 0 0 1 12 0v5M237 366v-8a2 2 0 0 1 4 0v9"/>')}</svg>`;

  /** parts: [{part,state,names,ids}], go(ids, part) – przejście do urządzenia na liście */
  function draw(box, { parts, laptop, T, esc, go }) {
    const NAME = { gpu: T('Grafika i ekran'), sound: T('Dźwięk i głośniki'), wifi: T('Wi-Fi'), bt: T('Bluetooth'), lan: T('Sieć przewodowa (LAN)'), usb: T('Porty USB'), storage: T('Dyski'), chipset: T('Płyta główna i procesor'), camera: T('Kamera'), input: T('Klawiatura i mysz'), finger: T('Czytnik linii papilarnych'), other: T('Inne urządzenia') };
    const SAY = { ok: T('sterownik jest'), warn: T('jest nowszy sterownik'), bad: T('brak sterownika lub błąd') };
    const by = Object.fromEntries(parts.map((p) => [p.part, p]));
    const order = [...parts].sort((a, b) => ({ bad: 0, warn: 1, ok: 2 }[a.state] - { bad: 0, warn: 1, ok: 2 }[b.state]));
    box.innerHTML = `<div class="schema-art">${laptop ? LAPTOP() : DESKTOP()}</div><ul class="schema-list">${order.map((p) => `<li><button type="button" class="st-${p.state}" data-part="${p.part}"><i></i><span><b>${esc(NAME[p.part])}</b><small>${esc(SAY[p.state])}</small><small data-notr>${esc(p.names[0] || '')}${p.names.length > 1 ? ` +${p.names.length - 1}` : ''}</small></span></button></li>`).join('')}</ul>`;
    for (const el of box.querySelectorAll('svg .part')) {
      const p = by[el.dataset.part];
      if (!p) { el.classList.add('none'); el.removeAttribute('tabindex'); el.removeAttribute('role'); el.setAttribute('aria-hidden', 'true'); continue; }
      el.classList.add('st-' + p.state); el.setAttribute('aria-label', `${NAME[p.part]}: ${SAY[p.state]}`);
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'title'); t.textContent = `${NAME[p.part]}: ${SAY[p.state]}\n${p.names.join('\n')}`; el.prepend(t);
    }
    const all = (k) => box.querySelectorAll(`[data-part="${k}"]`);
    const mark = (e, on) => { const el = e.target.closest('[data-part]'); if (el && by[el.dataset.part]) { for (const x of box.querySelectorAll('.hot')) x.classList.remove('hot'); if (on) for (const x of all(el.dataset.part)) x.classList.add('hot'); } };
    box.onpointerover = (e) => mark(e, true); box.onpointerleave = () => { for (const x of box.querySelectorAll('.hot')) x.classList.remove('hot'); };
    box.onfocusin = (e) => mark(e, true);
    const open = (e) => { const p = by[e.target.closest('[data-part]')?.dataset.part]; if (p) go(p.ids, p); };
    box.onclick = open; box.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('svg')) { e.preventDefault(); open(e); } };
  }
  return { draw };
})();
