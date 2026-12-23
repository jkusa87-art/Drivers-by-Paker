'use strict';
/* Schemat komputera w kolorach Paker: pomarańczowe = sterownik jest, czerwone = brak, niebieskie = jest nowszy. Rysunek własny (SVG), każda część i etykieta pokazuje prawdziwy stan. */
window.PakerSchema = (() => {
  const g = (part, inner) => `<g class="part" data-part="${part}" tabindex="0" role="button">${inner}</g>`;
  const R = (cls, x, y, w, h, r = 3) => `<rect class="${cls}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/>`;
  const C = (cls, x, y, r) => `<circle class="${cls}" cx="${x}" cy="${y}" r="${r}"/>`;
  const P = (cls, d) => `<path class="${cls}" d="${d}"/>`;
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const fan = (x, y, r, still) => `${C('fanbox', x, y, r)}${C('ring', x, y, r * .93)}<g transform="translate(${x} ${y})"><g class="${still ? '' : 'spin'}">${many(9, (i) => `<path class="blade" transform="rotate(${i * 40})" d="M0 0C${r * .16} ${-r * .3} ${r * .44} ${-r * .6} ${r * .34} ${-r * .8}A${r * .87} ${r * .87} 0 0 0 ${-r * .02} ${-r * .86}C${r * .1} ${-r * .55} 0 ${-r * .3} 0 0Z"/>`)}</g><circle class="hub" r="${r * .3}"/><circle class="a" r="${r * .12}"/></g>`;
  const chip = (x, y, w, h) => { let d = ''; for (let i = 5; i < w - 3; i += 6) d += `M${x + i} ${y - 4}v4M${x + i} ${y + h}v4`; for (let i = 5; i < h - 3; i += 6) d += `M${x - 4} ${y + i}h4M${x + w} ${y + i}h4`; return `${P('l thin', d)}${R('silicon', x, y, w, h, 3)}${R('a', x + w * .26, y + h * .26, w * .48, h * .48, 2)}`; };
  const waves = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})">${P('wave', 'M-7 -8a10 10 0 0 1 14 0')}${P('wave w2', 'M-13 -15a19 19 0 0 1 26 0')}${P('wave w3', 'M-19 -22a28 28 0 0 1 38 0')}</g>`;
  const rune = (x, y) => P('rune', `M${x - 4} ${y - 4}l8 8-4 4v-16l4 4-8 8`);
  const cable = (d) => P('cable0', d) + P('cable', d) + P('pulse', d);
  const plug = (x, y, left) => `${R('m', x, y, 20, 16)}${P('l thin', left ? `M${x + 14} ${y + 4}v8M${x + 10} ${y + 4}v8` : `M${x + 6} ${y + 4}v8M${x + 10} ${y + 4}v8`)}${R('a', left ? x + 20 : x - 6, y + 4, 6, 8, 1)}`;
  const speaker = (x, y) => `${R('m', x, y, 48, 76, 6)}${R('m2', x + 4, y + 4, 40, 68, 4)}${C('hub', x + 24, y + 19, 9)}${C('a', x + 24, y + 19, 4)}${C('hub', x + 24, y + 48, 16)}${C('o', x + 24, y + 48, 12)}${C('a cone', x + 24, y + 48, 6)}`;
  const keys = (x, y, n, m, w, h) => many(m, (r) => many(n, (i) => R('key', x + i * w, y + r * h, w - 3, h - 3, 1.5)));
  const curve = (x, y, w, h) => { const q = [[0, .74], [.12, .56], [.22, .66], [.36, .22], [.48, .5], [.6, .6], [.76, .3], [1, .06]].map(([a, b]) => `${(x + a * w).toFixed(1)} ${(y + b * h).toFixed(1)}`); return `${P('grid', many(5, (i) => `M${x} ${y + i * h / 4}h${w}`) + many(7, (i) => `M${x + i * w / 6} ${y}v${h}`))}${P('area', `M${q.join('L')}V${y + h}H${x}Z`)}${P('curve', `M${q.join('L')}`)}`; };
  const m2 = (x, y, w) => `${R('silicon', x, y, w, 16, 2)}${many(3, (i) => R('m2', x + 8 + i * (w - 14) / 3, y + 3, (w - 14) / 3 - 4, 10, 1))}${R('a', x, y + 3, 4, 10, 1)}`;
  const finger = (x, y) => `${R('m', x, y, 30, 30, 7)}${P('l', `M${x + 8} ${y + 21}v-6a7 7 0 0 1 14 0v6M${x + 12.5} ${y + 23}v-8a2.500 2.500 0 0 1 5 0v9`)}`;
  const defs = `<defs><linearGradient id="gShell" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="s1"/><stop offset="1" class="s2"/></linearGradient><linearGradient id="gIn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" class="i1"/><stop offset="1" class="i2"/></linearGradient></defs>`;
  const deco = P('deco', 'M0 128H70l26 26H232M1240 440H1180l-20-20H1000M1240 460H1120M470 0V40l-20 20M1010 0v34l16 16H1240') + many(4, (i) => C('decod', [232, 1000, 450, 1120][i], [154, 420, 60, 460][i], 4));

  // układ etykiet: [x, y, linia od etykiety do części, punkt na części]
  const AT_DESKTOP = { camera: [8, 44, 'M214 78H345', 345, 78], sound: [8, 190, 'M214 224H238V328H264', 264, 328], input: [8, 318, 'M214 352H232V414H252', 252, 414], finger: [8, 430, 'M214 464H330', 330, 464], wifi: [424, 8, 'M530 76V106H604', 604, 106], bt: [642, 8, 'M748 76V102H707V130', 707, 134], other: [860, 8, '', 0, 0], lan: [428, 430, 'M570 430V408', 570, 408], chipset: [1026, 84, 'M1026 116H778V146', 778, 148], usb: [1026, 172, 'M1026 206H1012', 1012, 206], gpu: [1026, 260, 'M1026 294H884', 880, 294], storage: [1026, 348, 'M1026 382H1000V404H932', 930, 404] };
  const AT_LAPTOP = { camera: [8, 6, 'M214 34H620V52', 620, 56], wifi: [8, 90, 'M214 124H372', 376, 124], usb: [8, 174, 'M214 208H270V338H296', 298, 338], input: [8, 342, 'M214 376H364', 366, 376], sound: [8, 426, 'M214 460H284V436H340', 344, 436], gpu: [1026, 6, 'M1026 40H884V110H842', 838, 110], chipset: [1026, 90, 'M1026 124H886V282H594V298', 594, 304], bt: [1026, 174, 'M1026 208H900V290H794V300', 794, 306], storage: [1026, 258, 'M1026 292H914V332H856', 852, 332], lan: [1026, 342, 'M1026 376H950V364H936', 932, 362], finger: [1026, 426, 'M1026 460H930V436H832', 828, 436], other: [8, 258, '', 0, 0] };

  const LAPTOP = () => `${P('shadow', 'M300 474a320 10 0 1 0 640 0a320 10 0 1 0 -640 0z')}${R('hull', 384, 40, 472, 232, 14)}${P('hull', 'M372 276H868L932 454Q936 470 920 470H320Q304 470 308 454Z')}${R('hinge', 420, 268, 400, 10, 4)}${P('inside', 'M378 288H862L884 354H356Z')}
    ${g('gpu', `${R('screen', 398, 68, 444, 190, 4)}${curve(420, 88, 400, 140)}${P('shine', 'M398 258l110-190h90L488 258z')}${chip(478, 304, 34, 30)}${P('trace', 'M495 300V262')}`)}
    ${g('camera', `${C('hub', 620, 54, 6)}${C('a', 620, 54, 2.600)}`)}
    ${g('wifi', `${waves(372, 56, -45)}${waves(868, 56, 45)}${P('trace', 'M704 300V282H848V60')}${R('silicon', 686, 302, 40, 24)}${R('m2', 692, 307, 16, 14, 2)}${C('a', 717, 314, 3)}${P('l', 'M391 56V200')}`)}
    ${g('bt', `${R('silicon', 778, 304, 32, 28, 4)}${rune(794, 318)}`)}
    ${g('chipset', `${fan(426, 320, 25)}${P('l thin', 'M452 312H540M452 318H540')}${R('m', 566, 300, 56, 42, 4)}${chip(576, 306, 36, 30)}`)}
    ${g('storage', m2(750, 336, 104))}
    ${g('sound', `${chip(646, 308, 24, 20)}${P('trace', 'M646 334V346H340V420M670 334V346H900V420')}${many(6, (i) => many(4, (j) => C('hole', 330 + i * 8, 424 + j * 8, 2.200) + C('hole', 870 + i * 8, 424 + j * 8, 2.200)))}`)}
    ${g('input', `${keys(368, 362, 28, 3, 18, 15)}${R('m2', 546, 414, 150, 48, 6)}${P('l thin', 'M621 446v16M546 446h150')}`)}
    ${g('finger', finger(798, 420))}
    ${g('usb', `${R('port', 338, 330, 12, 18, 2)}${plug(312, 331, true)}${R('m', 296, 329, 20, 20, 4)}`)}
    ${g('lan', `${R('port', 888, 354, 12, 18, 2)}${plug(906, 355, false)}${cable('M926 363H940')}`)}`;

  const DESKTOP = () => `${P('shadow', 'M640 482a190 9 0 1 0 380 0a190 9 0 1 0 -380 0zM280 270a78 7 0 1 0 156 0a78 7 0 1 0 -156 0z')}
    ${P('hull', 'M328 236h60l8 26H320z')}${R('hinge', 300, 260, 116, 8, 4)}${R('hull', 242, 90, 232, 150, 9)}
    ${P('hull', 'M664 470h44v12h-44zM920 470h44v12h-44z')}${R('hull', 640, 92, 346, 382, 12)}${R('inside', 654, 108, 312, 352, 6)}${P('l0', 'M912 112V456M654 386H912')}
    ${fan(938, 168, 23, true)}${fan(938, 224, 23, true)}${many(5, (i) => R('slot', 646, 380 + i * 14, 5, 8, 1))}
    ${R('board', 676, 122, 226, 256, 4)}${P('tr', 'M690 220H720V240M816 236V246M884 240V320H850M690 360H760l10-10M860 130V240M690 176V210')}${R('m', 734, 126, 86, 13, 2)}${many(4, (i) => `${R('ramx', 838 + i * 13, 134, 9, 96, 1)}${R('ramy', 840 + i * 13, 142, 5, 80, 1)}`)}
    ${R('m', 670, 394, 112, 58, 5)}${fan(708, 423, 22, true)}${P('wire', 'M782 412C800 410 796 380 806 372M782 420C808 420 804 384 814 374M782 428C816 430 812 388 822 376')}
    ${g('chipset', `${fan(778, 184, 40)}${R('m', 800, 326, 40, 40, 4)}${chip(808, 334, 24, 24)}${P('trace', 'M820 326V312M778 226V240')}`)}
    ${g('gpu', `${R('screen', 252, 100, 212, 130, 4)}${curve(268, 114, 180, 98)}${P('shine', 'M252 230l74-130h50L302 230z')}${R('m', 474, 160, 18, 16, 3)}${cable('M618 264C540 264 566 168 492 168')}${R('m', 618, 255, 20, 18, 3)}${R('port', 638, 252, 10, 50, 1)}${P('m', 'M654 252H872L884 262V300H654Z')}${R('m2', 660, 258, 214, 38, 4)}${[700, 768, 836].map((x) => fan(x, 277, 17.500)).join('')}${R('a', 654, 300, 226, 4, 1)}`)}
    ${g('camera', `${R('m', 338, 72, 40, 18, 7)}${C('hub', 358, 81, 6)}${C('a', 358, 81, 2.800)}`)}
    ${g('sound', `${cable('M618 326C560 326 520 332 450 332')}${R('m', 618, 318, 20, 16, 3)}${R('port', 638, 316, 10, 20, 1)}${P('trace', 'M650 326H694')}${chip(698, 316, 26, 20)}${speaker(264, 288)}${speaker(402, 288)}`)}
    ${g('wifi', `${P('ant', 'M642 128L608 78')}${P('ant', 'M642 136L614 100')}${waves(604, 72, -38)}${P('trace', 'M650 132H672V164H680')}${R('silicon', 682, 160, 34, 22)}${C('a', 706, 171, 3.500)}${R('m2', 687, 164, 12, 14, 1)}`)}
    ${g('bt', `${R('silicon', 694, 130, 26, 25, 4)}${rune(707, 142)}`)}
    ${g('lan', `${cable('M618 354C572 354 570 360 570 384')}${R('m', 618, 346, 20, 16, 3)}${R('port', 638, 344, 10, 20, 1)}${R('m', 536, 384, 68, 24, 5)}${many(4, (i) => C('a led', 548 + i * 10, 396, 2.800))}${P('l thin', 'M590 390v12M596 390v12')}`)}
    ${g('usb', `${R('port', 976, 196, 12, 20, 2)}${R('port', 976, 226, 12, 20, 2)}${R('a', 986, 201, 6, 10, 1)}${R('m', 991, 196, 24, 20, 4)}${C('a', 1006, 206, 3)}`)}
    ${g('storage', `${m2(732, 233, 86)}${[392, 424].map((y) => `${R('m', 812, y, 122, 27, 4)}${R('hub', 820, y + 6, 46, 15, 3)}${C('a', 922, y + 13.500, 3.500)}`).join('')}${P('trace', 'M870 392V366H850')}`)}
    ${g('input', `${R('m', 250, 392, 184, 50, 6)}${keys(257, 398, 14, 3, 12.300, 12)}${R('key', 288, 434, 92, 5, 1.500)}${R('m', 444, 386, 26, 40, 13)}${P('l', 'M457 393v8')}`)}
    ${g('finger', finger(330, 450))}`;

  /** parts: [{part,state,names,ids}], go(ids, part) – przejście do urządzenia na liście */
  function draw(box, { parts, laptop, T, esc, go }) {
    const NAME = { gpu: T('Grafika i ekran'), sound: T('Dźwięk i głośniki'), wifi: T('Wi-Fi'), bt: T('Bluetooth'), lan: T('Sieć przewodowa (LAN)'), usb: T('Porty USB'), storage: T('Dyski'), chipset: T('Płyta główna i procesor'), camera: T('Kamera'), input: T('Klawiatura i mysz'), finger: T('Czytnik linii papilarnych'), other: T('Inne urządzenia') };
    const SAY = { ok: T('sterownik jest'), warn: T('jest nowszy sterownik'), bad: T('brak sterownika lub błąd'), note: T('sprawdź urządzenie') };
    const by = Object.fromEntries(parts.map((p) => [p.part, p]));
    const ICON = { ok: '✓', warn: '↑', bad: '!', note: '?' }, at = laptop ? AT_LAPTOP : AT_DESKTOP;
    const order = [...parts].sort((a, b) => ({ bad: 0, note: 1, warn: 2, ok: 3 }[a.state] - { bad: 0, note: 1, warn: 2, ok: 3 }[b.state]));
    const names = (p) => esc(p.names[0] || '') + (p.names.length > 1 ? ` +${p.names.length - 1}` : '');
    const text = (p) => `<b>${esc(NAME[p.part])}</b><em><i aria-hidden="true">${ICON[p.state]}</i>${esc(SAY[p.state])}</em><small data-notr>${names(p)}</small>`;
    const lead = order.map((p) => { const [, , d, x, y] = at[p.part]; return d ? `<g class="lead st-${p.state}">${P('leadl', d)}${C('leadd', x, y, 5)}</g>` : ''; }).reverse().join('');
    const cards = parts.map((p) => { const [x, y] = at[p.part]; return `<foreignObject x="${x}" y="${y}" width="206" height="68"><div class="tagc st-${p.state}" data-part="${p.part}">${text(p)}</div></foreignObject>`; }).join('');
    box.innerHTML = `<div class="schema-art"><svg viewBox="0 0 1240 500" class="pc" role="group">${defs}${deco}${laptop ? LAPTOP() : DESKTOP()}${lead}${cards}</svg></div><ul class="schema-list">${order.map((p) => `<li><button type="button" class="tagc st-${p.state}" data-part="${p.part}">${text(p)}</button></li>`).join('')}</ul>`;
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
