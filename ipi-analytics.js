/*!
 * IPI חדשות — analytics, consent and behaviour tracking layer.
 * One file, loaded synchronously in <head> on every page, BEFORE anything else.
 *
 * What it does
 *  1. Google Consent Mode v2 defaults (everything non-essential = denied).
 *  2. Hebrew consent banner: accept / reject / customise, re-openable to withdraw.
 *  3. Loads Google Tag Manager ONCE (GA4 + Microsoft Clarity live inside GTM).
 *     Production hosts load the live container; every other host loads the
 *     GTM "Development" environment if configured, otherwise nothing.
 *  4. Pushes the IPI custom events to dataLayer (see ANALYTICS-TRACKING.md).
 *  5. Never sends personal data: every string goes through scrub(), form events
 *     carry form_type only, and form contents are masked for Clarity.
 *
 * No API keys or secrets live here. GTM / GA4 / Clarity IDs are public by design.
 */
(function (w, d) {
  'use strict';
  if (w.IPIAnalytics) return; // prevent duplicate tracking if included twice

  // ---------------------------------------------------------------- config
  var CONFIG = {
    // Hostnames that count as production. Add the real domain when it exists.
    productionHosts: [],
    // GTM web container (public ID). Fill in after the container is created.
    gtmId: '',
    // Optional GTM environment for non-production hosts (Admin > Environments).
    // Leave empty to load no tags at all outside production.
    gtmDevAuth: '',
    gtmDevPreview: '',
    consentKey: 'ipi_consent_v1',
    consentVersion: 1,
    wpm: 200,                 // Hebrew reading speed used for reading_time
    idleMs: 30000             // no input for 30s = not actively reading
  };
  if (w.IPI_ANALYTICS_CONFIG) for (var k in w.IPI_ANALYTICS_CONFIG) CONFIG[k] = w.IPI_ANALYTICS_CONFIG[k];

  var host = location.hostname;
  var ENV = CONFIG.productionHosts.indexOf(host) > -1 ? 'production'
          : (/^(localhost|127\.0\.0\.1|)$/.test(host) || location.protocol === 'file:') ? 'local'
          : 'preview';

  // ---------------------------------------------------------------- dataLayer + consent defaults
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  w.gtag = w.gtag || gtag;

  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    personalization_storage: 'denied',
    wait_for_update: 500
  });
  gtag('set', 'ads_data_redaction', true);
  gtag('set', 'url_passthrough', false);

  // ---------------------------------------------------------------- privacy helpers
  var EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/g;
  var PHONE = /(\+?972[-\s]?|0)(\d[-\s]?){8,9}/g;
  var LONGNUM = /\d{7,}/g; // ID numbers, card numbers, account numbers
  function scrub(v) {
    if (typeof v !== 'string') return v;
    return v.replace(EMAIL, '[email]').replace(PHONE, '[phone]').replace(LONGNUM, '[number]').slice(0, 100);
  }
  function cleanUrl(u) {
    // strip query values that could carry PII; keep utm_* and click ids
    try {
      var url = new URL(u, location.href), keep = /^(utm_|gclid|fbclid|msclkid)/;
      var out = new URLSearchParams();
      url.searchParams.forEach(function (val, key) { if (keep.test(key)) out.set(key, scrub(val)); });
      var qs = out.toString();
      return url.origin + url.pathname + (qs ? '?' + qs : '') + url.hash;
    } catch (e) { return ''; }
  }

  // ---------------------------------------------------------------- context params
  var ss = (function () { try { return w.sessionStorage; } catch (e) { return null; } })();
  var ls = (function () { try { return w.localStorage; } catch (e) { return null; } })();
  function sget(key) { return ss ? ss.getItem(key) : null; }
  function sset(key, val) { if (ss) ss.setItem(key, val); }

  function deviceType() {
    var ua = navigator.userAgent;
    if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return 'tablet';
    if (/Mobi|iPhone|Android/i.test(ua) || w.innerWidth < 700) return 'mobile';
    return 'desktop';
  }
  function trafficSource() {
    var p = new URLSearchParams(location.search);
    if (p.get('utm_source')) return scrub(p.get('utm_source') + ' / ' + (p.get('utm_medium') || '(none)'));
    if (p.get('gclid')) return 'google / cpc';
    if (p.get('fbclid')) return 'facebook / referral';
    if (!d.referrer) return '(direct) / (none)';
    try {
      var r = new URL(d.referrer).hostname.replace(/^www\./, '');
      if (r === host.replace(/^www\./, '')) return null; // internal
      if (/google\.|bing\.|duckduckgo\.|yahoo\.|yandex\./.test(r)) return r.split('.')[0] + ' / organic';
      if (/facebook|instagram|t\.co|twitter|x\.com|linkedin|whatsapp|telegram|tiktok/.test(r)) return r + ' / social';
      return r + ' / referral';
    } catch (e) { return '(direct) / (none)'; }
  }
  if (!sget('ipi_landing')) sset('ipi_landing', location.pathname + location.hash);
  if (!sget('ipi_source')) sset('ipi_source', trafficSource() || '(direct) / (none)');

  function base() {
    return {
      traffic_source: sget('ipi_source'),
      landing_page: sget('ipi_landing'),
      device_type: deviceType(),
      site_environment: ENV
    };
  }

  // ---------------------------------------------------------------- track()
  var sent = {}; // once-per-page-view guard: key -> true
  function track(event, params, onceKey) {
    if (onceKey) { if (sent[onceKey]) return false; sent[onceKey] = true; }
    var payload = base(), p = params || {};
    for (var key in p) if (p[key] !== undefined && p[key] !== null && p[key] !== '') payload[key] = scrub(p[key]);
    payload.event = event;
    w.dataLayer.push(payload);
    if (ENV !== 'production' && w.console && /[?&]ipi_debug=1/.test(location.search + location.hash)) console.info('[IPI]', event, payload);
    return true;
  }

  // ---------------------------------------------------------------- GTM loader (once)
  function loadGTM() {
    if (w.__ipiGtmLoaded || !CONFIG.gtmId) return;
    var envQs = '';
    if (ENV !== 'production') {
      if (!CONFIG.gtmDevAuth) return; // no dev environment configured: keep preview hosts silent
      envQs = '&gtm_auth=' + CONFIG.gtmDevAuth + '&gtm_preview=' + CONFIG.gtmDevPreview + '&gtm_cookies_win=x';
    }
    w.__ipiGtmLoaded = true;
    w.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js', site_environment: ENV });
    var s = d.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=' + CONFIG.gtmId + envQs;
    d.head.appendChild(s);
  }

  // ---------------------------------------------------------------- consent store + banner
  function readConsent() {
    try { var c = JSON.parse(ls && ls.getItem(CONFIG.consentKey)); return c && c.v === CONFIG.consentVersion ? c : null; }
    catch (e) { return null; }
  }
  function applyConsent(c, isUpdate) {
    var a = c.analytics ? 'granted' : 'denied', m = c.marketing ? 'granted' : 'denied';
    gtag('consent', 'update', { analytics_storage: a, ad_storage: m, ad_user_data: m, ad_personalization: m });
    // Clarity reads its own consent signal; the GTM Clarity tag also only fires with analytics consent.
    if (typeof w.clarity === 'function') {
      w.clarity('consentv2', { ad_Storage: m, analytics_Storage: a });
      if (!c.analytics) w.clarity('consent', false); // erase Clarity cookies on withdrawal
    }
    w.dataLayer.push({ event: 'ipi_consent_update', consent_analytics: a, consent_marketing: m, consent_is_update: !!isUpdate });
  }
  function saveConsent(analytics, marketing) {
    var had = !!readConsent();
    var c = { v: CONFIG.consentVersion, analytics: !!analytics, marketing: !!marketing, at: new Date().toISOString() };
    try { ls && ls.setItem(CONFIG.consentKey, JSON.stringify(c)); } catch (e) {}
    applyConsent(c, had);
    closeBanner();
  }

  var CSS = '#ipi-consent{position:fixed;inset:auto 0 0 0;z-index:2147483000;background:#10263e;color:#fff;border-top:4px solid #bf9854;font:16px/1.5 Arial,sans-serif;direction:rtl;box-shadow:0 -6px 24px rgba(0,0,0,.25)}' +
    '#ipi-consent .in{width:min(1100px,92%);margin:auto;padding:18px 0;display:flex;gap:18px;align-items:center;flex-wrap:wrap}' +
    '#ipi-consent p{margin:0;flex:1 1 420px}#ipi-consent a{color:#e5c688}' +
    '#ipi-consent .btns{display:flex;gap:10px;flex-wrap:wrap}' +
    '#ipi-consent button{font:inherit;font-size:15px;border-radius:6px;padding:9px 16px;cursor:pointer;border:1px solid #e5c688;background:transparent;color:#fff}' +
    '#ipi-consent button.pri{background:#e5c688;color:#10263e;font-weight:bold}' +
    '#ipi-consent fieldset{border:0;margin:0;padding:0;flex-basis:100%;display:grid;gap:10px}' +
    '#ipi-consent label{display:flex;gap:10px;align-items:flex-start}#ipi-consent small{display:block;color:#c9d6e0}' +
    '.ipi-privacy-link{position:fixed;bottom:10px;left:10px;z-index:2147482999;font:13px Arial,sans-serif;background:#fff;color:#10263e;border:1px solid #bdcbd5;border-radius:16px;padding:4px 12px;cursor:pointer;opacity:.85}' +
    '@media print{#ipi-consent,.ipi-privacy-link{display:none!important}}';

  function el(tag, attrs, html) { var e = d.createElement(tag); for (var a in attrs || {}) e.setAttribute(a, attrs[a]); if (html) e.innerHTML = html; return e; }

  function openBanner(customise) {
    closeBanner();
    var c = readConsent() || { analytics: false, marketing: false };
    var box = el('div', { id: 'ipi-consent', role: 'dialog', 'aria-live': 'polite', 'aria-label': 'הגדרות פרטיות ועוגיות', 'data-clarity-mask': 'true' });
    box.innerHTML = '<div class="in">' +
      '<p>אנחנו משתמשים בעוגיות הכרחיות כדי שהאתר יפעל. בהסכמתך נשתמש גם בעוגיות מדידה כדי להבין אילו כתבות נקראות ואיך לשפר את האתר. איננו שולחים לכלי המדידה שמות, כתובות דוא״ל, מספרי טלפון או תוכן שנשלח בטפסים.</p>' +
      '<div class="btns"><button type="button" class="pri" data-c="all">אישור הכול</button>' +
      '<button type="button" data-c="none">דחייה</button>' +
      '<button type="button" data-c="custom" aria-expanded="false">התאמה אישית</button></div>' +
      '<fieldset hidden><legend class="ipi-sr">בחירת סוגי עוגיות</legend>' +
      '<label><input type="checkbox" checked disabled> <span>הכרחיות<small>נדרשות להפעלת האתר ולשמירת הבחירה שלך. תמיד פעילות.</small></span></label>' +
      '<label><input type="checkbox" name="analytics"' + (c.analytics ? ' checked' : '') + '> <span>מדידה וניתוח<small>Google Analytics ו-Microsoft Clarity: סטטיסטיקה אנונימית, מפות חום והקלטות מסך שבהן כל שדות הטפסים מוסתרים.</small></span></label>' +
      '<label><input type="checkbox" name="marketing"' + (c.marketing ? ' checked' : '') + '> <span>שיווק<small>מדידת קמפיינים ופרסום. כבוי כברירת מחדל.</small></span></label>' +
      '<div class="btns"><button type="button" class="pri" data-c="save">שמירת הבחירה</button></div></fieldset></div>';
    d.body.appendChild(box);
    var fs = box.querySelector('fieldset');
    if (customise) { fs.hidden = false; box.querySelector('[data-c=custom]').setAttribute('aria-expanded', 'true'); }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-c]'); if (!b) return;
      var c2 = b.getAttribute('data-c');
      if (c2 === 'all') saveConsent(true, true);
      else if (c2 === 'none') saveConsent(false, false);
      else if (c2 === 'custom') { fs.hidden = !fs.hidden; b.setAttribute('aria-expanded', String(!fs.hidden)); }
      else if (c2 === 'save') saveConsent(box.querySelector('[name=analytics]').checked, box.querySelector('[name=marketing]').checked);
    });
    box.querySelector('button').focus({ preventScroll: true });
  }
  function closeBanner() { var b = d.getElementById('ipi-consent'); if (b) b.remove(); }

  function mountPrivacyUi() {
    var st = el('style'); st.textContent = CSS + '.ipi-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}'; d.head.appendChild(st);
    // Persistent way to change or withdraw consent.
    var link = el('button', { type: 'button', class: 'ipi-privacy-link', 'aria-label': 'שינוי או ביטול הסכמה לעוגיות' });
    link.textContent = 'הגדרות פרטיות';
    link.onclick = function () { openBanner(true); };
    d.body.appendChild(link);
    d.addEventListener('click', function (e) { if (e.target.closest('[data-ipi-consent-open]')) { e.preventDefault(); openBanner(true); } });
    if (!sget('ipi_entered')) openWelcome();
    else if (!readConsent()) openBanner(false);
  }

  // ---------------------------------------------------------------- welcome gate (once per visit)
  // Explains what the site is; a human click is needed to enter. The click is the
  // "real visitor" signal (site_enter). On a first visit it also carries the consent choice.
  var WCSS = '#ipi-welcome{position:fixed;inset:0;z-index:2147483001;background:rgba(9,24,40,.72);display:grid;place-items:center;padding:16px;direction:rtl;font:17px/1.6 Arial,sans-serif}' +
    '#ipi-welcome .box{background:#fff;color:#10263e;max-width:560px;width:100%;border-top:5px solid #bf9854;border-radius:12px;padding:clamp(22px,5vw,40px);box-shadow:0 20px 60px rgba(0,0,0,.35);max-height:92vh;overflow:auto}' +
    '#ipi-welcome .brand{font-weight:bold;color:#176664;font-size:15px;letter-spacing:.02em}#ipi-welcome .brand b{color:#bf9854;font-size:20px;margin-left:6px}' +
    '#ipi-welcome h2{font-size:clamp(26px,4.4vw,34px);line-height:1.15;margin:10px 0 14px;letter-spacing:-.02em}' +
    '#ipi-welcome p{margin:0 0 12px;color:#30485d}#ipi-welcome ul{margin:0 0 18px;padding:0 20px 0 0;color:#30485d}#ipi-welcome li{margin:4px 0}' +
    '#ipi-welcome .go{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px}' +
    '#ipi-welcome button{font:inherit;font-size:16px;border-radius:7px;padding:11px 20px;cursor:pointer;border:1px solid #10263e;background:#fff;color:#10263e}' +
    '#ipi-welcome button.pri{background:#10263e;color:#fff;font-weight:bold}' +
    '#ipi-welcome .fine{font-size:13.5px;color:#5b6f80;margin-top:14px}#ipi-welcome .fine a{color:#115780;cursor:pointer;text-decoration:underline}' +
    '@media print{#ipi-welcome{display:none!important}}';
  function openWelcome() {
    var first = !readConsent(), shownAt = Date.now();
    var st = el('style'); st.textContent = WCSS; d.head.appendChild(st);
    var w2 = el('div', { id: 'ipi-welcome', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'ipi-welcome-h' });
    w2.innerHTML = '<div class="box">' +
      '<div class="brand"><b>IPI</b>חדשות · מדד הביצועים של ישראל</div>' +
      '<h2 id="ipi-welcome-h">מה באמת המצב שלנו בישראל?</h2>' +
      '<p>לכל התפתחות במדינה יש מי שאחראי עליה בהנהגה, ויש נתונים שמראים מה באמת קרה. IPI חדשות מחבר בין השניים, ואת המסקנה משאיר לכם.</p>' +
      '<ul><li>בלי רעש צהוב: נתונים רשמיים, וכל מספר מוביל למקור שלו.</li><li>מי היה אחראי ומתי: ממשלות ושרים לצד הנתונים של תקופתם.</li><li>מאגר פתוח לכל אזרח, עיתונאי וחוקר, לשיחה ציבורית מבוססת.</li></ul>' +
      (first
        ? '<div class="go"><button type="button" class="pri" data-w="accept">כניסה לאתר</button><button type="button" data-w="reject">כניסה בלי עוגיות מדידה</button></div>' +
          '<p class="fine">"כניסה לאתר" מאשרת עוגיות מדידה אנונימיות (Google Analytics ו-Microsoft Clarity) שעוזרות לנו להבין מה נקרא. איננו אוספים שמות, טלפונים או תוכן טפסים. <a data-w="custom" tabindex="0">התאמה אישית</a> · אפשר לשנות בכל עת דרך "הגדרות פרטיות".</p>'
        : '<div class="go"><button type="button" class="pri" data-w="enter">כניסה לאתר</button></div>') +
      '</div>';
    d.body.appendChild(w2);
    var prevOverflow = d.documentElement.style.overflow; d.documentElement.style.overflow = 'hidden';
    function enter(choice) {
      sset('ipi_entered', '1');
      w2.remove(); d.documentElement.style.overflow = prevOverflow;
      if (choice === 'accept') saveConsent(true, false);
      else if (choice === 'reject') saveConsent(false, false);
      track('site_enter', { is_first_visit: first ? 'yes' : 'no', time_to_enter: Math.round((Date.now() - shownAt) / 1000), page_type: pageType() }, 'enter');
      if (choice === 'custom') openBanner(true);
    }
    w2.addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (b) enter(b.getAttribute('data-w')); });
    w2.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('a[data-w]')) enter('custom'); });
    w2.querySelector('button').focus({ preventScroll: true });
  }

  var stored = readConsent();
  if (stored) applyConsent(stored, false);
  loadGTM(); // tags inside GTM respect consent (GA4 consent mode, Clarity gated on analytics_storage)

  // ---------------------------------------------------------------- masking for session recordings
  function maskSensitive(root) {
    (root || d).querySelectorAll('form, input, textarea, select, [contenteditable], [data-ipi-form], [data-ipi-sensitive]').forEach(function (n) {
      n.setAttribute('data-clarity-mask', 'true');
    });
  }
  function recordingAllowed() {
    // Journalist submission pages / sections are never recorded.
    return !d.querySelector('[data-ipi-form="journalist"], [data-ipi-no-recording]');
  }

  // ---------------------------------------------------------------- article tracking
  function articleMeta(a) {
    var words = (a.innerText || a.textContent || '').trim().split(/\s+/).length;
    var h1 = a.querySelector('h1');
    return {
      article_id: a.getAttribute('data-article-id') || a.getAttribute('data-slug'),
      article_title: h1 ? h1.textContent.trim() : d.title,
      article_category: a.getAttribute('data-topic') || a.getAttribute('data-category'),
      author_id: a.getAttribute('data-author-id') || undefined,          // only if the editor set one
      publication_date: a.getAttribute('data-published') || undefined,  // never invented
      content_type: a.getAttribute('data-content-type') || (a.hasAttribute('data-breaking') ? 'breaking_news' : 'article'),
      reading_time: Math.max(1, Math.round(words / CONFIG.wpm)) // minutes
    };
  }

  var current = null; // {el, meta, active, lastInput, tick, maxDepth}
  function visibleArticle() {
    var list = d.querySelectorAll('article[data-slug], article[data-article-id]');
    for (var i = 0; i < list.length; i++) if (!list[i].hidden && list[i].offsetParent !== null) return list[i];
    return null;
  }
  function stopArticle() { if (current) { clearInterval(current.tick); current = null; } }
  function startArticle() {
    var a = visibleArticle();
    if (current && current.el === a) return;
    stopArticle();
    if (!a) return;
    sent = {}; // new virtual page view
    var meta = articleMeta(a);
    current = { el: a, meta: meta, active: 0, lastInput: Date.now(), maxDepth: 0, started: false };
    track('article_view', meta, 'view:' + meta.article_id);
    current.tick = setInterval(function () {
      if (!current || d.hidden || Date.now() - current.lastInput > CONFIG.idleMs) return;
      current.active += 1;
      if (!current.started && current.active >= 5) { current.started = true; track('article_start', withTime(), 'start:' + meta.article_id); }
      checkComplete();
    }, 1000);
    onScroll();
  }
  function withTime(extra) {
    var o = {}, m = current.meta;
    for (var k in m) o[k] = m[k];
    o.active_reading_time = current.active; // seconds
    o.scroll_depth = current.maxDepth;
    for (var e in extra || {}) o[e] = extra[e];
    return o;
  }
  function onScroll() {
    if (!current) return;
    var r = current.el.getBoundingClientRect();
    var seen = Math.min(r.height, Math.max(0, w.innerHeight - r.top));
    var pct = r.height ? Math.round(seen / r.height * 100) : 100;
    if (pct <= current.maxDepth) return;
    current.maxDepth = pct;
    [25, 50, 75, 100].forEach(function (t) {
      if (pct >= t) track('article_read_' + t, withTime({ scroll_depth: t }), 'read' + t + ':' + current.meta.article_id);
    });
    if (!current.started && pct >= 25) { current.started = true; track('article_start', withTime(), 'start:' + current.meta.article_id); }
    checkComplete();
  }
  function checkComplete() {
    // complete = reached the end AND spent at least 40% of the estimated reading time actively reading
    if (current && current.maxDepth >= 100 && current.active >= current.meta.reading_time * 60 * 0.4)
      track('article_complete', withTime(), 'complete:' + current.meta.article_id);
  }
  ['scroll', 'keydown', 'pointerdown', 'pointermove', 'touchstart', 'wheel'].forEach(function (t) {
    w.addEventListener(t, function () { if (current) current.lastInput = Date.now(); if (t === 'scroll') onScroll(); }, { passive: true });
  });
  w.addEventListener('beforeprint', function () {
    if (current) track('article_print', withTime(), 'print:' + current.meta.article_id);
  });

  // ---------------------------------------------------------------- click tracking
  function isExternal(a) { try { return new URL(a.href, location.href).hostname !== host; } catch (e) { return false; } }
  d.addEventListener('click', function (e) {
    var t = e.target.closest('a, button, [data-ipi-click]');
    if (!t) return;
    var art = current ? current.meta : {};
    var label = scrub((t.getAttribute('aria-label') || t.textContent || '').trim());

    var share = t.closest('[data-ipi-share]');
    if (share) { track('article_share', merge(art, { share_method: share.getAttribute('data-ipi-share') || 'link', active_reading_time: current && current.active })); return; }

    var br = t.closest('[data-ipi-breaking]');
    if (br) { track('breaking_news_click', { article_id: br.getAttribute('data-ipi-breaking'), article_title: label, content_type: 'breaking_news' }); }

    var rel = t.closest('[data-ipi-related]');
    if (rel || (current && t.tagName === 'A' && /#[\w-]+$/.test(t.getAttribute('href') || '') && t.closest('article') && !/#articles$/.test(t.getAttribute('href')))) {
      track('related_article_click', merge(art, { link_url: cleanUrl(t.href), link_text: label, related_article_id: rel ? rel.getAttribute('data-ipi-related') : (t.getAttribute('href') || '').split('#')[1] }));
      return;
    }

    if (t.tagName === 'A' && (t.closest('[data-ipi-source]') || (isExternal(t) && t.closest('article, main, footer')))) {
      track('source_click', merge(art, { link_url: cleanUrl(t.href), link_domain: safeHost(t.href), link_text: label }));
      return;
    }

    var authorLink = t.closest('[data-ipi-author]');
    if (authorLink) return; // author_view fires on the author page/section itself

    var dashLink = t.tagName === 'A' && !isExternal(t) && /(\/|\/index\.html)$/.test(new URL(t.href, location.href).pathname);
    if (t.closest('[data-ipi-dashboard]') || dashLink) {
      track('dashboard_click', { link_url: cleanUrl(t.href || location.href), link_text: label, click_area: t.closest('[data-ipi-dashboard]') ? t.closest('[data-ipi-dashboard]').getAttribute('data-ipi-dashboard') : 'navigation' });
    }
  }, true);
  function merge(a, b) { var o = {}; for (var k in a) o[k] = a[k]; for (var j in b) o[j] = b[j]; return o; }
  function safeHost(u) { try { return new URL(u).hostname; } catch (e) { return ''; } }

  // Dashboard interactions on the index page (metric, PM, minister, period filters).
  function bindDashboard() {
    var root = d.querySelector('[data-ipi-dashboard-root]');
    if (!root) return;
    root.addEventListener('change', function (e) {
      var c = e.target; if (!c.matches('select, input')) return;
      track('dashboard_click', { click_area: 'filter', link_text: scrub(c.getAttribute('aria-label') || c.name || c.id || 'filter') });
    });
    root.addEventListener('click', function (e) {
      var c = e.target.closest('button, [role=button], [data-person], [data-gov]'); if (!c || c.closest('a')) return;
      track('dashboard_click', { click_area: 'control', link_text: scrub((c.getAttribute('aria-label') || c.textContent || '').trim()) });
    });
  }

  // ---------------------------------------------------------------- category, search, author, breaking views
  function bindListing() {
    d.querySelectorAll('[data-ipi-category-filter]').forEach(function (s) {
      s.addEventListener('change', function () { if (s.value) track('category_view', { article_category: s.value, view_type: 'filter' }); });
    });
    d.querySelectorAll('[data-ipi-search]').forEach(function (inp) {
      var timer;
      inp.addEventListener('input', function () {
        clearTimeout(timer);
        timer = setTimeout(function () {
          var q = inp.value.trim(); if (q.length < 2) return;
          var scope = inp.getAttribute('data-ipi-search-results');
          var count = scope ? d.querySelectorAll(scope).length : undefined;
          track('internal_search', { search_term: q.toLowerCase(), results_count: count });
        }, 1200);
      });
    });
    var cat = d.querySelector('[data-ipi-category-page]');
    if (cat) track('category_view', { article_category: cat.getAttribute('data-ipi-category-page'), view_type: 'page' }, 'cat');
    var au = d.querySelector('[data-ipi-author-page]');
    if (au) track('author_view', { author_id: au.getAttribute('data-ipi-author-page') }, 'author');
    if ('IntersectionObserver' in w) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = en.target.getAttribute('data-ipi-breaking');
          track('breaking_news_view', { article_id: id, article_title: (en.target.textContent || '').trim().slice(0, 100), content_type: 'breaking_news' }, 'bnv:' + id);
          io.unobserve(en.target);
        });
      }, { threshold: 0.5 });
      d.querySelectorAll('[data-ipi-breaking]').forEach(function (n) { io.observe(n); });
    }
  }

  // ---------------------------------------------------------------- forms (investor / contact / journalist)
  // Contract: <form data-ipi-form="investor|contact|journalist">. Field values are NEVER read.
  // Success/error are only recorded when the delivery code reports the backend answer:
  //   IPIAnalytics.formResult(form, true|false, 'http_502')   or   IPIAnalytics.deliver(form, fetchPromise)
  var FORM_EVENTS = {
    investor:   { open: 'investor_form_open', start: 'investor_form_start', submit: 'investor_form_submit', ok: 'investor_form_success', err: 'investor_form_error' },
    contact:    { open: null, start: null, submit: null, ok: 'contact_form_success', err: null },
    journalist: { open: null, start: 'journalist_submission_start', submit: null, ok: 'journalist_submission_success', err: 'journalist_submission_error' }
  };
  function formType(f) { return f && f.getAttribute('data-ipi-form'); }
  function bindForms() {
    d.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-ipi-form-open]'); if (!b) return;
      var type = b.getAttribute('data-ipi-form-open'), ev = FORM_EVENTS[type];
      if (ev && ev.open) track(ev.open, { form_type: type, page_type: pageType() }, 'open:' + type);
    });
    d.addEventListener('focusin', function (e) {
      var f = e.target.closest && e.target.closest('[data-ipi-form]'); if (!f) return;
      var type = formType(f), ev = FORM_EVENTS[type];
      if (ev && ev.open && f.offsetParent !== null) track(ev.open, { form_type: type }, 'open:' + type);
      if (ev && ev.start) track(ev.start, { form_type: type }, 'start:' + type);
    });
    d.addEventListener('submit', function (e) {
      var f = e.target.closest && e.target.closest('[data-ipi-form]'); if (!f) return;
      var type = formType(f), ev = FORM_EVENTS[type];
      if (ev && ev.submit) track(ev.submit, { form_type: type });
    }, true);
  }
  function formResult(f, ok, reason) {
    var type = typeof f === 'string' ? f : formType(f), ev = FORM_EVENTS[type];
    if (!ev) return;
    var name = ok ? ev.ok : ev.err;
    if (name) track(name, { form_type: type, error_type: ok ? undefined : scrub(String(reason || 'unknown')).slice(0, 40) });
  }
  function deliver(f, promise) {
    // Wrap the existing n8n fetch: success only when the backend answers 2xx (and {ok:false} is not returned).
    return Promise.resolve(promise).then(function (res) {
      if (res && typeof res.ok === 'boolean' && !res.ok) { formResult(f, false, 'http_' + res.status); return res; }
      if (res && typeof res.clone === 'function') {
        return res.clone().json().then(function (j) { formResult(f, !(j && j.ok === false), j && j.ok === false ? 'backend_rejected' : null); return res; },
                                       function () { formResult(f, true); return res; });
      }
      formResult(f, true); return res;
    }, function (err) { formResult(f, false, 'network'); throw err; });
  }

  function pageType() {
    if (current) return 'article';
    var p = location.pathname;
    if (/methodology/.test(p)) return 'methodology';
    if (/articles/.test(p)) return 'article_list';
    return 'home';
  }

  // ---------------------------------------------------------------- boot
  function boot() {
    mountPrivacyUi();
    maskSensitive();
    w.dataLayer.push({ event: 'ipi_page_context', page_type: pageType(), recording_allowed: recordingAllowed(), site_environment: ENV });
    bindListing(); bindForms(); bindDashboard();
    startArticle();
    w.addEventListener('hashchange', function () { setTimeout(function () { startArticle(); w.dataLayer.push({ event: 'ipi_virtual_page_view', page_type: pageType(), page_location: cleanUrl(location.href), page_title: d.title }); }, 0); });
    if ('MutationObserver' in w) new MutationObserver(function (m) { m.forEach(function (r) { r.addedNodes.forEach(function (n) { if (n.nodeType === 1) maskSensitive(n.parentNode || n); }); }); })
      .observe(d.body, { childList: true, subtree: true });
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();

  w.IPIAnalytics = {
    env: ENV, config: CONFIG, track: track, scrub: scrub,
    formResult: formResult, deliver: deliver,
    openConsent: function () { openBanner(true); },
    openWelcome: openWelcome,
    consent: readConsent
  };
})(window, document);
