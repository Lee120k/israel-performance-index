// Metric card inside the main site: replaces the old screenshot frame, filters, tenure bars and conclusions.
// Follows the metric selected in the main menu (#choices). Reads `data` and `metricMeta` from data.js.
// Test deep links: ?pm=netanyahu&min=bengvir&from=2008&to=2025&capture=1
(() => {
'use strict';
const $ = id => document.getElementById('ipc-' + id);
const W = 'https://commons.wikimedia.org/wiki/Special:FilePath/';
const COLORS = { up: '#A8362D', down: '#26764D', flat: '#9AA0AD', navy: '#13213C', gold: '#7A6232', band: '#F3EDE1', overlap: '#E2D4B8' };

// Tenures by month. Dates follow the site's existing records and are still pending official verification.
// Fractions: start = year + (month-1)/12, end = year + month/12. end null = ongoing.
const PEOPLE = {
  olmert:   { name: 'אהוד אולמרט', photo: 'Ehud Olmert (a).jpg', office: 'pm' },
  netanyahu:{ name: 'בנימין נתניהו', photo: 'Netanyahu official portrait.jpg', office: 'pm' },
  bennett:  { name: 'נפתלי בנט', photo: 'Naftali Bennett official portrait.jpg', office: 'pm' },
  lapid:    { name: 'יאיר לפיד', photo: 'Yair Lapid (D1237-011).jpg', office: 'pm' },
  dichter:  { name: 'אבי דיכטר', photo: 'Avi dichter.jpg', office: 'min' },
  aharonovitch: { name: 'יצחק אהרונוביץ׳', photo: 'יצחק אהרונוביץ, יו"ר תעש מערכות.jpg', office: 'min' },
  erdan:    { name: 'גלעד ארדן', photo: 'Gilad Erdan (GILADARD).jpg', office: 'min' },
  ohana:    { name: 'אמיר אוחנה', photo: 'Amir Ohana - Official.jpg', office: 'min' },
  barlev:   { name: 'עמר בר־לב', photo: 'Omer Bar-Lev.jpg', office: 'min' },
  bengvir:  { name: 'איתמר בן גביר', photo: 'Itamar Ben Gvir (portrait).jpg', office: 'min' },
  katz:     { name: 'חיים כץ', photo: 'Haim Katz 2023.jpg', office: 'min' },
};
const TENURES = [
  { id: 'olmert31', who: 'olmert', gov: '31', from: [2006, 5], to: [2009, 3] },
  { id: 'net32', who: 'netanyahu', gov: '32–35', from: [2009, 3], to: [2021, 6] },
  { id: 'bennett36', who: 'bennett', gov: '36', from: [2021, 6], to: [2022, 6] },
  { id: 'lapid36', who: 'lapid', gov: '36', from: [2022, 7], to: [2022, 12] },
  { id: 'net37', who: 'netanyahu', gov: '37', from: [2022, 12], to: null },
  { id: 'dichter', who: 'dichter', gov: '31', from: [2006, 5], to: [2009, 4] },
  { id: 'aharonovitch', who: 'aharonovitch', gov: '32–33', from: [2009, 4], to: [2015, 5] },
  { id: 'erdan', who: 'erdan', gov: '34', from: [2015, 5], to: [2020, 5] },
  { id: 'ohana', who: 'ohana', gov: '35', from: [2020, 5], to: [2021, 6] },
  { id: 'barlev', who: 'barlev', gov: '36', from: [2021, 6], to: [2022, 12] },
  // The 1.2025–3.2025 break is counted inside the tenure (founder decision); Haim Katz served during it.
  { id: 'bengvir', who: 'bengvir', gov: '37', from: [2022, 12], to: null, breakAt: [2025, 1, 2025, 3] },
  { id: 'katz', who: 'katz', gov: '37', from: [2025, 1], to: [2025, 3], acting: true },
];
// Timeline bars: top = government / PM segment, bottom = minister. Month dates pending official verification.
const GOV_SEGS = [
  { id: 'g31', label: '31', who: 'olmert', from: [2006, 5], to: [2009, 3] },
  { id: 'g32', label: '32', who: 'netanyahu', from: [2009, 3], to: [2013, 3] },
  { id: 'g33', label: '33', who: 'netanyahu', from: [2013, 3], to: [2015, 5] },
  { id: 'g34', label: '34', who: 'netanyahu', from: [2015, 5], to: [2020, 5] },
  { id: 'g35', label: '35', who: 'netanyahu', from: [2020, 5], to: [2021, 6] },
  { id: 'g36b', label: '36', who: 'bennett', from: [2021, 6], to: [2022, 6] },
  { id: 'g36l', label: '36', who: 'lapid', from: [2022, 7], to: [2022, 12] },
  { id: 'g37', label: '37', who: 'netanyahu', from: [2022, 12], to: null },
];
const MIN_SEGS = () => TENURES.filter(t => PEOPLE[t.who].office === 'min');
const segById = id => GOV_SEGS.find(g => g.id === id) || TENURES.find(t => t.id === id);
const overlap = (p, q) => Math.max(0, Math.min(te(p), te(q)) - Math.max(ts(p.from), ts(q.from)));
const bestMatch = (seg, list) => list.reduce((best, c) => overlap(seg, c) > (best ? overlap(seg, best) : 0) ? c : best, null);
const ROLE = {
  pm: { title: 'ראש הממשלה', text: 'ראש הממשלה עומד בראש הממשלה, מרכז את עבודתה וקובע סדרי עדיפויות, כולל חלוקת התקציב בין המשרדים.' },
  min: { title: 'השר לביטחון פנים / לאומי', text: 'השר לביטחון פנים (מ־12.2022: השר לביטחון לאומי) ממונה על משטרת ישראל ושירות בתי הסוהר, וקובע את מדיניות האכיפה וסדרי העדיפויות שלהן.' },
};
const roleTitle = t => PEOPLE[t.who].office === 'pm' ? 'ראש הממשלה' : (t.from[0] > 2022 || (t.from[0] === 2022 && t.from[1] === 12) ? 'השר לביטחון לאומי' : 'השר לביטחון פנים');

// Per-metric card notes (footer). Homicide: official-source conflicts kept visible.
const NOTES = {
  'קורבנות רצח': {
    source: 'מקור: הלמ״ס ומרכז המחקר והמידע של הכנסת, נתוני משטרה',
    conflictSource: 'מרכז המחקר של הכנסת', conflicts: { 2022: '147', 2024: '282', 2025: '308' },
  },
};

const NOW = (() => { const d = new Date(); return d.getFullYear() + d.getMonth() / 12; })();
const ts = ([y, m]) => y + (m - 1) / 12;
const te = t => t.to ? t.to[0] + t.to[1] / 12 : NOW;
const mmYY = p => p ? `${p[1]}.${p[0]}` : '';
const tenureLabel = t => `${mmYY(t.from)}–${t.to ? mmYY(t.to) : 'היום'}`;
const fmt = n => Number(n).toLocaleString('he-IL', { maximumFractionDigits: 1 });
const pctTxt = p => (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p).toFixed(1) + '%';
const dirOf = (a, b) => b > a ? 'up' : b < a ? 'down' : 'flat';
const dirWord = d => ({ up: 'עלייה', down: 'ירידה', flat: 'ללא שינוי' }[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Mount markup into the existing layout, in place of the old capture unit.
const host = document.querySelector('.layout .ipi-graph-filters') || document.getElementById('ipi-capture-frame');
if (!host) return;
const root = document.createElement('div');
root.id = 'ipi-card-root';
root.innerHTML = `
  <section class="ipc-controls" aria-label="מסננים">
    <div class="ipc-row"><label for="ipc-from">תקופה</label><div class="ipc-pair"><select id="ipc-from"></select><span>עד</span><select id="ipc-to"></select></div></div>
    <div class="ipc-row"><label for="ipc-pm">ראש ממשלה</label><select id="ipc-pm"></select></div>
    <div class="ipc-row"><label for="ipc-min">שר מכהן</label><select id="ipc-min"></select></div>
  </section>
  <article class="ipc-card" id="ipc-card">
    <div class="ipc-brand">מדד הביצועים של ישראל · פשיעה</div>
    <h2 class="ipc-title" id="ipc-title"></h2>
    <div class="ipc-pct" id="ipc-heroPct"></div>
    <p class="ipc-line" id="ipc-heroLine"></p>
    <ul class="ipc-insights" id="ipc-insights" aria-label="מה המספרים אומרים"></ul>
    <div class="ipc-people" id="ipc-people"></div>
    <svg class="ipc-chart" id="ipc-chart" viewBox="0 0 340 212" role="img" aria-label="גרף המדד לאורך זמן"></svg>
    <div class="ipc-legend"><span><i class="up">▲</i> עלייה</span><span><i class="down">▼</i> ירידה</span><span><i class="flat">■</i> ללא שינוי</span></div>
    <footer class="ipc-foot" id="ipc-foot"></footer>
  </article>
  <button type="button" class="ipc-exit" id="ipc-exitCapture">יציאה ממצב צילום</button>
  <section class="ipc-controls" aria-label="מסקנות">
    <button type="button" class="ipc-capture" id="ipc-capture">מצב צילום</button>
    <ol class="ipc-conclusions" id="ipc-conclusions"></ol>
  </section>
  <div class="ipc-role-pop" id="ipc-rolePop" hidden><div class="ipc-role-box"><p id="ipc-roleText"></p><button type="button" id="ipc-roleClose">סגירה</button></div></div>`;
host.parentNode.insertBefore(root, host);
document.body.classList.add('ipi-card-mode');

const params = new URLSearchParams(location.search);
let metricName, meta, unit, obs = [], firstYear, lastYear, years = [];
const state = { from: 2008, to: 2025, pm: '', min: '', order: [], pinned: 'all', capture: false, focus: null };
function setMetric(name) {
  const rows = data.filter(m => m[0] === name && m[2].some(Number.isFinite));
  const metric = rows.sort((a, b) => b[2].filter(Number.isFinite).length - a[2].filter(Number.isFinite).length)[0];
  metricName = name; meta = metricMeta[name] || {}; unit = metric ? metric[3] || '' : '';
  obs = metric ? metric[2].map((v, i) => [metric[1] + i, v]).filter(p => Number.isFinite(p[1])) : [];
  firstYear = obs.length ? obs[0][0] : 2008; lastYear = obs.length ? obs.at(-1)[0] : 2025;
  years = []; for (let y = firstYear; y <= lastYear; y++) years.push(y);
  $('from').innerHTML = years.map(y => `<option>${y}</option>`).join('');
  $('to').innerHTML = years.map(y => `<option>${y}</option>`).join('');
  state.from = firstYear <= 2008 && lastYear >= 2008 ? 2008 : firstYear;
  state.to = lastYear; state.order = []; state.pinned = 'all';
  $('from').value = state.from; $('to').value = state.to;
}
const selectedMetricName = () => {
  const el = document.querySelector('#choices input:checked');
  return el && data[+el.value] ? data[+el.value][0] : 'קורבנות רצח';
};

function peopleIn(office) {
  const seen = new Map();
  for (const t of TENURES) {
    const p = PEOPLE[t.who];
    if (p.office !== office) continue;
    if (ts(t.from) >= state.to + 1 || te(t) <= state.from) continue;
    if (!seen.has(t.who)) seen.set(t.who, p.name);
  }
  return [...seen];
}
function fillPeople() {
  for (const [id, office] of [['pm', 'pm'], ['min', 'min']]) {
    const list = peopleIn(office);
    if (state[id] && !list.some(([k]) => k === state[id])) state[id] = '';
    $(id).innerHTML = `<option value="">ללא בחירה</option>` + list.map(([k, n]) => `<option value="${k}">${esc(n)}</option>`).join('');
    $(id).value = state[id];
  }
}

// Tenure helpers
const selectedTenures = () => TENURES.filter(t => (t.who === state.pm || t.who === state.min) && ts(t.from) < state.to + 1 && te(t) > state.from);
// Full calendar years only: a year with a handover is never attributed to one person.
const fullYears = t => { const out = []; for (let y = Math.ceil(ts(t.from) - 1e-9); y + 1 <= te(t) + 1e-9; y++) out.push(y); return out; };

// Conclusions
function conclusions() {
  const inPeriod = obs.filter(([y]) => y >= state.from && y <= state.to);
  const list = [];
  if (inPeriod.length >= 2) {
    const [a, b] = [inPeriod[0], inPeriod.at(-1)];
    list.push({ key: 'all', label: `כל התקופה ${a[0]}–${b[0]}`, a, b });
  } else list.push({ key: 'all', label: 'כל התקופה', a: null, b: null });
  if (state.focus) {
    const g = segById(state.focus.g), m = segById(state.focus.m);
    const f = { from: g.from, to: g.to };
    const s0 = Math.max(ts(g.from), ts(m.from)), e0 = Math.min(te(g), te(m));
    const fy = []; for (let y = Math.ceil(s0 - 1e-9); y + 1 <= e0 + 1e-9; y++) fy.push(y);
    const pts = inPeriod.filter(([y]) => fy.includes(y));
    const label = `ממשלה ${g.label} (${PEOPLE[g.who].name}) · ${PEOPLE[m.who].name}`;
    list.push(pts.length >= 2 ? { key: 'focus', label, a: pts[0], b: pts.at(-1) } : { key: 'focus', label, a: null, b: null, empty: true });
  }
  const tlist = selectedTenures();
  for (const t of tlist) {
    const fy = new Set(fullYears(t));
    const pts = inPeriod.filter(([y]) => fy.has(y));
    const label = `${PEOPLE[t.who].name}, ממשלה ${t.gov} (${tenureLabel(t)})`;
    list.push(pts.length >= 2 ? { key: t.id, label, a: pts[0], b: pts.at(-1), tenure: t } : { key: t.id, label, a: null, b: null, tenure: t, empty: true });
  }
  for (const c of list) if (!state.order.includes(c.key)) state.order.push(c.key);
  state.order = state.order.filter(k => list.some(c => c.key === k));
  if (!list.some(c => c.key === state.pinned)) state.pinned = 'all';
  return state.order.map(k => list.find(c => c.key === k));
}
const unitPhrase = () => unit === 'קורבנות' ? 'קורבנות בשנה' : unit;
function sentence(c) {
  if (!c.a) return c.empty ? 'אין בכהונה שתי שנים קלנדריות מלאות עם נתונים.' : 'אין מספיק נתונים בתקופה.';
  const d = dirOf(c.a[1], c.b[1]);
  const span = c.key === 'all' ? '' : ` (${c.a[0]}–${c.b[0]})`;
  if (d === 'flat') return `ללא שינוי: ${fmt(c.a[1])} ${unitPhrase()}${span}.`;
  return `${dirWord(d)} מ־${fmt(c.a[1])} ל־${fmt(c.b[1])} ${unitPhrase()}${span}.`;
}
const pctOf = c => c.a && c.a[1] !== 0 ? (c.b[1] / c.a[1] - 1) * 100 : null;

// Render
function render() {
  fillPeople();
  if (!obs.length) { $('title').textContent = metricName; $('heroPct').textContent = ''; $('heroLine').textContent = 'נתונים מתמלאים'; $('insights').innerHTML = ''; $('people').hidden = true; $('chart').innerHTML = ''; $('foot').innerHTML = ''; $('conclusions').innerHTML = ''; return; }
  const list = conclusions();
  const hero = list.find(c => c.key === state.pinned) || list[0];

  // Title with LTR-isolated range
  const range = `${state.from}–${state.to}`;
  $('title').innerHTML = `${esc(metricName)} <bdi dir="ltr" class="ipc-range">${range}</bdi>`;

  const p = pctOf(hero);
  $('heroPct').textContent = p === null ? '—' : pctTxt(p);
  $('heroPct').style.color = hero.a ? COLORS[dirOf(hero.a[1], hero.b[1])] : COLORS.navy;
  $('heroLine').textContent = (hero.key === 'all' ? '' : hero.key === 'focus' ? hero.label + ': ' : hero.label.split(' (')[0] + ': ') + sentence(hero);

  renderInsights();
  renderPeople();
  renderChart(hero);
  renderFoot();
  renderConclusions(list);
}


// Insights: only what a plain year-on-year comparison cannot show. Computed from the full series up to the
// selected end year, never from estimates. Each line is skipped when the data does not support it.
const ONE = { 'קורבנות': 'קורבן אחד', 'תיקים': 'תיק אחד', 'תלונות': 'תלונה אחת', 'מקרים': 'מקרה אחד', 'בקשות': 'בקשה אחת' };
const ordinal = n => ['', 'הראשונה', 'השנייה', 'השלישית', 'הרביעית', 'החמישית', 'השישית', 'השביעית', 'השמינית', 'התשיעית', 'העשירית'][n] || `ה־${n}`;
const countWord = n => ['', 'אחת', 'שתי', 'שלוש', 'ארבע', 'חמש', 'שש', 'שבע', 'שמונה', 'תשע', 'עשר'][n] || String(n);
function insightLines() {
  const s = obs.filter(([y]) => y <= state.to);
  if (s.length < 6) return [];
  const [Y, v] = s.at(-1), first = s[0][0], n = s.length, out = [];
  // 1. Record run: the last k years are the k highest (or lowest) of the whole series.
  const run = hi => { let best = 0; for (let k = 1; k <= Math.floor(n / 2); k++) { const tail = s.slice(n - k).map(p => p[1]), before = s.slice(0, n - k).map(p => p[1]); if (hi ? Math.min(...tail) > Math.max(...before) : Math.max(...tail) < Math.min(...before)) best = k; } return best; };
  const up = run(true), down = run(false);
  if (up >= 2) out.push(`${countWord(up)} השנים האחרונות (${Y - up + 1}–${Y}) הן ${countWord(up)} השנים הגבוהות ביותר מאז ${first}.`);
  else if (down >= 2) out.push(`${countWord(down)} השנים האחרונות (${Y - down + 1}–${Y}) הן ${countWord(down)} השנים הנמוכות ביותר מאז ${first}.`);
  else {
    const rank = s.filter(p => p[1] > v).length + 1, low = s.filter(p => p[1] < v).length + 1;
    if (rank === 1) out.push(`${Y} היא שנת השיא מאז ${first}.`);
    else if (low === 1) out.push(`${Y} היא השנה הנמוכה ביותר מאז ${first}.`);
    else if (rank <= 3) out.push(`${Y} היא השנה ${ordinal(rank)} בגובהה מתוך ${n} שנים (${first}–${Y}).`);
    else if (low <= 3) out.push(`${Y} היא השנה ${ordinal(low)} הנמוכה מתוך ${n} שנים (${first}–${Y}).`);
  }
  // 2. Against the earlier norm: average of the years before the record run (or before the last year).
  const k = Math.max(up, down, 1), base = s.slice(0, n - k), avg = base.reduce((t, p) => t + p[1], 0) / base.length;
  if (avg > 0 && base.length >= 4) {
    const r = v / avg, span = `${base[0][0]}–${base.at(-1)[0]}`;
    if (r >= 1.5) out.push(`פי ${fmt(Math.round(r * 10) / 10)} מהממוצע השנתי בשנים ${span} (${fmt(Math.round(avg))}).`);
    else if (r >= 1.1 || r <= 0.9) out.push(`${r > 1 ? 'גבוה' : 'נמוך'} ב־${fmt(Math.round(Math.abs(r - 1) * 100))}% מהממוצע השנתי בשנים ${span} (${fmt(Math.round(avg))}).`);
    else out.push(`קרוב לממוצע השנתי בשנים ${span} (${fmt(Math.round(avg))}).`);
  }
  // 3. Human scale: how often, for annual counts.
  if (ONE[unit] && v >= 12) {
    const hours = 8760 / v;
    out.push(hours < 24 ? `ב־${Y}: בממוצע ${fmt(v / 365 >= 10 ? Math.round(v / 365) : Math.round(v / 365 * 10) / 10)} ${unit} ביום.` : hours < 72 ? `ב־${Y}: בממוצע ${ONE[unit]} כל ${fmt(Math.round(hours))} שעות.` : `ב־${Y}: בממוצע ${ONE[unit]} כל ${fmt(Math.round(hours / 24))} ימים.`);
  }
  return out;
}
function renderInsights() { $('insights').innerHTML = insightLines().map(l => `<li>${esc(l)}</li>`).join(''); }

function renderPeople() {
  const blocks = [];
  for (const office of ['pm', 'min']) {
    const who = state[office];
    if (!who) continue;
    const ts_ = selectedTenures().filter(t => t.who === who);
    const p = PEOPLE[who];
    blocks.push(`<div class="ipc-person ${office}">
      <button type="button" class="ipc-portrait" data-person="${who}" aria-label="הדגשת הכהונה של ${esc(p.name)}"><img src="${W + encodeURIComponent(p.photo)}?width=160" alt="${esc(p.name)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'ipc-initials',textContent:'${esc((w => w[0][0] + w.at(-1)[0])(p.name.split(' ')))}'}))"></button>
      <div class="ipc-pname">${esc(p.name)}</div>
      ${ts_.map(t => `<button type="button" class="ipc-tenure ${state.pinned === t.id ? 'on' : ''}" data-tenure="${t.id}"><span>${esc(roleTitle(t))}${t.acting ? ' (בפועל)' : ''}</span><span class="ipc-nw">ממשלה <bdi dir="ltr">${t.gov}</bdi> · <bdi dir="ltr">${tenureLabel(t)}</bdi>${t.breakAt ? '<sup>*</sup>' : ''}</span></button>`).join('')}
      <button type="button" class="ipc-role-btn" data-role="${office}">הסבר התפקיד</button>
    </div>`);
  }
  $('people').innerHTML = blocks.join('');
  $('people').hidden = !blocks.length;
}

function niceStep(max) {
  for (const s of [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000, 25000, 50000, 100000, 200000, 250000])
    if (max / s <= 4) return s;
  return Math.pow(10, Math.ceil(Math.log10(max / 4)));
}

function renderChart(hero) {
  const svg = $('chart');
  const a = state.from, b = state.to;
  const pts = obs.filter(([y]) => y >= a && y <= b);
  if (!pts.length) { svg.innerHTML = '<text x="170" y="105" text-anchor="middle" class="ipc-empty">אין נתונים בתקופה</text>'; return; }
  const L = 34, R = 332, T = 34, B = 172;
  const x = t => L + (t - a) / (b + 1 - a) * (R - L);
  const max = Math.max(...pts.map(p => p[1]));
  const step = niceStep(max), top = Math.ceil(max / step) * step || step;
  const y = v => B - v / top * (B - T);
  let s = '';

  // Tenure shading (only when someone is selected): base band, darker where PM and minister overlap.
  const clip = (s0, e0) => [Math.max(s0, a), Math.min(e0, b + 1)];
  const focusSegs = state.focus ? [segById(state.focus.g), segById(state.focus.m)] : null;
  const bands = o => (focusSegs ? focusSegs.filter(t => PEOPLE[t.who].office === o) : selectedTenures().filter(t => PEOPLE[t.who].office === o)).map(t => clip(ts(t.from), te(t))).filter(([s0, e0]) => e0 > s0);
  const pmB = bands('pm'), minB = bands('min');
  for (const [s0, e0] of [...pmB, ...minB]) s += `<rect x="${x(s0)}" y="${T - 8}" width="${x(e0) - x(s0)}" height="${B - T + 8}" fill="${COLORS.band}"/>`;
  for (const [s1, e1] of pmB) for (const [s2, e2] of minB) {
    const s0 = Math.max(s1, s2), e0 = Math.min(e1, e2);
    if (e0 > s0) s += `<rect x="${x(s0)}" y="${T - 8}" width="${x(e0) - x(s0)}" height="${B - T + 8}" fill="${COLORS.overlap}"/>`;
  }

  // Grid and Y ticks
  for (let v = 0; v <= top + 1e-9; v += step) s += `<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" class="ipc-grid"/><text x="${L - 5}" y="${y(v) + 3.5}" text-anchor="end" class="ipc-tick">${fmt(v)}</text>`;
  // X ticks: first and last year always, a few between
  const span = b - a, every = span <= 6 ? 1 : span <= 12 ? 2 : span <= 24 ? 4 : 5;
  const xt = new Set([a, b]); for (let yr = a + every; yr < b - every / 2; yr += every) xt.add(yr);
  for (const yr of xt) s += `<text x="${x(yr + 0.5)}" y="${B + 15}" text-anchor="middle" class="ipc-tick">${yr}</text>`;

  // Ben Gvir break marker (dotted vertical, not a data line)
  const bg = selectedTenures().find(t => t.breakAt);
  if (bg) { const m = bg.breakAt[0] + (bg.breakAt[1] - 1) / 12 + 1 / 12; if (m >= a && m <= b + 1) s += `<line x1="${x(m)}" x2="${x(m)}" y1="${T - 8}" y2="${B}" class="ipc-break"/><text x="${x(m) + 3}" y="${T - 1}" class="ipc-tick">*</text>`; }

  // Segments: connect existing observations, colored by direction only. Gaps are bridged without inventing points.
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]];
    s += `<line x1="${x(p[0] + 0.5)}" y1="${y(p[1])}" x2="${x(q[0] + 0.5)}" y2="${y(q[1])}" stroke="${COLORS[dirOf(p[1], q[1])]}" stroke-width="2.6" stroke-linecap="round"/>`;
  }
  for (const [yr, v] of pts) s += `<circle cx="${x(yr + 0.5)}" cy="${y(v)}" r="2.6" fill="${COLORS.navy}"/>`;

  // Labels: start, end, min, max only; drop overlaps by priority.
  const vals = pts.map(p => p[1]);
  const idx = [[0, 'start'], [pts.length - 1, 'end'], [vals.indexOf(Math.max(...vals)), 'max'], [vals.lastIndexOf(Math.min(...vals)), 'min']];
  const placed = [];
  for (const [i, kind] of idx) {
    if (placed.some(p => p.i === i)) continue;
    const [yr, v] = pts[i];
    const below = kind === 'min' && i !== 0 && i !== pts.length - 1;
    const lx = Math.min(R - 10, Math.max(L + 10, x(yr + 0.5))), ly = below ? y(v) + 14 : y(v) - 7;
    if (placed.some(p => Math.abs(p.x - lx) < 26 && Math.abs(p.y - ly) < 12)) continue;
    placed.push({ i, x: lx, y: ly });
    s += `<text x="${lx}" y="${ly}" text-anchor="middle" class="ipc-val">${fmt(v)}</text>`;
  }
  // Timeline bars: governments above the plot, ministers below the year labels. Click selects both bars.
  const bar = (segs, yTop, kind) => segs.map(g => {
    const [s0, e0] = clip(ts(g.from), te(g)); if (e0 <= s0) return '';
    const on = state.focus && (state.focus.g === g.id || state.focus.m === g.id);
    const w = x(e0) - x(s0), name = PEOPLE[g.who].name.split(' ').at(-1);
    const txt = kind === 'g' ? g.label : name;
    const fits = w > txt.length * 5.6 + 4;
    return `<g class="ipc-seg${on ? ' on' : ''}" data-seg="${g.id}" data-kind="${kind}" role="button" tabindex="0"><title>${kind === 'g' ? 'ממשלה ' + g.label + ' · ' : ''}${PEOPLE[g.who].name} · ${tenureLabel(g)}</title><rect x="${x(s0) + 0.5}" y="${yTop}" width="${Math.max(1, w - 1)}" height="14" rx="2"/>${fits ? `<text x="${(x(s0) + x(e0)) / 2}" y="${yTop + 10.5}" text-anchor="middle">${esc(txt)}</text>` : ''}</g>`;
  }).join('');
  s += bar(GOV_SEGS, 6, 'g') + bar(MIN_SEGS(), B + 22, 'm');
  svg.innerHTML = s;
}

function renderFoot() {
  const n = NOTES[metricName] || {};
  const lines = [];
  lines.push(esc(n.source || ('מקור: ' + (meta.sourceName || (() => { try { return new URL(meta.source).hostname; } catch { return 'לא צוין'; } })()))));
  const missing = []; for (let yr = state.from; yr <= state.to; yr++) if (yr >= firstYear && yr <= lastYear && !obs.some(p => p[0] === yr)) missing.push(yr);
  if (missing.length) lines.push(`אין נתון לשנים: <bdi dir="ltr">${missing.join(', ')}</bdi>. הקו מחבר בין התצפיות הקיימות.`);
  const conf = Object.entries(n.conflicts || {}).filter(([yr]) => +yr >= state.from && +yr <= state.to);
  if (conf.length) lines.push(`ערכים שונים ב${esc(n.conflictSource || 'מקור רשמי נוסף')}: ` + conf.map(([yr, t]) => `${yr} – ${esc(t)}`).join('; ') + '.');
  if (selectedTenures().length) lines.push('כהונה היא הקשר, לא הוכחה לסיבתיות. שנה עם חילופי תפקיד אינה משויכת לאיש. תאריכי הכהונה טעוני אימות.');
  if (selectedTenures().some(t => t.breakAt)) lines.push('* בן גביר התפטר ב־1.2025 וחזר ב־3.2025. ההפסקה נספרת בתוך הכהונה. בתקופה הזו כיהן חיים כץ.');
  $('foot').innerHTML = lines.map(l => `<p>${l}</p>`).join('');
}

function renderConclusions(list) {
  $('conclusions').innerHTML = list.map((c, i) => {
    const p = pctOf(c), d = c.a ? dirOf(c.a[1], c.b[1]) : 'flat';
    return `<li class="${state.pinned === c.key ? 'ipc-pinned' : ''}">
      <div class="ipc-c-main"><strong style="color:${COLORS[d]}">${p === null ? '—' : pctTxt(p)}</strong><span>${esc(c.label)}: ${esc(sentence(c))}</span></div>
      <div class="ipc-c-tools">
        <button type="button" data-move="${i}" data-dir="-1" aria-label="העלאה" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button type="button" data-move="${i}" data-dir="1" aria-label="הורדה" ${i === list.length - 1 ? 'disabled' : ''}>▼</button>
        <button type="button" data-pin="${c.key}" class="ipc-pin" aria-pressed="${state.pinned === c.key}">${state.pinned === c.key ? 'מוצמד' : 'הצמדה'}</button>
      </div></li>`;
  }).join('');
}

// Events
$('from').value = state.from; $('to').value = state.to;
$('from').onchange = () => { state.from = +$('from').value; if (state.from > state.to) { state.to = state.from; $('to').value = state.to; } render(); };
$('to').onchange = () => { state.to = +$('to').value; if (state.to < state.from) { state.from = state.to; $('from').value = state.from; } render(); };
$('chart').addEventListener('click', e => {
  const g = e.target.closest('[data-seg]'); if (!g) return;
  const seg = segById(g.dataset.seg), isGov = g.dataset.kind === 'g';
  if (state.focus && (state.focus.g === seg.id || state.focus.m === seg.id)) { state.focus = null; state.pinned = 'all'; render(); return; }
  const other = isGov ? bestMatch(seg, MIN_SEGS()) : bestMatch(seg, GOV_SEGS);
  const gs = isGov ? seg : other, ms = isGov ? other : seg;
  if (!gs || !ms) return;
  state.focus = { g: gs.id, m: ms.id }; state.pm = gs.who; state.min = ms.who; state.pinned = 'focus'; render();
});
$('pm').onchange = () => { state.focus = null; state.pm = $('pm').value; pinFirst(state.pm); render(); };
$('min').onchange = () => { state.focus = null; state.min = $('min').value; pinFirst(state.min); render(); };
function pinFirst(who) {
  if (!who) { state.pinned = 'all'; return; }
  const t = selectedTenures().filter(t => t.who === who);
  if (t.length) state.pinned = t.at(-1).id;
}
$('people').onclick = e => {
  const tb = e.target.closest('[data-tenure]'), pb = e.target.closest('[data-person]'), rb = e.target.closest('[data-role]');
  if (tb) { state.pinned = state.pinned === tb.dataset.tenure ? 'all' : tb.dataset.tenure; render(); }
  else if (pb) { const t = selectedTenures().filter(t => t.who === pb.dataset.person); const ids = t.map(t => t.id); state.pinned = ids.includes(state.pinned) ? 'all' : (ids.at(-1) || 'all'); render(); }
  else if (rb) { const r = ROLE[rb.dataset.role]; $('roleText').innerHTML = `<strong>${r.title}</strong><br>${r.text}<br><small>כהונה היא הקשר, לא הוכחה לסיבתיות.</small>`; $('rolePop').hidden = false; }
};
$('roleClose').onclick = () => { $('rolePop').hidden = true; };
$('conclusions').onclick = e => {
  const mv = e.target.closest('[data-move]'), pn = e.target.closest('[data-pin]');
  if (mv) { const i = +mv.dataset.move, j = i + +mv.dataset.dir; [state.order[i], state.order[j]] = [state.order[j], state.order[i]]; render(); }
  if (pn) { state.pinned = pn.dataset.pin; render(); }
};
function setCapture(on) {
  state.capture = on;
  document.body.classList.toggle('ipi-capture', on);
  document.querySelectorAll('.ipc-off').forEach(e => e.classList.remove('ipc-off'));
  document.querySelectorAll('.ipc-keep').forEach(e => e.classList.remove('ipc-keep'));
  if (on) for (let n = root; n.parentElement && n !== document.body; n = n.parentElement) {
    for (const sib of n.parentElement.children) if (sib !== n && sib.tagName !== 'SCRIPT') sib.classList.add('ipc-off');
    if (n !== root) n.classList.add('ipc-keep');
  }
  if (on) window.scrollTo(0, 0); else root.scrollIntoView();
}
$('capture').onclick = () => setCapture(true);
$('exitCapture').onclick = () => setCapture(false);
// Follow the main metric menu.
document.getElementById('choices')?.addEventListener('change', () => { setMetric(selectedMetricName()); render(); });

setMetric(selectedMetricName());
for (const k of ['from', 'to']) if (params.get(k) && years.includes(+params.get(k))) state[k] = +params.get(k);
$('from').value = state.from; $('to').value = state.to;
fillPeople();
for (const k of ['pm', 'min']) if (params.get(k) && PEOPLE[params.get(k)]?.office === k) { state[k] = params.get(k); pinFirst(state[k]); }
render();
if (params.get('capture') === '1') setCapture(true);
})();
