/* Главный сайт WeSoft. Цены и контакты: prices.txt. Соцсети, проекты и другие заказы: site.txt. */
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ico = (n, brand) => `<svg class="i${brand ? ' b' : ''}" aria-hidden="true"><use href="#${brand ? 'b' : 'i'}-${n}"/></svg>`;
const keep = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const had = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };

/* ---------- запасные значения: работают, пока site.txt и prices.txt не загрузились ---------- */
const SITE = {
  phone: '+996 550 50 16 45', wa: '996550501646', waName: '@wesoft', address: '', city: 'Ош', mail: 'wesoft.kgz@gmail.com', visits: true, osh: 2, exp: 5,
  lead: 'https://divine-waterfall-b958.kylychbekuuluelaman2002.workers.dev',
  builder: '3d_bukvy/', links: { telegram: 'https://t.me/wesoft_kg', instagram: 'https://www.instagram.com/wesoft/', facebook: 'https://www.facebook.com/wesoft' }, film: '', real: true,
  other: [['Информационные стенды', 'Планы этажей, правила, уголок потребителя'], ['Баннеры и плакаты', 'Акции, открытие, сезонные предложения'], ['Неоновые надписи', 'Гибкий неон для интерьера и фотозон'], ['Логотип для ресепшен', 'Объёмный знак или надпись внутри офиса'], ['Меню и ценники', 'Для кафе, кофеен и магазинов'], ['Ремонт вывесок', 'Замена диодов, блоков питания и крепления']],
  works: [['r_justice.mp4', 'Юстиция үйү', 'Вертикальная вывеска на фасаде', '60%'],
    ['r_alymbek.jpg', 'ТЦ «Алымбек Датка»', 'Золотые объёмные буквы на фасаде', '22%'],
    ['r_citystroy_crane.mp4', 'Сити Строй', 'Световая вывеска на башенном кране', '45%'],
    ['r_titan.mp4', 'Титан Barbershop', 'Световая вывеска и логотип на ресепшен', '15%'],
    ['r_mangal.mp4', 'Мангал үй', 'Объёмные буквы с логотипом', '35%'],
    ['r_zabiha.mp4', 'ZABIHA', 'Объёмный логотип с контражуром', '62%'],
    ['r_ihlas.jpg', 'Ихлас, тез татым', 'Оформление фастфуда', '25%'],
    ['r_boss.jpg', 'Boss Barbershop', 'Световая вывеска над входом', '35%'],
    ['r_citystroy_desk.mp4', 'Сити Строй', 'Логотип на стойке ресепшен', '70%'],
    ['r_citystroy.mp4', 'Сити Строй', 'Объёмные буквы на фасаде', '55%'],
    ['r_citystroy_auto.jpg', 'Сити Строй', 'Брендирование авто', '55%'],
    ['r_alymbek_a.jpg', 'ТЦ «Алымбек Датка»', 'Золотые буквы до монтажа', '50%'],
    ['r_print.mp4', 'Печать баннера', 'Широкоформатная печать', '50%'],
    ['r_boss2.mp4', 'Boss Barbershop', 'Вывеска крупным планом', '55%'],
    ['r_alymbek2.jpg', 'ТЦ «Алымбек Датка»', 'Буквы над входом', '50%'],
    ['r_citystroy_night.jpg', 'Сити Строй', 'Вывеска ночью', '35% 50%']]
};
const PRICE = { none: 35, face: 55, halo: 65, full: 85, up: [], min: 5000, call: 3000, m2: 900, region: 6000 };

/* ---------- чтение файлов вида «название = значение» ---------- */
const norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/[–—−]/g, '-').replace(/²/g, '2').replace(/\s+/g, ' ').trim();
const parse = text => { const out = {}; let sec = null;
  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach(l => { l = l.trim(); if (!l || l[0] === '#') return; const h = l.match(/^\[(.+)\]$/); if (h) { sec = out[norm(h[1])] = []; return; }
    const c = l.indexOf('='); if (c > 0 && sec) sec.push([l.slice(0, c).trim(), l.slice(c + 1).trim()]); });
  return out; };
