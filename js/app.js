/* Конструктор объёмных букв. Все размеры внутри — в сантиметрах. */
{
const CFG = window.SIGN_CONFIG, P = CFG.prices;
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const n1 = v => String(Math.round(v * 10) / 10).replace('.', ',');
const money = v => Math.round(v).toLocaleString('ru-RU') + ' ' + CFG.currency;
const r3 = v => Math.round(v * 1000) / 1000;
const PREVIEW = /claude/.test(location.hostname) || !!window.claude; // предпросмотр: скачивание файлов там запрещено
const MASTER = /[?&]master/.test(location.search);                   // ?master — кнопка файла для резки

const LIGHTS = [
  ['none', 'Без подсветки', 'Объём виден днём, ночью буквы не светятся.'],
  ['face', 'Лицевое', 'Светится передняя часть. Хорошо читается издалека.'],
  ['halo', 'Контражур', 'Свет падает на стену, вокруг букв появляется ореол.'],
  ['faceHalo', 'Лицо и контражур', 'Светятся и буквы, и стена за ними.'],
  ['side', 'Боковое', 'Светится борт, лицо остаётся тёмным.'],
  ['full', 'Лицо и борт', 'Буква светится целиком, со всех сторон.'],
  ['pixels', 'Открытые диоды', 'Яркие точки на лице буквы, видно даже днём.'],
  ['neon', 'Неон по контуру', 'Гибкий неон повторяет край буквы.']
];
const LNAME = Object.fromEntries(LIGHTS.map(l => [l[0], l[1]]));
const LAYOUTS = [
  ['center', 'Одна строка по центру', { rows: [0], al: 0 }],
  ['left', 'Одна строка слева', { rows: [0], al: -1 }],
  ['right', 'Одна строка справа', { rows: [0], al: 1 }],
  ['two', 'Две одинаковые строки', { rows: [0, 1], al: 0, k: 1 }],
  ['desc', 'Название и подпись снизу', { rows: [0, 1], al: 0, k: .38 }],
  ['top', 'Подпись сверху и название', { rows: [1, 0], al: 0, k: .38 }],
  ['icon', 'Значок и название', { rows: [0], al: 0, icon: 1 }],
  ['iconDesc', 'Значок, название, подпись', { rows: [0, 1], al: 0, k: .38, icon: 1 }]
];
const FACE = ['#ffffff','#f5f0dc','#ffd400','#ff8a00','#e3141c','#e6007e','#7a2a90','#1557c0','#00a3e0','#00964b','#8bc53f','#6b4423','#c9a24b','#b9bec4','#2b2f33','#0c0d0f'];
const LEDS = [['#ffffff','Белый'],['#ffe9c4','Дневной тёплый'],['#ffc56e','Тёплый'],['#ff2a2a','Красный'],['#ff9d00','Янтарный'],['#22e05a','Зелёный'],['#2b7bff','Синий'],['#ff3fae','Розовый']];
const WALLS = [['#f2f1ec','Белая'],['#d8c7a5','Бежевая'],['#a7aaab','Серая'],['#4a4e52','Графит'],['#9b4a36','Кирпичная'],['#6b4a34','Коричневая'],['#23405f','Синяя'],['#24453a','Тёмно-зелёная']];

const DEF = {
  step: 1, auto: true, fill: 86, night: false, view: 14, zoom: false, sel: 0, layout: 'center',
  wall: { kind: 'parapet', w: 600, h: 120, color: '#4a4e52', tex: 'smooth' },
  it: [
    { text: 'Кофейня', font: 'montserrat', size: 50, gap: 0, face: '#ffffff', dx: 0, dy: 0 },
    { text: 'выпечка и завтраки', font: 'rubik', size: 18, gap: 0, face: '#ffffff', dx: 0, dy: 0 },
    { icon: 'coffee', size: 60, face: '#ffffff', dx: 0, dy: 0 }
  ],
  side: '#2b2f33', depth: 8, light: 'none', led: '#ffffff',
  stroke: { on: false, w: 2, color: '#e3141c' },
  back: { type: 'none', pad: 12, color: '#0c0d0f' },
  mount: { on: true, h: 'low' },
  ship: { to: 'city', region: CFG.regions[0].id, town: '', addr: '' },
  service: true
};
const clone = o => JSON.parse(JSON.stringify(o));
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
// Чужие данные (ссылка, память браузера) принимаем только по образцу DEF
function merge(def, v) {
  if (Array.isArray(def)) return def.map((d, i) => merge(d, Array.isArray(v) ? v[i] : undefined));
  if (isObj(def)) return Object.fromEntries(Object.keys(def).map(k => [k, merge(def[k], isObj(v) ? v[k] : undefined)]));
  if (typeof v !== typeof def || (typeof v === 'number' && !isFinite(v))) return def;
  if (typeof def === 'string' && def[0] === '#') return /^#[0-9a-f]{6}$/i.test(v) ? v : def;
  return v;
}
const LIM = { 'wall.w': [50, 5000], 'wall.h': [20, 2000], depth: [2, 25], 'stroke.w': [0.5, 10], 'back.pad': [2, 80], fill: [30, 98], view: [-45, 45] };
const limOf = p => LIM[p] || (/size$/.test(p) ? [5, 300] : /gap$/.test(p) ? [-5, 60] : /d[xy]$/.test(p) ? [-3000, 3000] : [0, 255]);
function sane(s) {
  const o = merge(DEF, s), has = (a, k, d) => a.some(x => (x.id || x[0]) === k) ? k : d;
  for (const p in LIM) set(o, p, clamp(get(o, p), ...LIM[p]));
  o.it.forEach(i => { i.size = clamp(i.size, 5, 300); if ('gap' in i) i.gap = clamp(i.gap, -5, 60);
    if ('text' in i) { i.text = i.text.slice(0, 40); i.font = has(SIGN_FONTS, i.font, 'montserrat'); } else i.icon = has(SIGN_ICONS, i.icon, 'coffee'); });
  o.layout = has(LAYOUTS, o.layout, 'center'); o.light = has(LIGHTS, o.light, 'none');
  o.ship.region = has(CFG.regions, o.ship.region, CFG.regions[0].id); o.ship.town = o.ship.town.slice(0, 60); o.ship.addr = o.ship.addr.slice(0, 200); if (o.ship.to !== 'region') o.ship.to = 'city';
  if (!P.mountHeight[o.mount.h]) o.mount.h = 'low';
  if (!active(o).includes(o.sel)) o.sel = 0;
  return o;
}
function get(o, p) { return p.split('.').reduce((a, k) => a[k], o); }
function set(o, p, v) { const k = p.split('.'), l = k.pop(); k.reduce((a, x) => a[x], o)[l] = v; }

/* ---------- цвет ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hex = a => '#' + a.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); };
const mul = (a, b) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v * y[i] / 255)); };
const lum = h => { const [r, g, b] = rgb(h); return (r * .3 + g * .59 + b * .11) / 255; };
const dusk = c => mix(mul(c, '#42464f'), '#08080a', .3);

/* ---------- геометрия ---------- */
const FONTS = {}, waiting = {};
window.SIGN_FONT_DATA = (id, data) => { // вызывает файл js/f/<шрифт>.js
  const bin = atob(data), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  const font = opentype.parse(u.buffer), b = font.charToGlyph('Н').getPath(0, 0, 1000).getBoundingBox();
  FONTS[id] = { font, cap: (b.y2 - b.y1) / 1000 };
};
const fontName = id => SIGN_FONTS.find(f => f.id === id).name;
const loadFont = id => waiting[id] ||= new Promise(ok => { const s = document.createElement('script'); s.src = `js/f/${id}.js`; s.onload = () => ok(true); s.onerror = () => { delete waiting[id]; ok(false); }; document.head.append(s); });
const loadUsed = s => Promise.all([s.it[0].font, s.it[1].font].map(loadFont));
function measure(cmds) { // площадь, периметр и габариты контура
  let area = 0, per = 0, x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9, x = 0, y = 0, sx = 0, sy = 0;
  const to = (a, b) => { area += x * b - a * y; per += Math.hypot(a - x, b - y); x = a; y = b; x1 = Math.min(x1, a); x2 = Math.max(x2, a); y1 = Math.min(y1, b); y2 = Math.max(y2, b); };
  for (const c of cmds) {
    const X = x, Y = y;
    if (c.type === 'M') { x = sx = c.x; y = sy = c.y; }
    else if (c.type === 'L') to(c.x, c.y);
    else if (c.type === 'Z') to(sx, sy);
    else for (let i = 1; i <= 8; i++) { const t = i / 8, u = 1 - t;
      if (c.type === 'Q') to(u*u*X + 2*u*t*c.x1 + t*t*c.x, u*u*Y + 2*u*t*c.y1 + t*t*c.y);
      else to(u*u*u*X + 3*u*u*t*c.x1 + 3*u*t*t*c.x2 + t*t*t*c.x, u*u*u*Y + 3*u*u*t*c.y1 + 3*u*t*t*c.y2 + t*t*t*c.y); }
  }
  return { area: Math.abs(area) / 2, per, x1, y1, x2, y2, w: x2 - x1, h: y2 - y1 };
}
const dOf = (cmds, ox, oy) => cmds.map(c => c.type === 'Z' ? 'Z' : c.type
  + (c.type === 'C' ? `${r3(c.x1+ox)} ${r3(c.y1+oy)} ${r3(c.x2+ox)} ${r3(c.y2+oy)} ` : c.type === 'Q' ? `${r3(c.x1+ox)} ${r3(c.y1+oy)} ` : '')
  + `${r3(c.x+ox)} ${r3(c.y+oy)}`).join('');
const cache = new Map();
function geom(i) { // контур одной строки или значка, центр в точке 0,0
  const key = i.icon ? i.icon + i.size : [i.text, i.font, FONTS[i.font] ? 1 : 0, i.size, i.gap].join('|');
  if (cache.has(key)) return cache.get(key);
  if (cache.size > 300) cache.clear();
  let parts = [], miss = '';
  if (i.icon) {
    const s = i.size / 24;
    const cm = SIGN_ICONS.find(x => x.id === i.icon).cmds.map(([t, ...a]) => { a = a.map(v => v * s);
      return t === 'C' ? { type: t, x1: a[0], y1: a[1], x2: a[2], y2: a[3], x: a[4], y: a[5] } : t === 'Q' ? { type: t, x1: a[0], y1: a[1], x: a[2], y: a[3] } : { type: t, x: a[0], y: a[1] }; });
    const m = measure(cm); parts = [{ ch: 'значок', cm, m }];
  } else {
    const F = FONTS[i.font] || FONTS.montserrat, fs = i.size / F.cap;
    let x = 0, prev = null;
    for (const ch of i.text) {
      const g = F.font.charToGlyph(ch);
      if (g.index === 0) { miss += ch; prev = null; continue; }
      if (prev) x += (F.font.getKerningValue(prev, g) || 0) * fs / F.font.unitsPerEm + i.gap;
      const cm = g.getPath(x, 0, fs).commands;
      for (let q = cm.length; q > 0; q--) if ((q === cm.length || cm[q].type === 'M') && cm[q - 1].type !== 'Z') cm.splice(q, 0, { type: 'Z' }); // замкнуть каждый контур
      if (cm.length) parts.push({ ch, cm, m: measure(cm) });
      x += g.advanceWidth * fs / F.font.unitsPerEm; prev = g;
    }
  }
  const M = f => parts.map(p => p.m[f]);
  const x1 = Math.min(...M('x1')), x2 = Math.max(...M('x2')), y1 = Math.min(...M('y1')), y2 = Math.max(...M('y2'));
  const ox = -(x1 + x2) / 2, oy = i.icon ? -(y1 + y2) / 2 : i.size / 2;
  const g = parts.length ? { d: parts.map(p => dOf(p.cm, ox, oy)).join(''), w: x2 - x1, top: y1 + oy, bot: y2 + oy, H: i.size,
      letters: parts.map(p => ({ ch: p.ch, ...p.m })), miss } : { d: '', w: 0, top: 0, bot: 0, H: i.size, letters: [], miss };
  cache.set(key, g); return g;
}
const layoutOf = s => LAYOUTS.find(l => l[0] === s.layout)[2];
const active = s => { const L = layoutOf(s); return L.icon ? [...L.rows, 2] : L.rows; };
function place(s) { // координаты центров на стене
  const L = layoutOf(s), W = s.wall.w, H = s.wall.h, G = L.rows.map(i => geom(s.it[i])), out = [];
  // просвет между строками считается от настоящих краёв букв (хвосты «у», «ф»)
  const gapY = G.length > 1 ? Math.max(0, G[0].bot - G[0].H / 2) + Math.max(0, -G[1].top - G[1].H / 2) + .4 * Math.min(G[0].H, G[1].H) + (s.stroke.on ? 2 * s.stroke.w : 0) : 0;
  const tw = Math.max(...G.map(g => g.w)), th = G.reduce((a, g) => a + g.H, 0) + gapY * (G.length - 1);
  const ic = L.icon ? geom(s.it[2]) : null, ig = ic ? .3 * ic.H : 0, full = tw + (ic ? ic.w + ig : 0), m = W * .06;
  const left = L.al < 0 ? m : L.al > 0 ? W - m - full : (W - full) / 2, tx = left + (ic ? ic.w + ig : 0);
  let y = (H - th) / 2;
  L.rows.forEach((i, n) => { const g = G[n]; out.push({ i, g, x: ic ? tx + g.w / 2 : tx + tw / 2, y: y + g.H / 2 }); y += g.H + gapY; });
  if (ic) out.push({ i: 2, g: ic, x: left + ic.w / 2, y: H / 2 });
  out.forEach(o => { o.x += s.it[o.i].dx; o.y += s.it[o.i].dy; o.face = s.it[o.i].face; });
  const v = out.filter(o => o.g.d), sw = s.stroke.on ? s.stroke.w : 0;
  const box = v.length ? { x1: Math.min(...v.map(o => o.x - o.g.w / 2)) - sw, x2: Math.max(...v.map(o => o.x + o.g.w / 2)) + sw, y1: Math.min(...v.map(o => o.y + o.g.top)) - sw, y2: Math.max(...v.map(o => o.y + o.g.bot)) + sw } : { x1: W/2, x2: W/2, y1: H/2, y2: H/2 };
  return { items: v, box };
}
const signBox = (s, b) => { const p = s.back.type === 'none' ? 0 : s.back.pad; return { x1: b.x1 - p, y1: b.y1 - p, x2: b.x2 + p, y2: b.y2 + p }; };
function fit(s, keep) { // высота букв от размера стены, расположения и длины текста
  const f = s.fill / 100, off = s.it.map(i => [i.dx, i.dy]);
  const L = layoutOf(s); let H = s.wall.h * f * .6 / (L.rows.length > 1 ? 1.15 + L.k : 1);
  if (s.back.type !== 'none') H = Math.min(H, (s.wall.h * .92 - 2 * s.back.pad) / (L.rows.length > 1 ? 1.4 + L.k : 1.2));
  for (let n = 0; n < 5; n++) {
    H = clamp(H, 5, 300); s.it[0].size = Math.floor(H); s.it[1].size = Math.max(5, Math.floor(H * (L.k || .38)));
    s.it[2].size = Math.min(300, Math.round(H * (L.rows.length > 1 ? 1.5 : 1.2)));
    s.it.forEach(i => { i.dx = i.dy = 0; });
    const b = signBox(s, place(s).box), w = b.x2 - b.x1, h = b.y2 - b.y1;
    const k = Math.min(s.wall.w * f / w, s.wall.h * f / h); if (k >= 1) break; H *= k * .98;
  }
  if (keep) s.it.forEach((i, n) => { [i.dx, i.dy] = off[n]; });
}

/* ---------- рисунок букв ---------- */
const mctx = document.createElement('canvas').getContext('2d');
const pixCache = new Map();
function pixels(g) { // точки открытых диодов внутри контура
  if (pixCache.has(g.d)) return pixCache.get(g.d);
  if (pixCache.size > 40) pixCache.clear();
  const p = new Path2D(g.d), st = Math.max(g.H * .085, g.w / 160), out = []; mctx.lineWidth = st * .75;
  for (let y = g.top, r = 0; y <= g.bot; y += st * .87, r++) for (let x = -g.w / 2 + (r % 2 ? st / 2 : 0); x <= g.w / 2; x += st)
    if (mctx.isPointInPath(p, x, y) && !mctx.isPointInStroke(p, x, y)) out.push([r3(x), r3(y)]);
  const res = { r: st * .24, pts: out }; pixCache.set(g.d, res); return res;
}
function letters(s, items, id, drag) {
  const L = s.light, N = s.night, on = N && L !== 'none', sw = s.stroke.on ? s.stroke.w : 0;
  const lf = /face|full/.test(L), lh = /halo/i.test(L), ls = /side|full/.test(L);
  const a = s.view * Math.PI / 180, ex = -Math.sin(a) * s.depth, ey = -.3 * s.depth;
  const so = lh ? 3 : 0; // отступ от стены при контражуре
  let defs = '', under = '', body = '';
  items.forEach((o, n) => {
    const H = o.g.H, u = `${id}p${n}`, tr = `translate(${r3(o.x)} ${r3(o.y)})`;
    const pad = H * 3, F = (nm, sd) => { defs += `<filter id="${u}${nm}" filterUnits="userSpaceOnUse" x="${r3(-o.g.w/2-pad)}" y="${r3(-pad)}" width="${r3(o.g.w+2*pad)}" height="${r3(2*pad)}" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${r3(sd)}"/></filter>`; return `filter="url(#${u}${nm})"`; };
    const use = (fill, extra = '', st = 0) => `<use href="#${u}" fill="${fill}"${st ? ` stroke="${fill}" stroke-width="${r3(st)}" stroke-linejoin="round"` : ''} ${extra}/>`;
    defs += `<path id="${u}" d="${o.g.d}"/>`;
    const emit = mix(mul(o.face, s.led), '#ffffff', .06), amb = N ? .5 : 1;
    // стена под буквами
    let g = '';
    if (!N) g += use('#000', `opacity=".34" transform="translate(${r3(-ex*.7 + s.depth*.25)} ${r3(s.depth*.8+so)})" ${F('s', s.depth * .35 + .4)}`, 2 * sw);
    if (on) {
      if (lh) g += use(s.led, `opacity=".55" ${F('h2', H * .26)}`, H * .12 + 2*sw) + use(s.led, `opacity=".95" ${F('h1', H * .07)}`, H * .13 + 2*sw);
      if (lf) g += use(emit, `opacity=".42" ${F('f2', H * .3)}`, 2*sw) + use(emit, `opacity=".5" ${F('f1', H * .09)}`, 2*sw);
      if (ls) g += use(s.led, `opacity=".6" ${F('b2', H * .16)}`, H * .06 + 2*sw);
      if (L === 'pixels' || L === 'neon') g += use(s.led, `opacity=".34" ${F('p2', H * .2)}`, 2*sw);
    }
    under += `<g transform="${tr}">${g}</g>`;
    // борт
    let b = ''; const st = clamp(Math.ceil(s.depth * 1.6), 6, 22);
    for (let i = 0; i < st; i++) { const t = i / st;
      const c = on && ls ? mix(mix(s.led, '#ffffff', .15), '#000000', .22 * (1 - t)) : N ? mix(dusk(mix(s.side, '#000000', .45 * (1 - t))), on && lf ? emit : '#000000', on && lf ? .12 * t : 0) : mix(s.side, '#000000', .5 - .35 * t);
      b += use(c, `transform="translate(${r3(ex*t)} ${r3(ey*t)})"`, 2 * sw); }
    // лицо
    let f = '';
    if (sw) f += use(N ? (on && lf ? mix(dusk(s.stroke.color), s.stroke.color, .55) : dusk(s.stroke.color)) : s.stroke.color, '', 2 * sw);
    f += use(on && lf ? emit : N ? dusk(o.face) : o.face);
    if (!N || !(on && lf)) f += `<use href="#${u}" fill="none" stroke="${mix(sw ? s.stroke.color : o.face, lum(o.face) > .5 ? '#000000' : '#ffffff', .22)}" stroke-width="${r3(H*.006)}" opacity="${N ? .5 : .8}"/>`;
    if (on && lf) f += `<use href="#${u}" fill="${mix(emit, '#ffffff', .35)}" opacity=".5" ${F('i', H * .035)}/>`;
    if (L === 'pixels') { const px = pixels(o.g), dots = (r) => px.pts.map(([x, y]) => `M${r3(x-r)} ${y}a${r3(r)} ${r3(r)} 0 1 0 ${r3(2*r)} 0a${r3(r)} ${r3(r)} 0 1 0 ${r3(-2*r)} 0`).join('');
      if (on) f += `<path d="${dots(px.r*1.7)}" fill="${s.led}" opacity=".8" ${F('d', px.r * .9)}/>`;
      f += `<path d="${dots(px.r)}" fill="${on ? mix(s.led, '#ffffff', .6) : mix(s.led, '#9aa0a6', .45)}"/>`; }
    if (L === 'neon') { const w = clamp(H * .028, .6, 2.4), q = (c, k, e = '') => `<use href="#${u}" fill="none" stroke="${c}" stroke-width="${r3(w*k)}" stroke-linejoin="round" ${e}/>`;
      f += on ? q(s.led, 2.6, `opacity=".9" ${F('n', w * 1.3)}`) + q(mix(s.led, '#ffffff', .25), 1.2) + q(mix(s.led, '#ffffff', .8), .45) : q(mix(s.led, '#d9dcdf', .3), 1); }
    body += `<g transform="${tr}"${drag ? ` class="drag" data-i="${o.i}"` : ''}>${b}<g transform="translate(${r3(ex)} ${r3(ey)})">${f}</g></g>`;
  });
  return { defs, svg: under + body };
}
function wallSvg(s, id) {
  const { w, h, tex } = s.wall, N = s.night, c = N ? dusk(s.wall.color) : s.wall.color, dk = mix(c, '#000000', lum(c) < .12 ? .5 : .2), lt = mix(c, '#ffffff', .1);
  let p = '';
  if (tex === 'brick') p = `<pattern id="${id}t" width="26" height="15" patternUnits="userSpaceOnUse"><path d="M0 .4H26M0 7.9H26M.4 0V7.5M13.4 7.5V15" stroke="${mix(c, lum(c) > .6 ? '#000000' : '#ffffff', .2)}" stroke-width=".9"/></pattern>`;
  if (tex === 'panel') p = `<pattern id="${id}t" width="120" height="60" patternUnits="userSpaceOnUse"><path d="M0 .6H120M.6 0V60" stroke="${dk}" stroke-width="1.2"/></pattern>`;
  if (tex === 'siding') p = `<pattern id="${id}t" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M0 19H20" stroke="${dk}" stroke-width="2"/><path d="M0 1H20" stroke="${lt}" stroke-width="1"/></pattern>`;
  return { defs: p, svg: `<rect width="${w}" height="${h}" fill="${c}"/>${p ? `<rect width="${w}" height="${h}" fill="url(#${id}t)"/>` : ''}` };
}
function backSvg(s, items, box) {
  const t = s.back.type; if (t === 'none' || !items.length) return '';
  const c = s.night ? dusk(s.back.color) : s.back.color, b = signBox(s, box), h = b.y2 - b.y1, sh = `<g opacity=".28" transform="translate(${s.depth*.15} ${s.depth*.3})">`;
  const shape = f => t === 'contour' ? items.map(o => `<path transform="translate(${r3(o.x)} ${r3(o.y)})" d="${o.g.d}" fill="${f}" stroke="${f}" stroke-width="${r3(2*s.back.pad)}" stroke-linejoin="round"/>`).join('')
    : `<rect x="${r3(b.x1)}" y="${r3(b.y1)}" width="${r3(b.x2-b.x1)}" height="${r3(h)}" rx="${t === 'pill' ? r3(h/2) : 0}" fill="${f}"/>`;
  return (s.night ? '' : sh + shape('#000') + '</g>') + shape(c);
}
function scene(s, id, o = {}) {
  const { w, h } = s.wall, pl = place(s), wl = wallSvg(s, id), lt = letters(s, pl.items, id, o.drag);
  return { pl, defs: wl.defs + lt.defs + `<clipPath id="${id}c"><rect width="${w}" height="${h}"/></clipPath>`,
    svg: `<g clip-path="url(#${id}c)">${wl.svg}${backSvg(s, pl.items, pl.box)}</g><g clip-path="url(#${id}c)">${lt.svg}</g>` };
}
function dim(x1, y1, x2, y2, label, px, col, off) { // размерная линия
  const v = x1 === x2, t = 5 * px, fs = 13 * px, cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, len = Math.hypot(x2 - x1, y2 - y1);
  const tk = (x, y) => `M${x-t} ${y+t}L${x+t} ${y-t}`;
  const tx = v ? `translate(${cx + off*px} ${cy}) rotate(-90)` : `translate(${cx} ${cy + off*px})`;
  return `<path d="M${x1} ${y1}L${x2} ${y2}${tk(x1,y1)}${tk(x2,y2)}" stroke="${col}" stroke-width="${1.3*px}" fill="none"/>`
    + `<text transform="${tx}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="${col}"${len < 40*px && v ? ' opacity=".9"' : ''}>${label}</text>`;
}
let vb = null;
function stageSvg(s, w, h, forExport) {
  const sc = scene(s, 'm', { drag: !forExport }), W = s.wall, b = signBox(s, sc.pl.box);
  const zoom = s.zoom && !forExport && sc.pl.items.length;
  let box;
  if (zoom) { const p = Math.max(b.x2 - b.x1, b.y2 - b.y1) * .06; box = [b.x1 - p, b.y1 - p, b.x2 - b.x1 + 2*p, b.y2 - b.y1 + 2*p]; }
  else box = [0, 0, W.w, W.h];
  const mx = forExport ? [34, 34, 44, 40] : [36, 38, 16, 42]; // поля под размеры: лево, верх, право, низ, px
  const px = 1 / Math.min((w - mx[0] - mx[2]) / box[2], (h - mx[1] - mx[3]) / box[3]);
  vb = [box[0] - mx[0]*px, box[1] - mx[1]*px, box[2] + (mx[0]+mx[2])*px, box[3] + (mx[1]+mx[3])*px];
  const ink = s.night ? '#a9afba' : '#ffffff', cut = s.night ? '#5b82ff' : '#2457FF';
  const badge = (x, y, t, rot) => { const bw = (t.length * 7.3 + 14) * px, bh = 21 * px; return `<g transform="translate(${x} ${y})${rot ? ' rotate(-90)' : ''}"><rect x="${-bw/2}" y="${-bh/2}" width="${bw}" height="${bh}" rx="${5*px}" fill="#2457FF"/><text text-anchor="middle" y="${4.6*px}" font-size="${13*px}" font-weight="600" fill="#fff">${t}</text></g>`; };
  let d = '';
  if (!zoom) d += dim(0, -12*px, W.w, -12*px, `${n1(W.w)} см`, px, ink, -6) + dim(-12*px, 0, -12*px, W.h, `${n1(W.h)} см`, px, ink, -7);
  if (sc.pl.items.length && s.step > 1) {
    const y = (zoom ? box[1] + box[3] : W.h) + 14*px, x = zoom ? box[0] - 8*px : null;
d += dim(b.x1, y, b.x2, y, '', px, ink, 18) + badge((b.x1 + b.x2) / 2, y + (forExport ? 14 : 16)*px, `вывеска ${n1(b.x2-b.x1)} × ${n1(b.y2-b.y1)} см`);
    const m = sc.pl.items.find(o => o.i === S.sel) || sc.pl.items[0], hx = m.x + m.g.w / 2 + 12 * px, hy = m.y + m.g.H / 2; // высота одной буквы
d += dim(hx, hy - m.g.H, hx, hy, '', px * 1.02, s.night ? '#0B0B0C' : '#ffffff', 0).replace(/stroke-width="[^"]+"/, `stroke-width="${4*px}"`) + dim(hx, hy - m.g.H, hx, hy, '', px, cut, 0) + badge(hx + 19*px, m.y, `${n1(m.g.H)} см`, 1);
    if (zoom) d += dim(x, b.y1, x, b.y2, `${n1(b.y2-b.y1)} см`, px, ink, -8);
    else d += `<path d="M${b.x1} ${b.y2}V${y}M${b.x2} ${b.y2}V${y}" stroke="${cut}" stroke-width="${px}" stroke-dasharray="${4*px} ${4*px}" fill="none"/>`;
  }
  if (forExport && sc.pl.items.length) { // отступы от краёв стены
    const y = W.h + 14*px, x = W.w + 14*px, gap = (a, c, v, t) => c - a < 46*px ? '' : v ? dim(x, a, x, c, t, px, ink, 18) : dim(a, y, c, y, t, px, ink, 18);
    d += gap(0, b.x1, 0, n1(b.x1)) + gap(b.x2, W.w, 0, n1(W.w - b.x2)) + gap(0, b.y1, 1, n1(b.y1)) + gap(b.y2, W.h, 1, n1(W.h - b.y2));
  }
  const bg = forExport ? `<rect x="${vb[0]-vb[2]}" y="${vb[1]-vb[3]*2}" width="${vb[2]*3}" height="${vb[3]*5}" fill="${s.night ? '#1a1b1e' : '#6B7280'}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb.map(r3).join(' ')}" ${forExport ? `width="${w}" height="${h}" font-family="Arial,sans-serif"` : 'role="img" aria-label="Макет вывески на стене"'}><defs>${sc.defs}</defs>${bg}${sc.svg}${d}</svg>`;
}

/* ---------- цена ---------- */
const isLetter = ch => /[\p{L}\p{N}&@#%+№$€₸₽]/u.test(ch);
function price(s) {
  const { items, box } = place(s), rate = P.perCm[s.light], rows = [], b = signBox(s, box), each = [];
  const hk = h => (P.byHeight.find(x => h <= x.upTo) || { k: 1 }).k, dk = 1 + Math.max(0, s.depth - P.depthBase) * P.depthPerCm;
  let area = 0, per = 0, cnt = 0;
  for (const o of items) {
    const icon = o.i === 2, n = icon ? 1 : o.g.letters.filter(l => isLetter(l.ch)).length, marks = icon ? 0 : o.g.letters.length - n;
    const one = o.g.H * rate * hk(o.g.H) * dk * (icon ? P.iconK : 1);
    for (const l of o.g.letters) { area += l.area; per += l.per; }
    cnt += o.g.letters.length; each.push({ i: o.i, n, one, H: o.g.H, w: o.g.letters.reduce((a, l) => a + l.w, 0) / o.g.letters.length });
    rows.push([icon ? `Значок ${n1(o.g.H)} см` : `«${s.it[o.i].text.trim()}»: высота ${n1(o.g.H)} см, букв ${n} × ${money(one)}`, one * (n + marks * P.markK)]);
  }
  const m2 = (b.x2 - b.x1) * (b.y2 - b.y1) / 1e4, watt = s.light === 'none' ? 0 : Math.max(5, area / 1e4 * P.powerWPerM2), far = s.ship.to === 'region', reg = REG(s.ship.region);
  if (cnt) {
    if (s.stroke.on) rows.push([`Обводка ${n1(s.stroke.w)} см, ${n1(per / 100)} м`, per / 100 * P.strokePerM]);
    if (s.back.type !== 'none') rows.push([`Подложка, ${n1(m2)} м²`, m2 * P.backingPerM2 * (s.back.type === 'contour' ? P.backingContourK : 1)]);
    if (watt) { const u = Math.ceil(watt * 1.2 / P.powerUnitW); rows.push([`Блок питания, ${u} шт.`, u * P.powerUnitPrice]); }
    if (!s.service) rows.push([`Без сервисной гарантии, −${n1(P.noWarranty * 100)} %`, -P.noWarranty * rows.reduce((a, r) => a + r[1], 0)]);
    const made = rows.reduce((a, r) => a + r[1], 0);
    if (made < P.minOrder) rows.push(['До минимального заказа', P.minOrder - made]);
    if (far) rows.push([`Отправка: ${reg.name}`, reg.ship]);
    if (s.mount.on) rows.push([far ? `Установка: ${reg.name}, от` : `Установка: ${CFG.city}`, ((far ? reg.mount : P.mountBase) + m2 * P.mountPerM2) * P.mountHeight[s.mount.h]]);
    if (s.service) rows.push(['Сервисная гарантия на 1 год', 'входит в цену']);
  }
  const total = rows.reduce((a, r) => a + (typeof r[1] === 'number' ? r[1] : 0), 0);
  return { rows, total: Math.round(total / 100) * 100, watt: Math.round(watt), b, items, each, open: rows.some(r => r[1] === null) };
}

/* ---------- интерфейс ---------- */
const LOGO = `<svg class="wm" viewBox="0 0 ${SIGN_LOGO.w} ${SIGN_LOGO.h}" role="img" aria-label="${esc(CFG.company)}"><path fill-rule="evenodd" d="${SIGN_LOGO.d}"/></svg>`;
const MK = SIGN_LOGO.mark, ico = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const TABS = [
  ['place', 'Место', 'straighten', 'Размер и цвет места', 'Измерьте место, где будет висеть вывеска. Хватит точности до 5 см.'],
  ['scheme', 'Схема', 'dashboard', 'Схема и размер букв', 'Выберите, как стоит текст. Высоту букв сайт подберёт сам.'],
  ['text', 'Текст', 'text_fields', 'Текст и шрифт', 'Напишите название и выберите шрифт.'],
  ['body', 'Буквы', 'view_in_ar', 'Цвет, борт и обводка', 'Из чего видна буква: лицо спереди, борт сбоку, обводка по краю.'],
  ['light', 'Свет', 'lightbulb', 'Свечение', 'Выберите вид подсветки. Вывеска сразу покажется ночью.'],
  ['back', 'Подложка', 'layers', 'Наложение на подложку', 'Панель за буквами. Можно оставить буквы прямо на стене.'],
  ['order', 'Заказ', 'local_shipping', 'Доставка и гарантия', 'Скажите, куда везти и нужна ли установка.']
];
let S, hist = [], last = '', fopen = false, fq = '', fcat = 'Все', view = 'home', tab = 'place', look = 'halo';
const REG = id => CFG.regions.find(r => r.id === id);
const q = t => t ? `<button type="button" class="q" data-tip="${esc(t)}" aria-label="Подсказка">?</button>` : '';
const lab = (label, tip, id) => `<div class="lab">${id ? `<label for="${id}">${label}</label>` : `<span>${label}</span>`}${q(tip)}</div>`;
const seg = (path, opts, cls = 'o3') => `<div class="opts ${cls}">${opts.map(([v, t]) => `<button type="button" data-set="${path}" data-v="${v}">${t}</button>`).join('')}</div>`;
const inp = (path, step) => `<input type="number" id="${path}" inputmode="decimal" data-b="${path}" min="${limOf(path)[0]}" max="${limOf(path)[1]}" step="${step}">`;
const num = (path, label, tip, step = 1) => `<div class="f">${lab(label, tip, path)}${inp(path, step)}</div>`;
const rng = (path, label, tip, a, b, step = 1) => `<div class="f">${lab(label, tip, path)}<div class="rng"><input type="range" data-b="${path}" min="${a}" max="${b}" step="${step}" aria-label="${label}">${inp(path, step)}</div></div>`;
const swatches = (path, label, list) => list.map(c => { const [h, t] = Array.isArray(c) ? c : [c, c]; return `<button type="button" data-set="${path}" data-v="${h}" style="background:${h}" aria-label="${label}: ${t}"></button>`; }).join('');
const col = (path, label, tip, list) => `${lab(label, tip)}<div class="sw">${swatches(path, label, list)}<span class="own" data-tip="Свой цвет"><input type="color" data-b="${path}" aria-label="${label}: свой цвет"></span></div>`;
const wallFields = () => `${seg('wall.kind', [['parapet', 'Парапет'], ['wall', 'Стена']], 'o2')}
  <div class="two">${num('wall.w', 'Ширина, см', 'Меряйте только ровную часть, где встанут буквы.')}${num('wall.h', 'Высота, см', 'От нижнего до верхнего края свободного места.')}</div>
  ${lab('Цвет стены в RGB', 'Код цвета из трёх чисел от 0 до 255. Не знаете код? Нажмите готовый цвет ниже.')}
  <div class="three"><input type="color" data-b="wall.color" aria-label="Цвет стены">${['R', 'G', 'B'].map((c, i) => `<label><span>${c}</span><input type="number" id="rgb${c}" data-rgb="${i}" min="0" max="255" inputmode="numeric" aria-label="Цвет стены, ${c}"></label>`).join('')}</div>
  <div class="sw">${swatches('wall.color', 'Цвет стены', WALLS)}</div>`;
const names = () => { const a = active(S); return { 0: a.length > 1 ? 'Название' : 'Текст', 1: S.layout === 'two' ? 'Строка 2' : 'Подпись', 2: 'Значок' }; };
const selSeg = () => { const a = active(S); return a.length > 1 ? seg('sel', [...a].sort().map(x => [x, names()[x]]), a.length > 2 ? 'o3' : 'o2') : ''; };

const BODY = {
  place: () => `${wallFields()}${lab('Поверхность', 'Для кирпича и сайдинга часто берут подложку: она скрывает неровности.')}${seg('wall.tex', [['smooth', 'Гладкая'], ['brick', 'Кирпич'], ['panel', 'Композит'], ['siding', 'Сайдинг']], 'o2')}`,
  scheme: () => `<div class="layouts" id="lay2"></div><div class="facts" id="facts"></div>
    ${lab('Высота букв', 'Сайт смотрит на размер стены, схему и длину текста и берёт самую большую высоту, которая помещается.')}${seg('auto', [[true, 'Подобрать по стене'], [false, 'Задать вручную']], 'o2')}
    <div id="autoF">${rng('fill', 'Сколько места занять, %', 'Чем меньше число, тем больше пустого места вокруг букв.', 30, 98)}</div>
    <div id="manF">${selSeg()}${rng(`it.${S.sel}.size`, S.sel === 2 ? 'Высота значка, см' : 'Высота заглавной буквы, см', 'От неё считается цена: высота × цена за 1 см × количество букв.', 5, Math.max(60, Math.min(300, Math.round(S.wall.h))))}</div>
    <details id="each"><summary>Размер каждой буквы</summary><table class="br"></table></details>
    <details><summary>Точный сдвиг в сантиметрах</summary>${S.auto ? selSeg() : ''}<div class="two">${num(`it.${S.sel}.dx`, 'Вправо, см', 'Минус сдвигает влево.')}${num(`it.${S.sel}.dy`, 'Вниз, см', 'Минус сдвигает вверх.')}</div></details>`,
  text: () => { const i = S.sel, it = S.it[i]; return selSeg() + (it.icon ? `${lab('Значок')}<div class="icons">${SIGN_ICONS.map(c => `<button type="button" data-set="it.2.icon" data-v="${c.id}" data-tip="${c.name}" aria-label="${c.name}">${iconSvg(c.id)}</button>`).join('')}</div>`
    : `<div class="f">${lab('Что написать', 'До 40 знаков. Пробелы, точки и запятые бесплатны.', 'txt' + i)}<input type="text" id="txt${i}" data-b="it.${i}.text" maxlength="40" autocomplete="off"></div>
    ${lab('Шрифт', 'Нажмите, чтобы открыть список. Если нужны ң, ө, ү, включите отбор «Есть ң ө ү».')}<div class="fsel"><button type="button" id="fbtn" aria-expanded="false" aria-controls="fbox" aria-label="Выбрать шрифт"></button>
      <div id="fbox" hidden><input type="text" id="fq" placeholder="Найти шрифт" aria-label="Найти шрифт" autocomplete="off"><div class="cats">${['Все', 'Прямые', 'С засечками', 'Рукописные', 'Декоративные', 'Есть ң ө ү'].map(c => `<button type="button" data-fcat="${c}">${c}</button>`).join('')}</div><div id="flist"></div></div></div>
    ${rng(`it.${i}.gap`, 'Расстояние между буквами, см', 'Прибавьте, если издалека буквы сливаются.', -3, 30, .5)}`); },
  body: () => `${selSeg()}${col(`it.${S.sel}.face`, 'Цвет лица', 'Лицо — передняя часть буквы.', FACE)}
    ${col('side', 'Цвет борта', 'Борт — боковая стенка. Поверните взгляд сбоку под вывеской, чтобы её увидеть.', FACE)}
    ${rng('depth', 'Глубина буквы, см', 'Толщина буквы сбоку. Стандарт 8 см, глубже — дороже.', 2, 25)}
    ${lab('Обводка', 'Цветной край вокруг букв. Помогает, если их цвет похож на стену.')}${seg('stroke.on', [[false, 'Нет'], [true, 'Есть']], 'o2')}
    <div id="strokeF">${rng('stroke.w', 'Толщина обводки, см', '', .5, 10, .5)}${col('stroke.color', 'Цвет обводки', '', FACE)}</div>`,
  light: () => `<div class="lt" id="lt"></div><div id="ledF">${col('led', 'Цвет света', 'Цвет диодов. Белое лицо покажет его точно, цветное изменит оттенок.', LEDS)}</div>`,
  back: () => `${seg('back.type', [['none', 'Без подложки'], ['rect', 'Прямоугольник'], ['pill', 'Скруглённая'], ['contour', 'По контуру букв']], 'o2')}
    <div id="backF">${rng('back.pad', 'Отступ от букв, см', 'Сколько панели видно вокруг букв.', 2, 80)}${col('back.color', 'Цвет подложки', '', FACE)}</div>`,
  order: () => `${lab('Куда')}${seg('ship.to', [['city', CFG.city], ['region', 'Регион']], 'o2')}
    <div id="regF"><div class="f">${lab('Регион', '', 'region')}<select id="region" data-b="ship.region">${CFG.regions.map(r => `<option value="${r.id}">${r.name}</option>`).join('')}</select></div>
    <div class="f">${lab('Город или село', '', 'town')}<input type="text" id="town" data-b="ship.town" maxlength="60" autocomplete="off"></div></div>
    <div id="mseg"></div><p class="hint" id="mhint"></p>
    <div id="mountF">${lab('Высота установки', 'Считайте от земли до низа вывески. Выше 4 м нужна вышка.')}${seg('mount.h', [['low', 'до 4 м'], ['mid', '4–8 м'], ['high', 'выше 8 м']])}</div>
    <div class="f">${lab('Адрес или ссылка на карту', 'Подойдёт ссылка из 2ГИС или Google Карт.', 'addr')}<input type="text" id="addr" data-b="ship.addr" maxlength="200" autocomplete="off"></div>
    ${lab('Сервисная гарантия', 'Гарантия на 1 год входит в цену. Без неё изготовление дешевле, но ремонт оплачивается отдельно.')}${seg('service', [[true, 'С гарантией на 1 год'], [false, `Без гарантии, −${n1(P.noWarranty * 100)} %`]], 'o2')}`
};
function buildPanel(top) { // форма на главной или открытый раздел конструктора
  if (view === 'home') {
    $('#panel').innerHTML = '';
    $('#hform').innerHTML = `<h3>${S.step === 1 ? 'Где будет вывеска?' : 'Ваш макет сохранён'}</h3>${wallFields()}<button type="button" class="main" id="next">${S.step === 1 ? 'Выбрать расположение текста' : 'Открыть макет'}</button>`;
    return sync();
  }
  $('#hform').innerHTML = '';
  const n = TABS.findIndex(t => t[0] === tab), t = TABS[n], nx = TABS[n + 1], p = $('#panel'), y = p.scrollTop;
  $('#rail').innerHTML = TABS.map(x => `<button type="button" role="tab" data-tab="${x[0]}" aria-selected="${x[0] === tab}" aria-controls="panel">${ico(x[2])}${x[1]}</button>`).join('');
  p.innerHTML = `<h2>${t[3]}</h2><p class="lead">${t[4]}</p>${BODY[tab]()}
    ${nx ? `<button type="button" class="next" data-tab="${nx[0]}"><span>Дальше: ${nx[3].toLowerCase()}</span>${ico('arrow_forward')}</button>` : `<button type="button" class="next main" data-send><span>Отправить заявку</span>${ico('arrow_forward')}</button><button type="button" class="next" data-call><span>Заказать звонок</span>${ico('call')}</button><button type="button" class="next" id="reset"><span>Начать заново</span></button>`}`;
  p.scrollTop = top ? 0 : y;
  if (tab === 'scheme') layoutPics($('#lay2'));
  if (tab === 'text') fontPics();
  if (tab === 'light') lightPics();
  sync();
}
const iconSvg = id => { const g = geom({ icon: id, size: 24 }), r = Math.max(g.w, 24) / 2; return `<svg viewBox="${-r} ${-r} ${2*r} ${2*r}" aria-hidden="true"><path fill="currentColor" d="${g.d}"/></svg>`; };
const fontRow = (f, t) => { // название, набранное самим шрифтом
  let g = geom({ text: t, font: f.id, size: 20, gap: 0 }); const bad = g.miss; if (!g.d) g = geom({ text: 'Вывеска', font: f.id, size: 20, gap: 0 });
  return `<svg viewBox="${-g.w/2} ${g.top} ${Math.max(g.w, 60)} ${g.bot-g.top}" preserveAspectRatio="xMinYMid meet" aria-hidden="true"><path fill="currentColor" d="${g.d}"/></svg><small>${f.name}${bad ? `, нет «${esc(bad)}»` : ''}</small>`; };
let fio = null;
function fontPics() { // раскрывающийся список шрифтов
  const el = $('#fbtn'); if (!el) return;
  const i = S.sel, t = S.it[i].text.trim().slice(0, 16) || 'Вывеска', cur = SIGN_FONTS.find(f => f.id === S.it[i].font);
  el.innerHTML = `<span>${fontRow(cur, t)}</span>${ico('expand_more')}`; el.setAttribute('aria-expanded', fopen); $('#fbox').hidden = !fopen;
  fio?.disconnect(); if (!fopen) return;
  const list = SIGN_FONTS.filter(f => (fcat === 'Все' || (fcat === 'Есть ң ө ү' ? f.kg : f.cat === fcat)) && f.name.toLowerCase().includes(fq.toLowerCase().trim()));
  document.querySelectorAll('[data-fcat]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fcat === fcat));
  const box = $('#flist'), top = box.scrollTop;
  box.innerHTML = list.map(f => `<button type="button" data-set="it.${i}.font" data-v="${f.id}"><small>${f.name}</small></button>`).join('') || '<p class="hint" style="margin:12px 4px">Такого шрифта нет. Измените запрос.</p>';
  box.scrollTop = top;
  fio = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; fio.unobserve(e.target); const f = SIGN_FONTS.find(x => x.id === e.target.dataset.v); loadFont(f.id).then(ok => { if (ok) e.target.innerHTML = fontRow(f, t); }); }), { root: box, rootMargin: '200px' });
  box.querySelectorAll('button').forEach(b => fio.observe(b));
}
const lit = (l, id, w, h) => { const s = clone(S); s.light = l; s.night = true; s.view = 24; s.stroke.on = false; s.depth = 6;
  if (lum(s.it[0].face) < .15) s.it[0].face = '#ffffff';
  const g = geom({ text: 'Б', font: 'rubik', size: 50, gap: 0 }), k = letters(s, [{ i: 0, g, x: w/2, y: h/2 + 2, face: s.it[0].face }], id);
  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${k.defs}</defs><rect width="${w}" height="${h}" fill="#26282d"/>${k.svg}</svg>`; };
let litKey = '';
const lkey = () => view + tab + S.led + S.it[0].face + S.side + (view === 'home' ? look + S.it[0].text + S.it[0].font + S.wall.color + S.wall.tex : '');
function lightPics() {
  litKey = lkey();
  if (view === 'app') { if ($('#lt')) $('#lt').innerHTML = LIGHTS.map(l => `<button type="button" data-set="light" data-v="${l[0]}">${lit(l[0], 'q' + l[0], 150, 74)}<span>${l[1]}</span></button>`).join(''); return; }
  // на главной: название клиента в выбранном свечении
  const s = clone(S); Object.assign(s, { layout: 'center', light: look, night: true, view: 18, fill: 74 }); s.wall.w = 340; s.wall.h = 200; s.back.type = 'none'; s.stroke.on = false;
  if (!s.it[0].text.trim()) s.it[0].text = 'Вывеска'; if (lum(s.it[0].face) < .15) s.it[0].face = '#ffffff'; fit(s);
  const c = scene(s, 'g'); $('#lview').innerHTML = `<svg viewBox="0 0 340 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Ваша вывеска, свечение: ${LNAME[look].toLowerCase()}"><defs>${c.defs}</defs>${c.svg}</svg>`;
  document.querySelectorAll('[data-look]').forEach(b => b.setAttribute('aria-pressed', b.dataset.look === look));
}
function sync() { // значения полей из состояния
  document.querySelectorAll('[data-b]').forEach(e => { if (e === document.activeElement && e.type !== 'range' && e.type !== 'color') return; const v = String(get(S, e.dataset.b)); if (e.value !== v) e.value = v; });
  document.querySelectorAll('[data-rgb]').forEach(e => { if (e !== document.activeElement) e.value = rgb(S.wall.color)[e.dataset.rgb]; });
  document.querySelectorAll('[data-set]').forEach(e => e.setAttribute('aria-pressed', String(get(S, e.dataset.set)) === e.dataset.v));
  document.querySelectorAll('[data-layout]').forEach(e => e.setAttribute('aria-pressed', S.step > 1 && S.layout === e.dataset.layout));
  document.querySelectorAll('[data-night]').forEach(e => e.setAttribute('aria-pressed', S.night === (e.dataset.night === '1')));
  const h = (id, v) => { const e = $(id); if (e) e.hidden = v; };
  h('#autoF', !S.auto); h('#manF', S.auto); h('#regF', S.ship.to !== 'region');
  if ($('#mseg')) { const far = S.ship.to === 'region', reg = REG(S.ship.region), k = far + '|' + S.mount.on;
    if ($('#mseg').dataset.k !== k) { $('#mseg').dataset.k = k; $('#mseg').innerHTML = seg('mount.on', far ? [[false, 'Только отправка'], [true, 'Отправка и установка']] : [[true, 'С установкой'], [false, 'Без установки']], 'o2'); $('#mseg').querySelectorAll('[data-set]').forEach(e => e.setAttribute('aria-pressed', String(S.mount.on) === e.dataset.v)); }
    $('#mhint').textContent = far ? `Установка в регионе от ${money(reg.mount)}. ${reg.ship === null ? 'Стоимость отправки уточнит менеджер.' : `Отправка ${money(reg.ship)}.`}` : ''; h('#mhint', !far); }
  h('#strokeF', !S.stroke.on); h('#ledF', S.light === 'none'); h('#backF', S.back.type === 'none'); h('#mountF', !S.mount.on);
  $('#zoom').setAttribute('aria-pressed', S.zoom); $('#undo').disabled = hist.length < 2; $('#fit').hidden = S.auto; $('#center').hidden = !S.it.some(i => i.dx || i.dy);
}
function warnings(p) {
  const w = [], bg = S.back.type === 'none' ? S.wall.color : S.back.color, W = S.wall;
  if (!p.items.length) w.push(['Напишите текст, чтобы увидеть вывеску и цену.', 'text', 'Написать']);
  if (p.items.length && (p.b.x1 < -.5 || p.b.y1 < -.5 || p.b.x2 > W.w + .5 || p.b.y2 > W.h + .5)) w.push(['Вывеска выходит за край стены.', '', 'Вписать']);
  for (const o of p.items) {
    if (o.g.miss) w.push([`В шрифте ${fontName(S.it[o.i].font)} нет знаков «${esc(o.g.miss)}».`, 'text', 'Другой шрифт']);
    if (S.light !== 'none' && o.g.H < 12) w.push([`Буквы ${n1(o.g.H)} см малы для диодов внутри. Нужно от 12 см.`, 'scheme', 'Размер']);
  }
  if (/face|full/.test(S.light) && p.items.some(o => lum(o.face) < .15)) w.push(['Тёмное лицо почти не пропускает свет. Лучше контражур.', 'light', 'Свет']);
  if (!S.stroke.on && p.items.some(o => { const a = rgb(o.face), b = rgb(bg); return Math.hypot(...a.map((v, i) => v - b[i])) < 60; })) w.push(['Буквы сливаются с фоном.', 'body', 'Сменить цвет']);
  if (S.night && S.light === 'none') w.push(['Подсветка не выбрана, поэтому ночью буквы тёмные.', 'light', 'Выбрать свечение']);
  return w.filter((x, i) => w.findIndex(y => y[0] === x[0]) === i);
}
const rowVal = v => v === null ? 'уточнит менеджер' : typeof v === 'string' ? v : money(v);
function draw() {
  document.documentElement.classList.toggle('night', S.night);
  document.documentElement.style.setProperty('--sh', Math.round((innerWidth - 68) * S.wall.h / S.wall.w + 176) + 'px'); // на телефоне сцена не выше, чем нужно
  const app = view === 'app', st = $(app ? '#stage' : '#hstage'); $(app ? '#hstage' : '#stage').innerHTML = '';
  if (st.clientWidth) st.innerHTML = stageSvg(S, st.clientWidth, st.clientHeight);
  const p = price(S), m = p.each.find(e => e.i === S.sel) || p.each[0], o = m && p.items.find(x => x.i === m.i), ic = m && m.i === 2;
  if (app) {
    $('#warn').innerHTML = warnings(p).map(x => `<p>${x[0]}<button type="button" ${x[1] ? `data-tab="${x[1]}"` : 'data-fit'}>${x[2]}</button></p>`).join('');
    $('#total').innerHTML = `<button type="button" class="sum" id="calc"><b>≈ ${money(p.total)}</b><span>${p.open ? 'без отправки, расчёт' : 'из чего цена'}</span></button>
      <div class="kv">${m ? `<div><b>${n1(m.H)} см</b>высота ${ic ? 'значка' : 'буквы'}</div><div><b>${money(m.one)}</b>за ${ic ? 'значок' : 'одну букву'}</div><div><b>${n1(p.b.x2-p.b.x1)} × ${n1(p.b.y2-p.b.y1)} см</b>вся вывеска</div>` : ''}</div>
      <button type="button" class="main" data-send ${p.items.length ? '' : 'disabled'}>Отправить</button>`;
  }
  if ($('#pdlg').open) priceBody(p);
  if ($('#facts')) { $('#facts').innerHTML = !m ? '' : [[`${n1(m.H)} см`, `высота ${ic ? 'значка' : 'буквы'}`], [`${n1(m.w)} см`, ic ? 'ширина значка' : 'ширина в среднем'], [money(m.one), ic ? 'за значок' : 'за одну букву'], [`${n1(p.b.x2-p.b.x1)} × ${n1(p.b.y2-p.b.y1)}`, 'вся вывеска, см']].map(x => `<div><b>${x[0]}</b>${x[1]}</div>`).join('');
    $('#each').hidden = !m || ic; if (m && !ic) $('#each table').innerHTML = o.g.letters.map(l => `<tr><td>${esc(l.ch)}</td><td>${n1(l.w)} × ${n1(l.h)} см</td></tr>`).join(''); }
  if (litKey !== lkey()) { clearTimeout(draw.l); draw.l = setTimeout(() => { lightPics(); sync(); }, 150); }
}
function priceBody(p) {
  $('#pbody').innerHTML = `<table class="br">${p.rows.map(r => `<tr><td>${esc(r[0])}</td><td>${rowVal(r[1])}</td></tr>`).join('')}<tr><td>Итого примерно</td><td>${money(p.total)}</td></tr></table>
    <p class="hint" style="margin:14px 0 0">${CFG.samplePrices ? 'Расценки пока примерные, не для договора. ' : 'Точную сумму назовёт менеджер после замера. '}${p.watt ? `Расход подсветки около ${p.watt} Вт.` : ''}</p>`;
}
let raf = 0;
const redraw = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); };
function changed(rec = true) {
  if (S.auto && S.step > 1) fit(S, true);
  sync(); redraw();
  if (rec) { clearTimeout(changed.t); changed.t = setTimeout(save, 300); }
}
const store = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
function save() {
  const j = JSON.stringify(S); if (j === last) return; last = j; hist.push(j); if (hist.length > 60) hist.shift();
  store('sign-v2', j); sync();
}
function show(v, t) { // переключить главную и конструктор
  view = v; if (t) tab = t; if (v === 'app' && S.step === 1) { S.step = 2; fit(S); }
  document.body.dataset.view = v; document.body.classList.remove('typing'); hideTip();
  buildPanel(true); draw(); lightPics(); sync();
  if (v === 'app' && !seenTour) setTimeout(() => tour(0), 500);
}
function route(first) { // адрес: #app — конструктор, #light, #price, #order — разделы главной
  const h = location.hash.slice(1);
  if (h === 'app') { if (view !== 'app' || first) show('app'); return; }
  if (/^m=/.test(h)) { if (first) show('app'); return; }
  if (view !== 'home' || first) show('home');
  if (h && h !== 'home' && $('#' + CSS.escape(h))) $('#' + CSS.escape(h)).scrollIntoView(); else if (!first) scrollTo(0, 0);
}
function open(t) { if (t) tab = t; if (location.hash === '#app') show('app'); else { location.hash = 'app'; if (view !== 'app') show('app'); } }
function go() { if (S.step > 1) return open(); $('#start').scrollIntoView(); setTimeout(() => $('[id="wall.w"]')?.focus({ preventScroll: true }), 400); }

/* ---------- маленькие подсказки ---------- */
const tip = $('#tip'); let tipEl = null, tipT = 0, seenTour = false;
try { seenTour = !!localStorage.getItem('sign-tour'); } catch (e) {}
function hideTip() { clearTimeout(tipT); tipEl?.classList.remove('mark'); tipEl = null; try { tip.hidePopover(); } catch (e) {} tip.style.display = 'none'; }
function showTip(el, html) {
  hideTip(); if (!el || !el.offsetParent && el.getClientRects().length === 0) return; tipEl = el; tip.innerHTML = html; tip.style.display = 'block'; try { tip.showPopover(); } catch (e) {}
  const r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, cx = r.left + r.width / 2, x = clamp(cx - w / 2, 10, innerWidth - w - 10);
  const mid = r.height > innerHeight * .4, below = !mid && r.bottom + h + 14 < innerHeight;
  tip.dataset.at = below ? 'below' : 'above'; tip.style.left = x + 'px'; tip.style.top = (mid ? r.top + r.height * .62 : below ? r.bottom + 10 : Math.max(8, r.top - h - 10)) + 'px';
  if (mid && r.width < 130) { tip.dataset.at = 'side'; tip.style.left = r.right + 14 + 'px'; tip.style.top = r.top + 16 + 'px'; }
  tip.style.setProperty('--ax', clamp(cx - x, 16, w - 16) + 'px');
}
const TOUR = [['#rail', 'Идите по разделам по порядку. Вернуться можно в любой момент.'], ['#stage', 'Потяните буквы, чтобы сдвинуть их по стене.'], ['#dn', 'Посмотрите, как вывеска выглядит ночью.'], ['#calc', 'Цена меняется сразу. Нажмите на неё, чтобы увидеть расчёт.']];
let step = -1;
function tour(n) {
  step = n; if (n >= TOUR.length || n < 0 || view !== 'app') { step = -1; seenTour = true; store('sign-tour', '1'); return hideTip(); }
  showTip($(TOUR[n][0]), `${TOUR[n][1]}<div class="ta"><button type="button" data-tour="-1">Пропустить</button><button type="button" class="main" data-tour="${n + 1}">${n === TOUR.length - 1 ? 'Понятно' : 'Дальше'}</button></div>`);
  tipEl?.classList.add('mark');
}
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse' || step >= 0) return; const t = e.target.closest('[data-tip]'); if (t === tipEl) return; clearTimeout(tipT); if (!t) { if (tipEl && !tipEl.dataset.pin) hideTip(); return; } tipT = setTimeout(() => showTip(t, esc(t.dataset.tip)), t.classList.contains('q') ? 80 : 450); });
document.addEventListener('focusin', e => { const t = e.target;
  if (step < 0 && t.matches('[data-tip]:focus-visible')) showTip(t, esc(t.dataset.tip));
  if (innerWidth <= 1000 && t.matches('input[type=text],input[type=number]') && t.closest('#panel')) { clearTimeout(tipT); document.body.classList.add('typing'); } });
document.addEventListener('focusout', () => { if (step < 0) hideTip(); setTimeout(() => { if (!document.activeElement?.matches('input[type=text],input[type=number]')) document.body.classList.remove('typing'); }, 120); });
document.addEventListener('scroll', e => { if (step < 0 && tipEl) hideTip(); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape') { if (step >= 0) tour(-1); else hideTip(); } });
addEventListener('resize', () => { if (step >= 0) tour(step); else hideTip(); });

/* ---------- события ---------- */
function assign(path, v) {
  const old = get(S, path);
  if (typeof old === 'boolean') v = v === true || v === 'true';
  else if (typeof old === 'number') { v = parseFloat(String(v).replace(',', '.')); if (!isFinite(v)) return; }
  if (path === 'wall.kind' && v !== old && S.step === 1) Object.assign(S.wall, v === 'wall' ? { w: 500, h: 300 } : { w: 600, h: 120 });
  set(S, path, v);
  if (/size$/.test(path)) S.auto = false;
  if (S.step === 1 && /^wall/.test(path)) fit(S);
}
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'fq') { fq = t.value; fontPics(); return sync(); }
  if (t.dataset.b) { let v = t.value;
    if (t.type === 'number') { const n = parseFloat(v), [a, b] = limOf(t.dataset.b); if (!(n >= a && n <= b)) return; }
    assign(t.dataset.b, v); if ($('#sdlg').open) refreshSend(); if (/text$/.test(t.dataset.b)) { fontPics(); } changed(); }
  if (t.dataset.rgb) { const n = parseInt(t.value); if (!(n >= 0 && n <= 255)) return; const c = rgb(S.wall.color); c[t.dataset.rgb] = n; S.wall.color = hex(c); changed(); }
});
document.addEventListener('change', e => { // число вне пределов — подтянуть к границе
  const t = e.target; if (t.type !== 'number') return;
  if (t.dataset.b) { const [a, b] = limOf(t.dataset.b), n = parseFloat(t.value); if (isFinite(n)) assign(t.dataset.b, clamp(n, a, b)); t.value = get(S, t.dataset.b); changed(); }
  if (t.dataset.rgb) { const c = rgb(S.wall.color), n = parseInt(t.value); if (isFinite(n)) c[t.dataset.rgb] = clamp(n, 0, 255); S.wall.color = hex(c); t.value = c[t.dataset.rgb]; changed(); }
});
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (step < 0 && tipEl && b !== tipEl) hideTip();
  if (!b) return;
  if (b.dataset.tour) return tour(+b.dataset.tour);
  if (step >= 0 && b.id !== 'tour') tour(-1);
  if (b.classList.contains('q')) return showTip(b, esc(b.dataset.tip));
  if (b.dataset.tab) { tab = b.dataset.tab; buildPanel(true); draw(); if (b.closest('.rail')) $(`#rail [data-tab="${tab}"]`).focus({ preventScroll: true }); return; }
  if (b.dataset.look) { look = b.dataset.look; return lightPics(); }
  if (b.id === 'lapply') { S.light = look; S.night = look !== 'none'; save(); return open('light'); }
  if (b.id === 'go' || b.id === 'go2') return go();
  if (b.id === 'tour') return tour(0);
  if (b.id === 'calc') { priceBody(price(S)); return $('#pdlg').showModal(); }
  if (b.dataset.set) { const p = b.dataset.set; assign(p, b.dataset.v);
    if (p === 'sel') buildPanel();
    if (/font$/.test(p)) loadFont(b.dataset.v).then(() => { fontPics(); changed(); });
    if (p === 'light' && S.light !== 'none') S.night = true;
    return changed(); }
  if (b.id === 'fbtn') { fopen = !fopen; fontPics(); return sync(); }
  if (b.dataset.fcat) { fcat = b.dataset.fcat; fontPics(); return sync(); }
  if (b.dataset.night) { S.night = b.dataset.night === '1'; return changed(); }
  if (b.id === 'next') { if (S.step > 1) return open(); layoutPics($('#layouts')); return $('#ldlg').showModal(); }
  if (b.dataset.layout) { S.layout = b.dataset.layout; S.sel = 0; S.auto = true; fit(S);
    if (view === 'home') { S.step = 2; $('#ldlg').close(); fit(S); save(); return open('text'); }
    buildPanel(); return changed(); }
  if (b.dataset.close !== undefined) return b.closest('dialog').close();
  if (b.dataset.send !== undefined) return openSend();
  if (b.dataset.call !== undefined) return openCall();
  if (b.id === 'fit' || b.dataset.fit !== undefined) { S.auto = true; fit(S); buildPanel(); return changed(); }
  if (b.id === 'center') { S.it.forEach(i => { i.dx = i.dy = 0; }); return changed(); }
  if (b.id === 'zoom') { S.zoom = !S.zoom; return changed(false); }
  if (b.id === 'reset') { S = clone(DEF); fit(S); fopen = false; tab = 'place'; save(); location.hash = 'home'; if (view !== 'home') show('home'); scrollTo(0, 0); return; }
  if (b.id === 'undo') { save(); if (hist.length > 1) { hist.pop(); last = hist[hist.length - 1]; S = sane(JSON.parse(last)); if (S.step === 1) S.step = 2; loadUsed(S).then(() => { buildPanel(); changed(false); }); store('sign-v2', last); } }
});
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
$('#rail').addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = (TABS.findIndex(t => t[0] === tab) + d + TABS.length) % TABS.length; $(`#rail [data-tab="${TABS[n][0]}"]`).click(); });

