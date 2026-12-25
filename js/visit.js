/* Посещения: с какого устройства и откуда пришёл клиент. Общий файл для главного сайта и конструктора.
   Отправляет одно сообщение в день с одного браузера на каждый из двух сайтов.
   Выключить для всех: в prices.txt строка «Сообщать о посещениях = нет».
   Не считать своё устройство: один раз открыть сайт с ?team в конце адреса, вернуть: ?team=0. */
window.Visit = (() => {
  const ua = navigator.userAgent, get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const ver = re => ((ua.match(re) || [])[1] || '').replace(/_/g, '.');
  const app = () => /Instagram/.test(ua) ? 'внутри Instagram' : /FBAN|FBAV/.test(ua) ? 'внутри Facebook' : /WhatsApp/.test(ua) ? 'внутри WhatsApp' : /Telegram/.test(ua) ? 'внутри Telegram' : /musical_ly|TikTok|BytedanceWebview/.test(ua) ? 'внутри TikTok'
    : /YaBrowser/.test(ua) ? 'Яндекс Браузер' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /EdgA?\//.test(ua) ? 'Edge' : /OPR\/|Opera/.test(ua) ? 'Opera' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'другой браузер';
  async function device() { // модель телефона сообщают только браузеры на Android. iPhone модель не называет
    let kind = '', os = '', model = '';
    if (/iPhone/.test(ua)) { kind = 'iPhone'; os = 'iOS ' + ver(/OS (\d+(?:_\d+)?)/); }
    else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) kind = 'iPad';
    else if (/Android/.test(ua)) { kind = /Mobile/.test(ua) ? 'Телефон' : 'Планшет'; os = 'Android ' + ver(/Android (\d+)/); model = ((ua.match(/Android [\d.]+; ([^;)]+?)(?: Build|\)|;)/) || [])[1] || '').trim(); }
    else { kind = 'Компьютер'; os = /Windows/.test(ua) ? 'Windows' : /Macintosh/.test(ua) ? 'macOS' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : ''; }
    try { const h = await navigator.userAgentData.getHighEntropyValues(['model', 'platformVersion']); if (h.model) model = h.model; const v = parseInt(h.platformVersion); if (/Android/.test(os) && v) os = 'Android ' + v; if (os === 'Windows' && v) os = v >= 13 ? 'Windows 11' : 'Windows 10'; } catch (e) {}
    if (model === 'K') model = ''; // так Chrome прячет модель
    return [kind + (model ? ' ' + model : ''), os.trim(), app()].filter(Boolean).join(', ');
  }
  function source() { // с какой страницы пришли. Запоминаем на время визита, чтобы не потерять при переходе в конструктор
    try { const s = sessionStorage.getItem('ws-from'); if (s) return s; } catch (e) {}
    const q = new URLSearchParams(location.search).get('utm_source') || '', r = document.referrer; let h = ''; try { h = new URL(r).hostname.replace(/^(www|m|l|lm|out)\./, ''); } catch (e) {}
    if (h === location.hostname) h = '';
    const t = (q || h).toLowerCase(), n = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['t.me', 'Telegram'], ['telegram', 'Telegram'], ['whatsapp', 'WhatsApp'], ['wa.me', 'WhatsApp'], ['tiktok', 'TikTok'], ['youtu', 'YouTube'], ['google', 'Google'], ['yandex', 'Яндекс'], ['2gis', '2ГИС']].find(x => t.includes(x[0]));
    const out = n ? n[1] : q || h || (/^внутри/.test(app()) ? app().replace('внутри ', '') : 'прямой заход: ввели адрес, открыли ссылку или QR-код'); try { sessionStorage.setItem('ws-from', out.slice(0, 80)); } catch (e) {}
    return out.slice(0, 80);
  }
  const from = source(), team = new URLSearchParams(location.search).get('team');
  if (team !== null) { const off = team === '0'; put('ws-team', off ? null : '1'); addEventListener('DOMContentLoaded', () => { const d = document.createElement('p'); d.setAttribute('role', 'status'); d.textContent = off ? 'Это устройство снова считается посетителем.' : 'Это устройство отмечено как ваше. О его заходах бот не сообщает.';
    d.style.cssText = 'position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:99;margin:0;padding:14px 20px;border-radius:14px;background:#fff;color:#111;font-weight:600;width:max-content;max-width:calc(100vw - 32px)'; document.body.append(d); setTimeout(() => d.remove(), 7000); }); }
  const info = async () => `Устройство: ${await device()}\nПришёл: ${from}`; // эти строки добавляются к заявке
  let sent = false;
  function start(url, page, lang) { // ждём 4 секунды на открытой вкладке, чтобы не считать случайные открытия
    if (sent || !url || get('ws-team') || navigator.webdriver || navigator.globalPrivacyControl || window.claude || /claude/.test(location.hostname) || /bot|crawl|spider|preview|lighthouse|headless/i.test(ua)) return; sent = true;
    const key = 'ws-seen-' + page, d = new Date(), today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-'); if (get(key) === today) return;
    const go = async () => { if (document.visibilityState !== 'visible') { document.addEventListener('visibilitychange', () => setTimeout(go, 4000), { once: true }); return; }
      const n = (parseInt(get(key + '-n')) || 0) + 1, f = new FormData(); f.set('kind', 'visit'); f.set('page', page); f.set('device', await device()); f.set('from', from); f.set('lang', lang()); f.set('count', n);
      try { const r = await fetch(url, { method: 'POST', body: f, keepalive: true }); if (r.ok) { put(key, today); put(key + '-n', n); } } catch (e) {} };
    setTimeout(go, 4000);
  }
  return { info, start };
})();