const val = (f, sec, key) => ((f[sec] || []).find(r => norm(r[0]) === key) || [])[1];
const load = async url => { const r = await fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(5000) }); if (!r.ok) throw 0; const b = await r.arrayBuffer();
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('windows-1251').decode(b); } }; // старый Блокнот
const url = v => /^https:\/\/\S+$/.test(v || '') ? v : '';

const HOST = { instagram: 'https://www.instagram.com/', facebook: 'https://www.facebook.com/', youtube: 'https://www.youtube.com/@', tiktok: 'https://www.tiktok.com/@', telegram: 'https://t.me/' };
const social = (k, v) => url(v) || (/^@?[\w.-]{2,50}$/.test(v || '') ? HOST[k] + v.replace(/^@/, '') : ''); // имя с @ или полный адрес
const phoneOf = v => { const d = v.replace(/\D/g, ''), t = v.trim(), n = t[0] === '+' ? d : /^0\d{9}$/.test(d) ? '996' + d.slice(1) : /^\d{9}$/.test(d) ? '996' + d : /^8\d{10}$/.test(d) ? '7' + d.slice(1) : d; return n.length >= 11 && n.length <= 15 ? '+' + n : ''; };
function readSite(text) {
  const f = parse(text), l = k => val(f, 'ссылки', k), y = k => parseInt(val(f, 'о компании', k));
  if (/^(https:\/\/|[\w.-]+\/)/.test(l('конструктор') || '')) SITE.builder = l('конструктор');
  for (const k in HOST) if (l(k) !== undefined) SITE.links[k] = social(k, l(k));
  if (l('почта') !== undefined) SITE.mail = /^\S+@\S+\.\S+$/.test(l('почта')) ? l('почта') : ''; if (l('whatsapp имя') !== undefined) SITE.waName = l('whatsapp имя');
  if (y('больше скольких лет в оше') > 0) SITE.osh = y('больше скольких лет в оше'); if (y('лет опыта') > 0) SITE.exp = y('лет опыта');
  if (f['другие заказы']) SITE.other = f['другие заказы'];
  SITE.film = ((l('видео о компании') || '').match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/) || [])[1] || '';
  const p = f['проекты'] || []; SITE.real = /^да/i.test(val(f, 'проекты', 'настоящие фото') || '');
  const w2 = p.filter(r => /\.(jpe?g|png|webp|mp4|webm)$/i.test(r[0])).map(r => [r[0], ...r[1].split('|').map(s => s.trim())]); if (w2.length) SITE.works = w2;
}
function readPrices(text) {
  const f = parse(text), c = k => val(f, 'контакты', k);
  if (c('телефон')) SITE.phone = c('телефон'); const w = phoneOf(c('whatsapp') || ''); if (w) SITE.wa = w.slice(1);
  if (c('адрес') !== undefined) SITE.address = c('адрес'); if (c('город')) SITE.city = c('город'); if (c('telegram') !== undefined) SITE.links.telegram = social('telegram', c('telegram'));
  if (c('скрипт заявок') !== undefined) SITE.lead = url(c('скрипт заявок')); SITE.visits = !/^(нет|no|0|-)$/i.test(c('сообщать о посещениях') || 'да');
  const n = (sec, key) => { const m = (val(f, sec, key) || '').replace(/[\s\u00a0]/g, '').replace(',', '.').match(/^\d+(\.\d+)?/); return m ? +m[0] : NaN; };
  const put = (k, v, min = 0) => { if (v >= min) PRICE[k] = v; }, L = 'цена за 1 см высоты одной буквы';
  put('none', n(L, 'без подсветки')); put('face', n(L, 'лицевое')); put('halo', n(L, 'контражур')); put('full', n(L, 'лицо и борт'));
  put('min', n('заказ и гарантия', 'минимальный заказ')); put('call', n('установка', 'выезд по городу')); put('m2', n('установка', 'за 1 м2 вывески'));
  const reg = (f['регионы: установка от'] || []).map(r => parseFloat(r[1].replace(/\s/g, ''))).filter(x => x > 0); if (reg.length) PRICE.region = Math.min(...reg);
  PRICE.up = (f['наценка за большие буквы, %'] || []).map(([k, v]) => [+(k.match(/\d+/) || [1e9])[0], parseFloat(v) || 0]).sort((a, b) => a[0] - b[0]);
}
const num = x => Math.round(x).toString().replace(/\B(?=(\d{3})+$)/g, '\u00a0'), som = x => num(x) + '\u00a0' + T('сом');