let dr = null; // перетаскивание по стене
const stage = $('#stage');
stage.addEventListener('pointerdown', e => {
  const g = e.target.closest('[data-i]'); if (!g) return; if (step >= 0) tour(-1);
  const i = +g.dataset.i; if (S.sel !== i) { S.sel = i; buildPanel(); }
  const m = stage.querySelector('svg').getScreenCTM(); dr = { i, x: e.clientX, y: e.clientY, k: 1 / m.a, dx: S.it[i].dx, dy: S.it[i].dy, moved: false };
  stage.setPointerCapture(e.pointerId); e.preventDefault();
});
stage.addEventListener('pointermove', e => { if (!dr) return; if (!dr.moved && Math.hypot(e.clientX - dr.x, e.clientY - dr.y) < 5) return; dr.moved = true;
  const it = S.it[dr.i], sn = 8 * dr.k, f = v => Math.abs(v) < sn ? 0 : Math.round(v);
  it.dx = clamp(f(dr.dx + (e.clientX - dr.x) * dr.k), -3000, 3000); it.dy = clamp(f(dr.dy + (e.clientY - dr.y) * dr.k), -3000, 3000); changed(); });
for (const ev of ['pointerup', 'pointercancel']) stage.addEventListener(ev, () => { if (dr && !dr.moved && tab !== 'text' && tab !== 'body') { tab = 'text'; buildPanel(true); } dr = null; });

