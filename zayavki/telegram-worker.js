/* Скрипт заявок WeSoft, версия 2: принимает заявки и посещения с сайта и отправляет их в Telegram.
   Работает на бесплатном Cloudflare Workers. Как установить: файл README.md рядом.

   Настройки (Settings → Variables and Secrets):
     BOT_TOKEN — токен бота от @BotFather. Тип Secret. В код и на GitHub не вписывать!
     CHAT_ID   — кому слать. Несколько получателей через запятую.
     SITE      — адрес сайта, например https://elaman000.github.io
     VISIT_CHAT_ID — необязательно. Отдельный чат для посещений, чтобы они не мешали заявкам.
*/
const MAX_PHOTO = 8 * 1024 * 1024, LIMIT = 5, WINDOW = 10 * 60 * 1000;
const seen = new Map(), came = new Map(); // защита от спама: не больше 5 заявок и 12 посещений за 10 минут с одного адреса
const often = (map, ip, max) => { const now = Date.now(), hits = (map.get(ip) || []).filter(t => now - t < WINDOW); if (hits.length >= max) return true; hits.push(now); if (map.size > 5000) map.clear(); map.set(ip, hits); return false; };

// Город Cloudflare определяет по интернету клиента. У мобильных операторов он часто показывает Бишкек
const CITY = { Osh: 'Ош', Bishkek: 'Бишкек', 'Jalal-Abad': 'Джалал-Абад', 'Jalalabad': 'Джалал-Абад', Batken: 'Баткен', Naryn: 'Нарын', Talas: 'Талас', Karakol: 'Каракол', Tokmok: 'Токмок', 'Kara-Balta': 'Кара-Балта', Uzgen: 'Узген', 'Kara-Suu': 'Кара-Суу', 'Kyzyl-Kyya': 'Кызыл-Кия', Balykchy: 'Балыкчы', Almaty: 'Алматы', Tashkent: 'Ташкент', Moscow: 'Москва' };
const place = req => { const c = req.cf || {}; let land = c.country || ''; if (land === 'KG') land = 'Кыргызстан'; else try { land = new Intl.DisplayNames(['ru'], { type: 'region' }).of(land) || land; } catch (e) {} return [CITY[c.city] || c.city, land].filter(Boolean).join(', '); };
const clock = () => new Date().toLocaleString('ru-RU', { timeZone: 'Asia/Bishkek', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

const list = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const originOf = s => { try { return new URL(s).origin; } catch (e) { return ''; } };
const clean = (v, n) => String(v || '').replace(/\r/g, '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, n);

async function tg(env, method, body) {
  const json = !(body instanceof FormData);
  const r = await fetch(`https://api.telegram.org/bot${String(env.BOT_TOKEN).trim()}/${method}`, { method: 'POST', headers: json ? { 'Content-Type': 'application/json' } : undefined, body: json ? JSON.stringify(body) : body });
  return r.json().catch(() => ({ ok: false, description: 'Telegram не ответил' }));
}

async function status(env) { // открыли адрес скрипта в браузере
  const out = ['Скрипт заявок работает. Версия 2: заявки и посещения.', '', `BOT_TOKEN: ${env.BOT_TOKEN ? 'есть' : 'НЕТ, добавьте'}`, `CHAT_ID: ${env.CHAT_ID ? 'есть' : 'НЕТ, добавьте'}`, `SITE: ${env.SITE || 'не указан, заявки принимаются с любого сайта'}`];
  if (env.BOT_TOKEN && !env.CHAT_ID) { // помогаем найти CHAT_ID. Когда он указан, список больше не показывается
    const u = await tg(env, 'getUpdates', {}), chats = new Map();
    if (!u.ok) out.push('', 'Telegram отклонил токен: ' + u.description);
    else {
      for (const x of u.result) { const c = (x.message || x.channel_post || x.my_chat_member || {}).chat; if (c) chats.set(c.id, c.title || [c.first_name, c.last_name].filter(Boolean).join(' ')); }
      out.push('', chats.size ? 'Скопируйте нужное число в CHAT_ID:' : 'Напишите своему боту в Telegram любое сообщение и обновите эту страницу.');
      for (const [id, name] of chats) out.push(`${id}   ${name}`);
    }
  }
  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get('Origin') || '', allowed = list(env.SITE).map(originOf).filter(Boolean), good = !allowed.length || allowed.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': good ? origin || '*' : allowed[0], 'Access-Control-Allow-Methods': 'POST', 'Vary': 'Origin' };
    const say = (code, error) => new Response(JSON.stringify(error ? { ok: false, error } : { ok: true }), { status: code, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method === 'GET') return status(env);
    if (req.method !== 'POST') return say(405, 'Нужен POST');
    if (!good) return say(403, 'Этот сайт не указан в SITE');
    if (!env.BOT_TOKEN || !env.CHAT_ID) return say(500, 'Скрипт не настроен: нет BOT_TOKEN или CHAT_ID');
    if (+(req.headers.get('Content-Length') || 0) > MAX_PHOTO + 50000) return say(413, 'Слишком большой файл');

    const ip = req.headers.get('CF-Connecting-IP') || 'x';
    const busy = () => say(429, 'Слишком много заявок подряд. Попробуйте через 10 минут');

    let f; try { f = await req.formData(); } catch (e) { return say(400, 'Не удалось прочитать заявку'); }
    if (f.get('site')) return say(200); // скрытое поле заполняют только роботы

    if (f.get('kind') === 'visit') { // посещение: без имени, телефона и IP-адреса
      if (!origin || /bot|crawl|spider|preview|headless/i.test(req.headers.get('User-Agent') || '') || often(came, ip, 12)) return say(200);
      const n = parseInt(f.get('count')) || 1, where = place(req), lang = { ru: 'русский', ky: 'кыргызский', en: 'английский' }[f.get('lang')];
      const text = [`${n > 1 ? 'Снова зашли' : 'Зашли'} на сайт: ${clean(f.get('page'), 40)}`, '', `Устройство: ${clean(f.get('device'), 120)}`, where && `Город примерно: ${where}`, `Пришёл: ${clean(f.get('from'), 80)}`, lang && `Язык: ${lang}`, n > 1 && `Заход номер ${n}`, clock()].filter(x => x || x === '').join('\n');
      for (const chat of list(env.VISIT_CHAT_ID || env.CHAT_ID)) await tg(env, 'sendMessage', { chat_id: chat, text, disable_notification: true }); // без звука, чтобы заявки были заметнее
      return say(200);
    }
    const name = clean(f.get('name'), 60), phone = clean(f.get('phone'), 20), call = f.get('kind') === 'call';
    if (name.length < 2 || !/^\+\d{10,15}$/.test(phone)) return say(400, 'Проверьте имя и телефон');
    if (often(seen, ip, LIMIT)) return busy();

    const price = clean(f.get('price'), 80), url = String(f.get('link') || ''), link = /^https?:\/\/\S+$/.test(url) && url.length < 3000 ? url : ''; // обрезанная ссылка не откроется, поэтому целиком или никак
    const text = clean(f.get('text'), 3500 - link.length);
    const head = [call ? 'Просят перезвонить' : 'Новая заявка на вывеску', '', `Имя: ${name}`, `Телефон: ${phone}`, `WhatsApp: https://wa.me/${phone.slice(1)}`, ...(price ? [`Цена: ${price}`] : []), ...(place(req) ? [`Город примерно: ${place(req)}`] : [])].join('\n');
    const more = [text, link && `Макет: ${link}`].filter(Boolean).join('\n\n');
    let photo = f.get('photo'); if (!(photo && typeof photo === 'object' && photo.type === 'image/png' && photo.size < MAX_PHOTO)) photo = null;

    let sent = false, why = '';
    for (const chat of list(env.CHAT_ID)) {
      let r = null;
      if (photo) for (const [method, field] of [['sendPhoto', 'photo'], ['sendDocument', 'document']]) { // если картинка не подошла, шлём файлом
        const d = new FormData(); d.set('chat_id', chat); d.set('caption', head.slice(0, 1000)); d.set(field, photo, 'eskiz.png');
        r = await tg(env, method, d); if (r.ok) break;
      }
      const alone = !(r && r.ok);
      if (alone || more) {
        const m = await tg(env, 'sendMessage', { chat_id: chat, text: (alone ? [head, more].filter(Boolean).join('\n\n') : more).slice(0, 4000), link_preview_options: { is_disabled: true }, ...(alone ? {} : { reply_parameters: { message_id: r.result.message_id } }) });
        if (alone) r = m;
      }
      if (r.ok) sent = true; else why = r.description || '';
    }
    if (!sent) { console.error('Telegram:', why); return say(502, 'Telegram не принял заявку'); }
    return say(200);
  }
};