/* ---------- другие заказы ---------- */
const drawOther = () => { $('#olist').innerHTML = SITE.other.map(([n, d]) => `<li><button type="button" data-ask="${esc(n)}"><b>${esc(T(n))}${ico('right')}</b><span>${esc(T(d))}</span></button></li>`).join(''); };

/* ---------- первый экран: включение вывески ---------- */
const hero = $('#start'), power = $('#power');
const light = on => { hero.classList.toggle('on', on); power.setAttribute('aria-checked', on); };
let touched = false; power.onclick = () => { touched = true; light(!hero.classList.contains('on')); };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lit = $('.lit'), start = () => { if (touched) return; if (calm) return light(true); [500, 640, 720, 900].forEach((t, i) => setTimeout(() => touched || light(i % 2 === 0), t)); setTimeout(() => touched || light(true), 980); };
lit.complete ? start() : (lit.onload = start, lit.onerror = start);

/* ---------- шапка ---------- */
const top = $('#top'), nav = $('#nav'), burger = $('#burger'), onScroll = () => top.classList.toggle('on', scrollY > 30);
addEventListener('scroll', onScroll, { passive: true }); onScroll();
const menu = o => { nav.classList.toggle('open', o); burger.setAttribute('aria-expanded', o); top.classList.toggle('on', o || scrollY > 30); burger.querySelector('use').setAttribute('href', o ? '#i-x' : '#i-menu'); };
burger.onclick = () => menu(!nav.classList.contains('open')); nav.onclick = e => { if (e.target.closest('a')) menu(false); };
addEventListener('keydown', e => { if (e.key === 'Escape') { menu(false); $('#lang').open = false; } });
document.addEventListener('click', e => { if (!$('#lang').contains(e.target)) $('#lang').open = false; });

/* ---------- услуги ---------- */
let cur = 0; const cards = $('#cards'), side = () => getComputedStyle(cards).display === 'flex';
function drawServices() {
  cards.innerHTML = SERVICES.map((s, i) => `<button type="button" class="card" id="s-${s.id}" data-i="${i}" aria-pressed="${i === cur}" aria-controls="detail"><img src="img/${s.img}" alt="" width="1400" height="700" loading="lazy"><span class="n">0${i + 1}</span><h3>${esc(T(s.name))}</h3><p>${esc(T(s.short))}</p><span class="link">${esc(T('Узнать больше'))}${ico('right')}</span></button>`).join('');
  drawDetail();
}
function drawDetail() {
  const s = SERVICES[cur]; $('#sn').textContent = '0' + (cur + 1); $$('.card').forEach((c, i) => c.setAttribute('aria-pressed', i === cur));
  $('#detail').innerHTML = `<div><h3>${esc(T(s.name))}</h3><p>${esc(T(s.what))}</p><p class="price">${esc(s.builder ? T('Буква 15 см с лицевой подсветкой — {0}, 30 см — {1}', som(15 * PRICE.face), som(30 * PRICE.face)) : T('Цену назовём по фото и размеру'))}</p>
    <div class="acts">${s.builder ? `<a class="main" href="${esc(builderUrl())}" target="_blank" rel="noopener">${esc(T('Собрать вывеску самому'))}${ico('right')}</a>` : ''}<button type="button" class="${s.builder ? 'ghost' : 'main'}" data-ask="${esc(s.name)}">${esc(T('Запросить расчёт'))}</button></div></div>
    <dl>${[['Где подходит', s.fits], ['Что учесть', s.know], ['Что прислать для расчёта', s.send]].map(([a, b]) => `<div><dt>${esc(T(a))}</dt><dd>${esc(T(b))}</dd></div>`).join('')}</dl>`;
}
const pick = (i, scroll) => { cur = (i + SERVICES.length) % SERVICES.length; drawDetail(); const c = $$('.card')[cur];
  if (side()) cards.scrollTo({ left: c.offsetLeft - cards.offsetLeft - parseFloat(getComputedStyle(cards).paddingLeft), behavior: calm ? 'auto' : 'smooth' });
  if (scroll) { const r = $('#detail').getBoundingClientRect(); if (r.bottom > innerHeight - 20) scrollBy({ top: Math.min(r.bottom - innerHeight + 90, r.top - 100), behavior: calm ? 'auto' : 'smooth' }); } };