function layoutPics(el) {
  el.innerHTML = LAYOUTS.map(([id, t]) => { const s = clone(S); s.layout = id; s.light = 'none'; s.night = false; s.view = 0; s.depth = 2; s.back.type = 'none'; s.wall.tex = 'smooth'; if (!s.it[0].text.trim()) s.it[0].text = 'Вывеска'; if (!s.it[1].text.trim()) s.it[1].text = 'подпись'; s.auto = true; fit(s);
    const { items } = place(s); return `<button type="button" data-layout="${id}" aria-pressed="${S.step > 1 && S.layout === id}"><svg viewBox="0 0 ${s.wall.w} ${s.wall.h}" aria-hidden="true"><rect width="100%" height="100%" fill="${s.wall.color}"/>${items.map(o => `<path transform="translate(${o.x} ${o.y})" d="${o.g.d}" fill="${o.face}"/>`).join('')}</svg><span>${t}<br><b>буква ${n1(s.it[0].size)} см</b></span></button>`; }).join('');
}

/* ---------- отправка ---------- */
const packed = () => { const s = clone(S); s.zoom = false; return btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unpack = t => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))));
const link = () => location.href.split(/[?#]/)[0] + '#m=' + packed();
/* ---------- имя и телефон клиента ---------- */
let who = { name: '', phone: '' }; // хранится только в браузере клиента, в ссылку на макет не попадает
try { const w = JSON.parse(localStorage.getItem('sign-who')); if (w) who = { name: String(w.name || '').slice(0, 60), phone: String(w.phone || '').slice(0, 24) }; } catch (e) {}
const AUTO = () => !!CFG.leadUrl && !PREVIEW; // заявка уходит сама через скрипт
const phoneOf = v => { const d = v.replace(/\D/g, ''), t = v.trim();
  const n = t[0] === '+' ? d : /^0\d{9}$/.test(d) ? '996' + d.slice(1) : /^\d{9}$/.test(d) ? '996' + d : /^8\d{10}$/.test(d) ? '7' + d.slice(1) : d;
  return n.length >= 11 && n.length <= 15 ? '+' + n : ''; };
const nice = p => p.replace(/^\+996(\d{3})(\d{3})(\d{3})$/, '+996 $1 $2 $3');
const whoOk = () => who.name.trim().length > 1 && phoneOf(who.phone) ? { name: who.name.trim(), phone: phoneOf(who.phone) } : null;
const whoFields = p => `<div class="two who"><div class="f"><div class="lab"><label for="${p}n">Ваше имя</label></div><input type="text" id="${p}n" data-w="name" maxlength="60" autocomplete="name" value="${esc(who.name)}" aria-describedby="${p}ne"><p class="err" id="${p}ne"></p></div>
  <div class="f"><div class="lab"><label for="${p}p">Телефон</label></div><input type="tel" id="${p}p" data-w="phone" maxlength="24" autocomplete="tel" inputmode="tel" placeholder="0700 123 456" value="${esc(who.phone)}" aria-describedby="${p}pe"><p class="err" id="${p}pe"></p></div></div><input class="hp" id="${p}h" name="site" tabindex="-1" autocomplete="off" aria-hidden="true">`;
const consent = `<p class="hint">Отправляя заявку, вы разрешаете ${esc(CFG.company)} использовать имя и телефон, чтобы связаться с вами.</p>`;
function checkWho(p) { // показать, что не заполнено
  const bad = [[p + 'n', who.name.trim().length > 1, 'Напишите имя'], [p + 'p', !!phoneOf(who.phone), who.phone.trim() ? 'Проверьте номер: например, 0700 123 456' : 'Напишите номер телефона']];
  bad.forEach(([id, ok, t]) => { $('#' + id).setAttribute('aria-invalid', !ok); $(`#${id}e`).textContent = ok ? '' : t; });
  const f = bad.find(x => !x[1]); if (f) $('#' + f[0]).focus(); return f ? null : whoOk();
}
document.addEventListener('input', e => { const k = e.target.dataset.w; if (!k) return; who[k] = e.target.value; store('sign-who', JSON.stringify(who));
  e.target.removeAttribute('aria-invalid'); $(`#${e.target.id}e`).textContent = ''; if ($('#sdlg').open) refreshSend(); if ($('#cdlg').open) callHref(); });
async function post(kind, w, hp) { // отправить заявку в скрипт
  const f = new FormData(), p = price(S), made = S.step > 1 && p.items.length;
  f.set('kind', kind); f.set('name', w.name); f.set('phone', w.phone); f.set('site', hp);
  if (made) { f.set('price', specs().sum); f.set('link', link()); }
  if (kind === 'order') { f.set('text', specs().L.filter(x => x[0] !== 'Клиент').map(x => x.join(': ')).join('\n')); try { f.set('photo', await sketch(), 'eskiz.png'); } catch (e) {} }
  const r = await fetch(CFG.leadUrl, { method: 'POST', body: f, signal: AbortSignal.timeout(30000) }), j = await r.json();
  if (!j.ok) throw new Error(j.error || 'Ошибка');
}
async function sendAuto(btn, kind, p, box, say) {
  const w = checkWho(p); if (!w || btn.disabled) return; const t = btn.textContent; btn.disabled = true; btn.textContent = 'Отправляем…'; say('');
  try { await post(kind, w, $(`#${p}h`).value);
    box.innerHTML = `<div class="done">${ico('check_circle')}<h3>${kind === 'call' ? 'Ждите звонка' : 'Заявка отправлена'}</h3><p>${esc(w.name)}, менеджер свяжется с вами по номеру ${esc(nice(w.phone))}.</p><div class="acts">${kind === 'order' ? '<button type="button" id="png2">Скачать эскиз</button>' : ''}<button type="button" class="main" data-close>Готово</button></div></div>`;
    if ($('#png2')) $('#png2').onclick = async () => down(await sketch(), 'eskiz-vyveski.png'); box.querySelector('[data-close]').focus();
  } catch (e) { btn.disabled = false; btn.textContent = t; say(/[а-я]/i.test(e.message) ? e.message + '.' : 'Не отправилось. Проверьте интернет и попробуйте ещё раз или напишите нам в мессенджер.'); }
}
const callText = () => { const w = whoOk(); return ['Здравствуйте! Перезвоните мне, пожалуйста.', w && `Имя: ${w.name}`, w && `Телефон: ${w.phone}`].filter(Boolean).join('\n'); };
const waUrl = t => `https://wa.me/${CFG.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(t)}`, tgUrl = t => `https://t.me/${CFG.telegram}?text=${encodeURIComponent(t)}`;
function callHref() { if ($('#cwa')) $('#cwa').href = waUrl(callText()); if ($('#ctg')) $('#ctg').href = tgUrl(callText()); }
const gate = (id, p) => { if ($(id)) $(id).addEventListener('click', e => { if (!checkWho(p)) e.preventDefault(); }); };
function openCall() {
  const made = S.step > 1 && price(S).items.length, auto = AUTO();
  $('#cbody').innerHTML = `<p class="lead">Оставьте имя и номер. ${made && auto ? 'К заявке приложим ваш макет, чтобы не объяснять заново.' : 'Менеджер перезвонит и ответит на вопросы.'}</p>${whoFields('c')}
    <div class="acts">${auto ? '<button type="button" class="main" id="cgo">Перезвоните мне</button>' : ''}<a class="${auto ? 'alt' : 'main'}" id="cwa" target="_blank" rel="noopener">${auto ? 'WhatsApp' : 'Отправить в WhatsApp'}</a>${CFG.telegram ? '<a class="alt" id="ctg" target="_blank" rel="noopener">Telegram</a>' : ''}</div><p id="cmsg" role="status"></p>${consent}`;
  gate('#cwa', 'c'); gate('#ctg', 'c'); if ($('#cgo')) $('#cgo').onclick = () => sendAuto($('#cgo'), 'call', 'c', $('#cbody'), t => { $('#cmsg').textContent = t; });
  callHref(); $('#cdlg').showModal(); if (!who.name) $('#cn').focus();
}
function specs() { // данные заявки: для сообщения и для эскиза
  const p = price(S), W = S.wall, b = p.b, L = [['Место', `${W.kind === 'wall' ? 'стена' : 'парапет'} ${n1(W.w)} × ${n1(W.h)} см, цвет RGB ${rgb(W.color).join(', ')}`]];
  const far = S.ship.to === 'region', w = whoOk(); if (w) L.unshift(['Клиент', `${w.name}, ${nice(w.phone)}`]);
  L.push(['Где установить', [far ? REG(S.ship.region).name : S.ship.addr.trim() || S.mount.on ? CFG.city : 'самовывоз, ' + CFG.city, far && S.ship.town.trim(), S.ship.addr.trim()].filter(Boolean).join(', ')]);
  if (p.items.length) L.push(['Положение на стене', `слева ${n1(b.x1)} см, справа ${n1(W.w - b.x2)} см, сверху ${n1(b.y1)} см, снизу ${n1(W.h - b.y2)} см`]);
  for (const o of p.items) { const i = S.it[o.i]; L.push(i.icon ? ['Значок', `${SIGN_ICONS.find(x => x.id === i.icon).name}, ${n1(i.size)} см, цвет ${i.face}`] : ['Текст', `«${i.text.trim()}», шрифт ${fontName(i.font)}, буква ${n1(i.size)} см, цвет ${i.face}`]); }
  L.push(['Размер вывески', `${n1(b.x2 - b.x1)} × ${n1(b.y2 - b.y1)} см, глубина ${n1(S.depth)} см, борт ${S.side}`]);
  L.push(['Свечение', LNAME[S.light].toLowerCase() + (S.light === 'none' ? '' : `, свет ${S.led}`)]);
  if (S.stroke.on) L.push(['Обводка', `${n1(S.stroke.w)} см, ${S.stroke.color}`]);
  if (S.back.type !== 'none') L.push(['Подложка', `${{ rect: 'прямоугольник', pill: 'скруглённая', contour: 'по контуру букв' }[S.back.type]}, отступ ${n1(S.back.pad)} см, ${S.back.color}`]);
  L.push(['Установка', S.mount.on ? `нужна, высота ${{ low: 'до 4 м', mid: '4–8 м', high: 'выше 8 м' }[S.mount.h]}` : far ? 'не нужна, только отправка' : 'не нужна']);
  L.push(['Сервисная гарантия', S.service ? '1 год' : 'без гарантии']);
  return { L, sum: money(p.total) + (p.open ? ' без стоимости отправки' : '') };
}
function brief(withLink) {
  const { L, sum } = specs();
  return ['Здравствуйте! Хочу заказать вывеску.', ...L.map(x => x.join(': ')), 'Примерная цена: ' + sum, ...(withLink ? ['Макет: ' + link()] : [])].join('\n');
}
const svgImg = svg => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' })); });
async function sketch() { // готовый эскиз: вид днём и ночью, размеры, данные заказа
  const W = 1600, M = 48, wall = S.wall, side = S.light !== 'none' && wall.h / wall.w > .4, views = S.light === 'none' ? [false] : [false, true];
  const vw = side ? (W - 2*M - 32) / 2 : W - 2*M, u = side ? 520 : 760, uh = Math.min((u - 78) * wall.h / wall.w + 74, side ? 520 : 600), vh = vw / u * uh;
  const imgs = await Promise.all(views.map(n => { const s = clone(S); s.night = n; return svgImg(stageSvg(s, u, uh, true).replace(/width="[^"]*" height="[^"]*" font-family/, `width="${Math.round(vw)}" height="${Math.round(vh)}" font-family`)); }));
  const { L, sum } = specs(), c = document.createElement('canvas'), x = c.getContext('2d'), F = (w, z) => `${w} ${z}px Roboto, Arial, sans-serif`;
  await Promise.all([document.fonts.load(F(400, 26)), document.fonts.load(F(600, 26)), document.fonts.load('700 48px Oswald')]).catch(() => {});
  const cw = (W - 2*M - 48) / 2, kw = 236, wrap = t => { x.font = F(400, 25); const out = ['']; for (let w of t.split(' ')) {
    while (x.measureText(w).width > cw - kw) { let n = w.length; while (x.measureText(w.slice(0, n)).width > cw - kw) n--; if (out.at(-1)) out.push(''); out[out.length - 1] = w.slice(0, n); out.push(''); w = w.slice(n); }
    const q = (out.at(-1) + ' ' + w).trim(); if (x.measureText(q).width > cw - kw) out.push(w); else out[out.length - 1] = q; } return out; };
  const rows = L.map(([k, v]) => ({ k, t: wrap(v) })), hOf = q => q.t.length * 34 + 18, all = rows.reduce((a, q) => a + hOf(q), 0);
  const cols = [[], []]; let acc = 0; rows.forEach(q => { cols[acc < all / 2 ? 0 : 1].push(q); acc += hOf(q); });
  const sh = Math.max(...cols.map(a => a.reduce((n, q) => n + hOf(q), 0))), vy = 150, vt = side || views.length === 1 ? vh + 44 : 2 * (vh + 44) + 12;
  c.width = W; c.height = Math.ceil(vy + vt + 30 + sh + 190);
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.textBaseline = 'alphabetic';
  x.fillStyle = '#0B0B0C'; x.fillRect(0, 0, W, 112); x.fillStyle = '#fff';
  { const k = 54 / MK.h; x.save(); x.translate(M, 20); x.scale(k, k); x.translate(-MK.x, -MK.y); x.fill(new Path2D(MK.d), 'evenodd'); x.restore(); x.font = '500 17.5px Oswald, Arial'; x.fillText('Рекламная компания', M, 95); }
  x.font = '700 46px Oswald, Arial'; x.fillText('Эскиз вывески', M + 230, 74);
  x.font = F(400, 25); x.textAlign = 'right'; x.fillText([CFG.phone, CFG.city, new Date().toLocaleDateString('ru-RU')].filter(Boolean).join(', '), W - M, 70); x.textAlign = 'left';
  imgs.forEach((im, i) => { const px = side ? M + i * (vw + 32) : M, py = vy + (side ? 0 : i * (vh + 56));
    x.fillStyle = '#0B0B0C'; x.font = F(600, 25); x.fillText(views[i] ? 'Ночью' : 'Днём', px, py + 14); x.drawImage(im, px, py + 30, vw, vh); URL.revokeObjectURL(im.src); });
  const top = vy + vt + 34; cols.forEach((a, i) => { let y = top; const px = M + i * (cw + 48);
    a.forEach(q => { x.fillStyle = '#d5d8dd'; x.fillRect(px, y, cw, 1); x.fillStyle = '#6B7280'; x.font = F(400, 25); x.fillText(q.k, px, y + 34, kw - 12);
      x.fillStyle = '#0B0B0C'; q.t.forEach((t, n) => x.fillText(t, px + kw, y + 34 + n * 34));  y += hOf(q); }); });
  const by = c.height - 40; x.fillStyle = '#2457FF'; x.font = '700 54px Oswald, Arial'; x.fillText('≈ ' + sum, M, by);
  x.fillStyle = '#6B7280'; x.font = F(400, 22); x.textAlign = 'right'; x.fillText(['Цена примерная. Размеры в сантиметрах.', CFG.phone].filter(Boolean).join(' '), W - M, by);
  const lh = 104, lk = lh / SIGN_LOGO.h; x.save(); x.globalAlpha = .45; x.fillStyle = '#0B0B0C'; x.translate(W - M - SIGN_LOGO.w * lk, by - 36 - lh); x.scale(lk, lk); x.fill(new Path2D(SIGN_LOGO.d), 'evenodd'); x.restore(); // водяной знак
  return new Promise(ok => c.toBlob(ok, 'image/png'));
}
let pic = null, picUrl = '', picN = 0;
function refreshSend() {
  if (!$('#eskiz')) return;
  $('#send textarea').value = brief(false); $('#wa').href = waUrl(brief(!PREVIEW)); if ($('#tg')) $('#tg').href = tgUrl(brief(!PREVIEW));
  document.querySelectorAll('[data-pic]').forEach(e => { e.disabled = true; });
  clearTimeout(refreshSend.t); refreshSend.t = setTimeout(async () => {
    const n = ++picN; let b = null; try { b = await sketch(); } catch (e) {}
    if (n !== picN || !$('#eskiz')) return; pic = b;
    if (!b) { $('#smsg').textContent = 'Эскиз не создался. Отправьте текст, макет откроется по ссылке.'; return; }
    URL.revokeObjectURL(picUrl); picUrl = URL.createObjectURL(b); $('#eskiz').src = picUrl; $('#eskiz').hidden = false;
    document.querySelectorAll('[data-pic]').forEach(e => { e.disabled = false; });
  }, refreshSend.n ? 400 : 0); refreshSend.n = 1;
}
function openSend() {
  const phone = matchMedia('(pointer:coarse)').matches; let share = false;
  try { share = !PREVIEW && phone && navigator.canShare({ files: [new File(['1'], 'e.png', { type: 'image/png' })] }); } catch (e) {}
  const say = t => { $('#smsg').textContent = t; };
  refreshSend.n = 0; pic = null;
  const auto = AUTO(), msg = share || auto ? '' : 'Скопируйте эскиз, откройте мессенджер и вставьте картинку в чат.' + (phone ? '' : ' Клавиши: Ctrl+V.');
  $('#send').innerHTML = `${whoFields('s')}<div class="f">${lab('Адрес установки или ссылка на карту', 'Подойдёт ссылка из 2ГИС или Google Карт.', 'addr2')}<input type="text" id="addr2" data-b="ship.addr" maxlength="200" autocomplete="off"></div>
    <img id="eskiz" alt="Эскиз вывески с размерами" hidden>
    ${msg ? `<p>${msg}</p>` : ''}
    <div class="acts">${auto ? '<button type="button" class="main" id="lgo">Отправить заявку</button>' : ''}${share ? `<button type="button" class="${auto ? '' : 'main'}" id="share" data-pic disabled>${auto ? 'Отправить самому' : 'Отправить с эскизом'}</button>` : `<button type="button" class="${auto ? '' : 'main'}" id="cpic" data-pic disabled>Скопировать эскиз</button>`}
    <a class="${share || auto ? 'alt' : 'main'}" id="wa" target="_blank" rel="noopener">WhatsApp</a>${CFG.telegram ? '<a class="alt" id="tg" target="_blank" rel="noopener">Telegram</a>' : ''}
    ${PREVIEW ? '' : `<button type="button" id="png" data-pic disabled>Скачать эскиз</button>${MASTER ? '<button type="button" id="cut">Файл для резки, SVG</button>' : ''}`}</div><p id="smsg" role="status"></p>${consent}
    <details><summary>Текст сообщения</summary><textarea readonly aria-label="Текст заявки"></textarea><button type="button" id="cp">Скопировать текст</button></details>`;
  const on = (id, f) => { if ($(id)) $(id).onclick = f; };
  gate('#wa', 's'); gate('#tg', 's');
  on('#lgo', () => sendAuto($('#lgo'), 'order', 's', $('#send'), say));
  on('#share', () => checkWho('s') && navigator.share({ files: [new File([pic], 'eskiz-vyveski.png', { type: 'image/png' })], text: brief(true) }).then(() => say('Готово.'), e => { if (e.name !== 'AbortError') say('Не получилось передать картинку. Скачайте эскиз и прикрепите его в WhatsApp.'); }));
  on('#cpic', () => { if (checkWho('s')) try { navigator.clipboard.write([new ClipboardItem({ 'image/png': pic })]).then(() => say('Эскиз скопирован. Вставьте его в чат WhatsApp.'), () => say('Браузер не дал скопировать. Нажмите на эскиз правой кнопкой и выберите «Копировать изображение».')); } catch (e) { say('Этот браузер не копирует картинки. Сохраните эскиз и прикрепите его в WhatsApp.'); } });
  on('#png', () => { down(pic, 'eskiz-vyveski.png'); say('Эскиз скачан. Прикрепите его в WhatsApp.'); });
  on('#cut', cut);
  on('#cp', () => navigator.clipboard.writeText(brief(!PREVIEW)).then(() => say('Текст скопирован.'), () => { $('#send textarea').select(); say('Выделили текст. Скопируйте его вручную.'); }));
  sync(); refreshSend(); $('#sdlg').showModal(); if (!who.name) $('#sn').focus();
}
function down(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
function cut() { // контуры в масштабе 1:1, миллиметры
  const { items, box } = place(S), w = box.x2 - box.x1, h = box.y2 - box.y1;
  down(new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${r3(w*10)}mm" height="${r3(h*10)}mm" viewBox="${r3(box.x1)} ${r3(box.y1)} ${r3(w)} ${r3(h)}">${items.map(o => `<path transform="translate(${r3(o.x)} ${r3(o.y)})" d="${o.g.d}" fill="none" stroke="#e6007e" stroke-width=".05"/>`).join('')}</svg>`], { type: 'image/svg+xml' }), 'kontur-1-1.svg');
}

/* ---------- запуск ---------- */
document.title = CFG.company + ': конструктор объёмных букв';
$('#brand').innerHTML = `<svg viewBox="${MK.x} ${MK.y} ${MK.w} ${MK.h}" role="img" aria-label="WeSoft"><path fill-rule="evenodd" d="${MK.d}"/></svg><span>Рекламная компания</span>`;
$('#wm').innerHTML = LOGO;
{ // объёмное название внизу страницы
  const n = 46, dx = 58, dy = 70, c = t => mix('#081a5c', '#1a43cc', t);
  $('#giant').innerHTML = `<svg viewBox="${MK.x - 6} ${MK.y - 6} ${MK.w + dx + 12} ${MK.h * .86 + 6}" aria-hidden="true"><defs><path id="wsf" fill-rule="evenodd" d="${MK.d}"/></defs>${Array.from({ length: n }, (_, i) => `<use href="#wsf" fill="${c(i / n)}" transform="translate(${r3(dx * (1 - i / n))} ${r3(dy * (1 - i / n))})"/>`).join('')}<use href="#wsf" fill="#2457FF"/></svg>`;
}
if (CFG.phone) { const t = $('#tel'); t.hidden = false; t.textContent = CFG.phone; t.href = 'tel:' + CFG.phone.replace(/[^\d+]/g, ''); }
$('#fcontacts').textContent = [CFG.company, CFG.address || CFG.city, CFG.phone].filter(Boolean).join(', ');
$('#lrows').innerHTML = LIGHTS.map(l => `<button type="button" data-look="${l[0]}"><b>${l[1]}</b><span>${l[2]}</span></button>`).join('');
const mx = Math.max(...Object.values(P.perCm)), unit = t => `<strong>${t}<small>${CFG.currency}</small></strong>`;
$('#bento').innerHTML = `<div class="blue">${unit(P.perCm.face)}<div><p>за 1 см высоты буквы с лицевым свечением</p><ul>${[15, 18, 30].map(h => `<li><b>${money(h * P.perCm.face)}</b>буква ${h} см</li>`).join('')}</ul></div></div>
  <div><strong>1 год</strong><p>Сервисная гарантия уже входит в цену. Без неё изготовление дешевле на ${n1(P.noWarranty * 100)} %.</p></div>
  <div>${unit('от ' + Math.min(...CFG.regions.map(r => r.mount)).toLocaleString('ru-RU'))}<p>Установка в регионах начинается от этой суммы. ${CFG.city} — от ${money(P.mountBase)}.</p></div>
  <div class="bars">${LIGHTS.map(l => `<div class="${l[0] === 'face' ? 'on' : ''}"><span>${l[1]}</span><i style="width:${P.perCm[l[0]] / mx * 100}%"></i><b>${money(P.perCm[l[0]])}</b></div>`).join('')}<p>Цена за 1 см высоты одной буквы. Подложка ${money(P.backingPerM2)} за 1 м². ${CFG.samplePrices ? 'Расценки пока примерные.' : 'Точную сумму назовёт менеджер после замера.'}</p></div>`;
let init = null;
try { const m = location.hash.match(/^#m=([\w-]+)/); if (m) init = unpack(m[1]); } catch (e) {}
const shared = !!init;
if (!init) try { init = JSON.parse(localStorage.getItem('sign-v2')); } catch (e) {}
S = init ? sane(init) : clone(DEF); if (shared) { S.step = 2; seenTour = true; }
Promise.all([loadFont('montserrat'), loadFont('rubik'), loadUsed(S)]).then(() => {
  if (!init || S.auto) fit(S, !!init);
  route(true); save(); addEventListener('hashchange', () => route());
  const ro = new ResizeObserver(redraw); ro.observe(stage); ro.observe($('#hstage'));
});
}
