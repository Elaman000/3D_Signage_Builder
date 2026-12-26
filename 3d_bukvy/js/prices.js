/* Читает prices.txt из корня сайта и подставляет цены в SIGN_CONFIG.
   Если в строке ошибка, для неё остаётся запасное значение из config.js. */
window.readPrices = (text, C) => {
  const P = C.prices, bad = [], good = [];
  const norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[–—−]/g, '-').replace(/²/g, '2').replace(/[«»"]/g, '').replace(/\s+/g, ' ').trim();
  const num = v => { const m = v.replace(/[\s\u00a0\u202f]/g, '').replace(',', '.').match(/^(\d+(?:\.\d+)?)(?:[^\d.]|$)/); return m ? parseFloat(m[1]) : NaN; };
  const N = (o, k, f = x => x, min = 0) => v => { const x = num(v); if (!(x >= min)) return 'нужно число' + (min ? ' больше нуля' : ''); o[k] = f(x); };
  const T = k => v => { C[k] = v; };
  const phone = v => { let d = v.replace(/\D/g, ''); if (/^0\d{9}$/.test(d)) d = '996' + d.slice(1); if (/^\d{9}$/.test(d)) d = '996' + d; if (d && d.length < 11) return 'номер слишком короткий, нужен вид 996700123456'; C.whatsapp = d; };
  const yes = v => { if (/^(да|yes|1|\+)$/i.test(v)) C.samplePrices = true; else if (/^(нет|no|0|-)$/i.test(v)) C.samplePrices = false; else return 'напишите да или нет'; };
  const pct = x => 1 + x / 100, part = x => x / 100, H = [], reg = [], ship = {};
  const L = P.perCm, M = P.mountHeight;
  const region = name => C.regions.find(r => norm(r.name) === norm(name));
  const SEC = {
    'контакты': { 'название': T('company'), 'телефон': T('phone'), 'whatsapp': phone, 'адрес': T('address'), 'telegram': v => { const t = v.replace(/^(https?:\/\/)?t\.me\//i, '').replace(/^@/, ''); if (t && !/^\w{5,32}$/.test(t)) return 'нужно имя в Telegram, например wesoft_osh'; C.telegram = t; }, 'скрипт заявок': v => { if (v && !/^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)[:/])\S+$/.test(v)) return 'адрес должен начинаться с https://'; C.leadUrl = v; }, 'город': T('city'), 'валюта': T('currency'), 'цены примерные': yes, 'сообщать о посещениях': v => { C.visits = !/^(нет|no|0|-)$/i.test(v); } },
    'цена за 1 см высоты одной буквы': { 'без подсветки': N(L, 'none'), 'лицевое': N(L, 'face'), 'контражур': N(L, 'halo'), 'лицо и контражур': N(L, 'faceHalo'), 'боковое': N(L, 'side'), 'лицо и борт': N(L, 'full'), 'открытые диоды': N(L, 'pixels'), 'неон по контуру': N(L, 'neon') },
    'наценка за большие буквы, %': (k, v) => { const m = k.match(/^до (\d+)/), x = num(v); if (!m && !/^выше/.test(k)) return 'начните строку с «до 60 см» или «выше»'; if (!(x >= 0)) return 'нужно число'; H.push({ upTo: m ? +m[1] : 1e9, k: pct(x) }); },
    'глубина, знаки и значок': { 'обычная глубина борта, см': N(P, 'depthBase'), 'наценка за каждый см глубже, %': N(P, 'depthPerCm', part), 'точка и запятая, %': N(P, 'markK', part), 'значок, %': N(P, 'iconK', part) },
    'обводка, подложка, питание': { 'обводка за 1 м': N(P, 'strokePerM'), 'подложка за 1 м2': N(P, 'backingPerM2'), 'подложка по контуру букв, наценка %': N(P, 'backingContourK', pct), 'железный каркас за 1 м': N(P, 'framePerM'), 'блок питания за 1 шт': N(P, 'powerUnitPrice'), 'мощность блока питания, вт': N(P, 'powerUnitW', x => x, 1), 'расход подсветки на 1 м2 букв, вт': N(P, 'powerWPerM2') },
    'установка': { 'выезд по городу': N(P, 'mountBase'), 'за 1 м2 вывески': N(P, 'mountPerM2'), 'высота 4-8 м, наценка %': N(M, 'mid', pct), 'высота выше 8 м, наценка %': N(M, 'high', pct) },
    'заказ и гарантия': { 'минимальный заказ': N(P, 'minOrder'), 'скидка без гарантии, %': v => { const x = num(v); if (!(x >= 0 && x <= 100)) return 'нужно число от 0 до 100'; P.noWarranty = x / 100; } },
    'регионы: установка от': (k, v, name) => { const x = num(v), r = region(name); if (!(x >= 0)) { if (r) reg.push(r); return 'нужно число'; } reg.push({ id: r ? r.id : norm(name), name, ship: r ? r.ship : null, mount: x }); },
    'регионы: отправка': (k, v) => { if (!v || /уточн/i.test(v) || v === '?') { ship[k] = null; return; } const x = num(v); if (!(x >= 0)) return 'нужно число или пусто'; ship[k] = x; }
  };
  const optional = ['телефон', 'whatsapp', 'адрес', 'telegram', 'скрипт заявок'];
  let sec = null, secName = '';
  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim(); if (!line || line[0] === '#') return;
    const fail = t => bad.push(`Строка ${i + 1}: ${line}. ${t[0].toUpperCase() + t.slice(1)}.`);
    const h = line.match(/^\[(.+)\]$/);
    if (h) { secName = h[1].trim(); sec = SEC[norm(secName)]; if (!sec) fail('такого раздела нет, верните прежнее название'); return; }
    let c = line.indexOf('='); if (c < 0) return fail('нет знака =');
    const name = line.slice(0, c).trim(), v = line.slice(c + 1).trim(), k = norm(name);
    if (!sec) return secName ? null : fail('строка стоит до первого раздела');
    const f = typeof sec === 'function' ? sec : sec[k];
    if (!f) return fail('такого названия нет, верните прежнее слово слева от =');
    if (!v && f !== SEC['регионы: отправка'] && !optional.includes(k)) return fail('пусто, работает запасное значение');
    const e = typeof sec === 'function' ? f(k, v, name) : f(v);
    if (e) fail(e); else good.push([secName, name, v || 'пусто']);
  });
  if (H.length) { H.sort((a, b) => a.upTo - b.upTo); if (H[H.length - 1].upTo < 1e9) H.push({ upTo: 1e9, k: H[H.length - 1].k }); P.byHeight = H; }
  if (reg.length) C.regions = reg;
  for (const r of C.regions) if (norm(r.name) in ship) r.ship = ship[norm(r.name)];
  for (const k in ship) if (!C.regions.some(r => norm(r.name) === k)) bad.push(`«${k}» есть в отправке, но нет в разделе «Регионы: установка от».`);
  return { bad, good };
};
if (typeof document !== 'undefined') (async () => {
  const C = window.SIGN_CONFIG, spare = JSON.stringify(C); let text = '', res = { bad: [], good: [] }, from = 'prices.txt';
  try {
    const r = await fetch('../prices.txt', { cache: 'no-cache', signal: AbortSignal.timeout(5000) }); if (!r.ok) throw 0;
    const buf = await r.arrayBuffer();
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { text = new TextDecoder('windows-1251').decode(buf); } // старый Блокнот
    try { localStorage.setItem('sign-prices', text); } catch (e) {}
  } catch (e) { from = ''; try { text = localStorage.getItem('sign-prices') || ''; } catch (x) {} }
  if (text) try { res = window.readPrices(text, C); } catch (e) { window.SIGN_CONFIG = JSON.parse(spare); res.bad.push('Файл не удалось прочитать. Работают запасные цены.'); }
  if (!from) res.bad.unshift('Файл prices.txt не загрузился. Если вы открыли сайт двойным щелчком, это нормально: проверяйте цены на сайте в интернете.');
  res.bad.forEach(t => console.warn('prices.txt: ' + t));
  const s = document.createElement('script'); s.src = 'js/app.js?v=5'; document.body.append(s);
  if (/[?&]check/.test(location.search)) { // проверка файла для владельца
    const d = document.createElement('dialog'), add = (tag, t, p = d) => { const e = document.createElement(tag); e.textContent = t; p.append(e); return e; };
    const h = add('h2', res.bad.length ? 'В prices.txt есть ошибки: ' + res.bad.length : 'prices.txt в порядке'); h.style.cssText = 'font-size:30px;margin-bottom:12px;outline:0'; h.tabIndex = -1; h.autofocus = true;
    res.bad.forEach(t => { add('p', t).style.cssText = 'background:#6b728033;border-left:3px solid #2457FF;border-radius:6px;padding:10px 12px'; });
    add('p', 'Сайт прочитал значений: ' + res.good.length); const tb = add('table', ''); tb.className = 'br'; let last = '';
    res.good.forEach(([a, b, v]) => { if (a !== last) { const x = add('td', a, add('tr', '', tb)); x.colSpan = 2; x.style.cssText = 'color:#a9afba;padding:18px 0 9px;text-align:left;font-weight:400'; last = a; } const tr = add('tr', '', tb); add('td', b, tr); add('td', v, tr); });
    const b = add('button', 'Закрыть'); b.className = 'main'; b.style.marginTop = '16px'; b.onclick = () => d.close(); document.body.append(d); d.showModal(); d.scrollTop = 0;
  }
})();
if (typeof module !== 'undefined') module.exports = window.readPrices;