$('#sprev').onclick = () => pick(cur - 1); $('#snext').onclick = () => pick(cur + 1);
cards.onclick = e => { const c = e.target.closest('.card'); if (c) pick(+c.dataset.i, true); };
let settle; cards.addEventListener('scroll', () => { clearTimeout(settle); settle = setTimeout(() => { if (!side()) return; const x = cards.scrollLeft, w = $$('.card'); // на телефоне карточки листают пальцем
  let b = 0; w.forEach((c, i) => { if (Math.abs(c.offsetLeft - w[0].offsetLeft - x) < Math.abs(w[b].offsetLeft - w[0].offsetLeft - x)) b = i; }); if (x + cards.clientWidth >= cards.scrollWidth - 4) b = w.length - 1; if (b !== cur) { cur = b; drawDetail(); } }, 120); }, { passive: true });

/* ---------- проекты ---------- */
const FIRST = 8; let all = false, shown = 0, wkey = ''; const box = $('#wgrid'), view = $('#view');
const isFilm = f => /\.(mp4|webm)$/i.test(f), cover = f => 'img/' + f.replace(/\.\w+$/, '.jpg');
const focus = v => /^\d{1,3}%$/.test(v || '') ? '50% ' + v : /^\d{1,3}% \d{1,3}%$/.test(v || '') ? v : '50% 50%';
const clip = (w, extra) => `<video muted loop playsinline disablepictureinpicture preload="none" poster="${esc(cover(w[0]))}" src="img/${esc(w[0])}" ${extra}></video>`;
const seen = new IntersectionObserver(es => es.forEach(e => { e.isIntersecting && !view.open ? e.target.play().catch(() => {}) : e.target.pause(); }), { threshold: .35 }); // видео идёт, только пока плитка на экране
const quiet = calm || navigator.connection?.saveData; // экономия трафика: видео включается по нажатию
function drawWorks() {
  const L = SITE.works, key = JSON.stringify([L, all, SITE.real, T.lang()]); if (key === wkey) return; wkey = key; seen.disconnect();
  $('#wtitle').innerHTML = (SITE.real ? ['Реальные', 'решения'] : ['Примеры', 'вывесок']).map(t => esc(T(t))).join('<br>');
  $('#wnote').textContent = SITE.real ? '' : T('3D-визуализации разных типов вывесок');
  box.innerHTML = L.slice(0, all ? L.length : FIRST).map((w, i) => { const at = `style="object-position:${focus(w[3])}"`, f = isFilm(w[0]);
    return `<button type="button" data-w="${i}">${f ? clip(w, at + ' aria-hidden="true"') + `<i class="film">${ico('play')}</i>` : `<img src="img/${esc(w[0])}" alt="" loading="lazy" ${at}>`}<span><b>${esc(T(w[1] || ''))}</b>${esc(T(w[2] || ''))}</span></button>`; }).join('');
  if (!quiet) box.querySelectorAll('video').forEach(v => seen.observe(v));
  $('#all').hidden = L.length <= FIRST; $('#all').setAttribute('aria-expanded', all); $('#all').innerHTML = esc(T(all ? 'Свернуть' : 'Все проекты')) + ico(all ? 'x' : 'right');
}
$('#all').onclick = () => { all = !all; drawWorks(); };
const look = i => { const L = SITE.works; shown = (i + L.length) % L.length; const w = L[shown], m = $('#vm'); m.innerHTML = isFilm(w[0]) ? clip(w, `aria-label="${esc(T(w[1] || ''))}"`) : `<img src="img/${esc(w[0])}" alt="${esc(T(w[1] || ''))}">`; const v = m.querySelector('video'); if (v) { v.play().catch(() => {}); v.onclick = () => v.paused ? v.play() : v.pause(); }
  $('#vt').textContent = T(w[1] || ''); $('#vd').textContent = T(w[2] || ''); };
