'use strict';
// Wyszukiwanie w pobranych katalogach producentów.
const HOSTS = /^https:\/\/(downloads\.dell\.com|ftp\.hp\.com|ftp\.ext\.hp\.com|hpia\.hpcloud\.hp\.com|download\.lenovo\.com)\//i;
const norm = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const okUrl = (u) => HOSTS.test(u || '');
const osRank = (os) => (/11/.test(os) ? 2 : /10/.test(os) ? 1 : 0);

function search(list, query, limit = 60) {
  const words = norm(query).split(' ').filter(Boolean);
  if (!words.length) return { total: 0, items: [] };
  const code = words.length === 1 && /^(?=.*\d)[a-z0-9]{4,10}$/.test(words[0]) ? words[0] : '';
  const hits = [];
  for (const p of list) {
    if (!okUrl(p.u)) continue;
    const name = norm(p.m).split(' ');
    // słowo musi zaczynać się tak jak w nazwie: „542” znajdzie 5420? nie; „5420” znajdzie 5420, „lat” znajdzie Latitude
    const all = words.every((w) => name.some((n) => (/\d/.test(w) ? n === w : n.startsWith(w))));
    // Lenovo: typ maszyny to 4 pierwsze znaki kodu z naklejki, np. 20XW004APB
    const byId = code && String(p.id).toLowerCase().split(',').some((i) => i && (i === code || (p.v === 'Lenovo' && code.startsWith(i))));
    if (all || byId) hits.push(p);
  }
  hits.sort((a, b) => a.m.localeCompare(b.m) || osRank(b.os) - osRank(a.os) || b.d.localeCompare(a.d));
  return { total: hits.length, items: hits.slice(0, limit) };
}
module.exports = { search, okUrl, norm };