box.onclick = e => { const b = e.target.closest('[data-w]'); if (b) { box.querySelectorAll('video').forEach(v => v.pause()); view.showModal(); look(+b.dataset.w); } };
view.addEventListener('close', () => { $('#vm').innerHTML = ''; seen.disconnect(); if (!quiet) box.querySelectorAll('video').forEach(v => seen.observe(v)); });
$('#vprev').onclick = () => look(shown - 1); $('#vnext').onclick = () => look(shown + 1);
view.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') look(shown - 1); if (e.key === 'ArrowRight') look(shown + 1); });

/* ---------- расчёт букв: та же формула, что в конструкторе ---------- */
const ctext = $('#ctext'), ch = $('#ch'), pen = document.createElement('canvas').getContext('2d'); const CAP = .7; // высота прописной буквы Onest
const mode = () => ($('[name=cl]:checked') || {}).value || 'face';
{ const s = had('ws-calc') || {}; ctext.value = typeof s.t === 'string' ? s.t.slice(0, 24) : 'КОФЕЙНЯ'; if (s.h >= 10 && s.h <= 100) ch.value = s.h; const r = document.getElementById('cl-' + s.l); if (r) r.checked = true; }
const calc = () => { const t = ctext.value.trim(), h = +ch.value, l = mode(), n = (t.match(/[\p{L}\p{N}]/gu) || []).length, up = PRICE.up.find(u => h <= u[0]), k = 1 + (up ? up[1] : 0) / 100; return { t, h, l, n, sum: n * h * PRICE[l] * k }; };
function builderUrl(c) { // конструктор откроется с этим же текстом, высотой и подсветкой
  const u = new URL(SITE.builder, location.href.split(/[?#]/)[0]).href + '?lang=' + T.lang(); if (!c || !c.n) return u;
  pen.font = '800 100px Onest'; const w = pen.measureText(c.t).width / 100 * c.h / CAP;
  const s = { step: 2, auto: false, night: c.l !== 'none', layout: 'center', light: c.l, wall: { kind: 'parapet', w: Math.round(Math.max(300, w * 1.45)), h: Math.round(Math.max(60, c.h * 2.2)), color: '#4a4e52', tex: 'smooth' }, it: [{ text: c.t, font: 'montserrat', size: c.h }] };
  return u + '#m=' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(s)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function drawCalc() {
  const c = calc(), wall = $('#wall'), b = $('#ctxt'), t = c.t || ' ';
  ch.style.setProperty('--p', (c.h - 10) / 90 * 100 + '%'); $('#cho').textContent = T('{0} см', c.h); wall.dataset.l = c.l;
  pen.font = '800 100px Onest'; const wcm = pen.measureText(t).width / 100 * c.h / CAP, W = wall.clientWidth, H = wall.clientHeight; // стена 4 м, а если вывеска длиннее, отодвигаемся
  const px = Math.min(W / Math.max(400, wcm / .74), H * .5 / c.h); b.textContent = t; b.style.fontSize = c.h * px / CAP + 'px';
  $('#cdh').textContent = T('{0} см', c.h); $('#cdw').textContent = T('≈ {0} м', (wcm / 100).toFixed(1).replace('.', T.lang() === 'en' ? '.' : ',')); $('#cdh').hidden = $('#cdw').hidden = !c.n;
  $('#csum').textContent = som(c.sum); $('#cform').textContent = c.n ? T('Букв: {0}. Высота {1} см × {2} за сантиметр', c.n, c.h, som(PRICE[c.l])) : T('Введите хотя бы одну букву');
  $('#cnote').textContent = T('Подложка, блок питания и монтаж считаются отдельно. Минимальный заказ {0}.', som(PRICE.min)); $('#cbuild').href = builderUrl(c); $('#csend').disabled = !c.n;
}
const recalc = () => { drawCalc(); const c = calc(); keep('ws-calc', { t: ctext.value, h: c.h, l: c.l }); };
ctext.oninput = ch.oninput = recalc; $('#clight').onchange = recalc; const wro = new ResizeObserver(drawCalc); wro.observe($('#wall')); if (document.fonts) document.fonts.load('800 40px Onest', 'Аa').then(drawCalc, () => {});
$('#csend').onclick = () => { const c = calc(); ask('Объёмные буквы', T.ru('«{0}», высота {1} см, подсветка: {2}. Примерно {3} сом', c.t, c.h, { face: 'лицевая', halo: 'контражур', full: 'лицо и борт', none: 'нет' }[c.l], num(c.sum)), builderUrl(c)); };

/* ---------- контакты и цены в тексте ---------- */
function drawInfo() {
  const tel = 'tel:' + (phoneOf(SITE.phone) || SITE.phone.replace(/[^\d+]/g, '')), at = h => '@' + h.replace(/\/$/, '').split('/').pop().replace(/^@/, ''), wa = 'https://wa.me/' + SITE.wa;
  $('#c-tel').href = $('#d-tel').href = tel; $('#c-tel span').textContent = SITE.phone; $('#c-wa').href = $('#d-wa').href = wa;
  $('#c-adr').textContent = T('г. {0}', T(SITE.city)) + (SITE.address ? ', ' + SITE.address : '');
  const NET = [['whatsapp', wa, 'WhatsApp', [SITE.waName, '+' + SITE.wa.replace(/^996(\d{3})(\d{3})(\d{3})$/, '996 $1 $2 $3')].filter(Boolean).join('\n')], ...[['telegram', 'Telegram'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['youtube', 'YouTube'], ['tiktok', 'TikTok']].map(([k, n]) => [k, SITE.links[k], n, SITE.links[k] && at(SITE.links[k])])].filter(x => x[1]);
  $('#ways').innerHTML = NET.map(([i, h, n, t]) => `<a href="${esc(h)}" target="_blank" rel="noopener">${ico(i, true)}<b>${n}</b><span>${esc(t).replace(/\n/g, '<br>')}</span></a>`).join('') + (SITE.mail ? `<a href="mailto:${esc(SITE.mail)}">${ico('mail')}<b>${esc(T('Почта'))}</b><span>${esc(SITE.mail)}</span></a>` : '');
  $('#y-osh').textContent = SITE.osh + '+'; $('#y-exp').textContent = SITE.exp;
  $('#soc').innerHTML = NET.map(([i, h, n]) => `<a href="${esc(h)}" target="_blank" rel="noopener" aria-label="${n}">${ico(i, true)}</a>`).join('');
  $('#r-city').textContent = T('выезд {0} + {1} за м²', som(PRICE.call), som(PRICE.m2)); $('#r-reg').textContent = T('от {0}', som(PRICE.region));
  $('#q-price').textContent = T('Объёмные буквы считаются по высоте: сантиметр высоты одной буквы с лицевой подсветкой стоит {0}. Остальные конструкции рассчитываем по фото и размеру. Минимальный заказ {1}.', som(PRICE.face), som(PRICE.min));
  $('#q-reg').textContent = T('Да. Отправляем вывески в другие регионы Кыргызстана и выезжаем на установку, от {0}.', som(PRICE.region));
  $$('[data-builder]').forEach(a => a.href = builderUrl()); $('#see use').setAttribute('href', SITE.film ? '#i-play' : '#i-down');
  const s = $('#fs'), v = s.value; s.innerHTML = ['Нужна консультация', ...SERVICES.map(x => x.name), 'Таблички', ...SITE.other.map(x => x[0]), 'Индивидуальный заказ', 'Другое'].map(n => `<option value="${esc(n)}">${esc(T(n))}</option>`).join(''); if (v) s.value = v;
}
$('#see').onclick = e => { if (!SITE.film) return; e.preventDefault(); $('#fbox').innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${SITE.film}?autoplay=1&rel=0" title="WeSoft" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`; $('#film').showModal(); };
$('#film').addEventListener('close', () => { $('#fbox').innerHTML = ''; });

/* ---------- заявка ---------- */
const dlg = $('#ask'), form = $('#form'), done = $('#done'), F = { n: $('#fn'), p: $('#fp'), s: $('#fs'), c: $('#fc') }; let design = '', photo = null, busy = false;
{ const w = had('sign-who') || {}; F.n.value = String(w.name || '').slice(0, 60); F.p.value = String(w.phone || '').slice(0, 24); try { F.c.value = sessionStorage.getItem('ws-text') || ''; } catch (e) {} } // имя и телефон общие с конструктором, хранятся только в браузере клиента
form.oninput = () => { keep('sign-who', { name: F.n.value, phone: F.p.value }); try { sessionStorage.setItem('ws-text', F.c.value); } catch (e) {} };
function ask(service, text, link) { form.hidden = false; done.hidden = true; design = link || ''; if (service) F.s.value = service; if (text) F.c.value = text; dlg.showModal(); dlg.scrollTop = 0; }
document.addEventListener('click', e => { const b = e.target.closest('[data-ask]'); if (b) ask(b.dataset.ask); const x = e.target.closest('[data-close]'); if (x) x.closest('dialog').close(); });
$$('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } }));
const bad = (el, id, msg) => { el.setAttribute('aria-invalid', !!msg); $(id).textContent = msg ? T(msg) : ''; return !!msg; };
F.n.addEventListener('input', () => bad(F.n, '#fne', '')); F.p.addEventListener('input', () => bad(F.p, '#fpe', ''));
function drawPhoto() { const p = $('#fprev'); p.hidden = !photo; if (photo) { p.innerHTML = `<img src="${photo.src}" alt=""><button type="button">${esc(T('Убрать фото'))}</button>`; p.querySelector('button').onclick = () => { photo = null; drawPhoto(); }; } }
$('#ff').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; $('#ffe').textContent = '';
  try { const im = await createImageBitmap(f, { imageOrientation: 'from-image' }); let k = Math.min(1, 1600 / Math.max(im.width, im.height)), blob;
    do { const c = document.createElement('canvas'); c.width = im.width * k; c.height = im.height * k; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); blob = await new Promise(r => c.toBlob(r, 'image/png')); k *= .8; } while (blob.size > 7.5e6); // скрипт заявок принимает PNG до 8 МБ
    const src = await new Promise(r => { const d = new FileReader(); d.onload = () => r(d.result); d.readAsDataURL(blob); }); photo = { blob, src }; drawPhoto();
  } catch (x) { photo = null; drawPhoto(); $('#ffe').textContent = T('Этот файл не открылся. Выберите фото JPG или PNG'); } };
form.onsubmit = async e => { e.preventDefault(); if (busy) return;
  const name = F.n.value.trim(), phone = phoneOf(F.p.value), b1 = bad(F.n, '#fne', name.length > 1 ? '' : 'Напишите имя'), b2 = bad(F.p, '#fpe', phone ? '' : 'Проверьте номер, например 0700 123 456');
  if (b1 || b2) { (b1 ? F.n : F.p).focus(); return; }
  const text = ['Заявка с главного сайта', 'Услуга: ' + F.s.value, F.c.value.trim() && 'Комментарий: ' + F.c.value.trim(), 'Язык клиента: ' + { ru: 'русский', ky: 'кыргызский', en: 'английский' }[T.lang()], await Visit.info()].filter(Boolean).join('\n');
  const go = $('#fgo'); busy = go.disabled = true; go.firstElementChild.textContent = T('Отправляем…'); let ok = false;
  if (SITE.lead) try { const f = new FormData(); f.set('name', name); f.set('phone', phone); f.set('kind', 'order'); f.set('text', text); f.set('site', $('#fh').value); if (design) f.set('link', design); if (photo) f.set('photo', photo.blob, 'foto.png');
    const r = await fetch(SITE.lead, { method: 'POST', body: f, signal: AbortSignal.timeout(30000) }); ok = r.ok && (await r.json()).ok === true; } catch (x) {}
  busy = go.disabled = false; go.firstElementChild.textContent = T('Отправить заявку');
  const wa = `https://wa.me/${SITE.wa}?text=${encodeURIComponent([text, `Имя: ${name}`, `Телефон: ${phone}`, design && 'Макет: ' + design].filter(Boolean).join('\n'))}`;
  form.hidden = true; done.hidden = false;
  done.innerHTML = ok ? `<span class="ok">${ico('check')}</span><h2 tabindex="-1">${esc(T('Заявка отправлена'))}</h2><p>${esc(T('Свяжемся с вами по номеру {0}.', phone))}</p><button type="button" class="ghost" data-close>${esc(T('Закрыть'))}</button>`
    : `<h2 tabindex="-1">WhatsApp</h2><p>${esc(T('Не удалось отправить с сайта. Отправьте ту же заявку в WhatsApp: текст уже готов.'))}${photo ? ' ' + esc(T('Фото приложите в чате.')) : ''}</p><a class="main" href="${esc(wa)}" target="_blank" rel="noopener">${ico('whatsapp', true)}${esc(T('Открыть WhatsApp'))}</a><button type="button" class="link" data-back>${esc(T('Закрыть'))}</button>`;
  done.querySelector('h2').focus(); const back = done.querySelector('[data-back]'); if (back) back.onclick = () => dlg.close();
  if (ok) { F.c.value = ''; photo = null; design = ''; drawPhoto(); try { sessionStorage.removeItem('ws-text'); } catch (x) {} } };

/* ---------- язык и запуск ---------- */
function drawAll() { T.apply(); $('#lang summary span').textContent = { ru: 'РУС', ky: 'КЫР', en: 'ENG' }[T.lang()]; $$('[data-lang]').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === T.lang())); drawOther(); drawInfo(); drawServices(); drawWorks(); drawCalc(); drawPhoto(); }
$$('[data-lang]').forEach(b => b.onclick = () => { T.set(b.dataset.lang); $('#lang').open = false; drawAll(); });
T.scan(document.body); drawAll();
load('site.txt').then(t => { readSite(t); drawAll(); }).catch(() => {}).then(async () => {
  let t = ''; try { t = await load('prices.txt'); try { localStorage.setItem('sign-prices', t); } catch (x) {} } catch (e) { try { t = localStorage.getItem('sign-prices') || ''; } catch (x) {} }
  if (t) { readPrices(t); drawAll(); }
  if (SITE.visits) Visit.start(SITE.lead, 'Главный сайт', T.lang);
});
}
