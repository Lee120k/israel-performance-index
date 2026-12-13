// Metric card: one shareable 390×700 screenshot per metric. Reads `data` and `metricMeta` from data.js.
// URL: card.html?m=<metric name>. Default: national homicide victims.
(() => {
'use strict';
const $ = id => document.getElementById(id);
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

// Metric selection
const params = new URLSearchParams(location.search);
const metricName = params.get('m') || 'קורבנות רצח';
const rows = data.filter(m => m[0] === metricName && m[2].some(Number.isFinite));
const metric = rows.sort((a, b) => b[2].filter(Number.isFinite).length - a[2].filter(Number.isFinite).length)[0];
if (!metric) { document.body.innerHTML = '<p style="padding:20px">אין נתונים למדד זה.</p>'; return; }
const meta = metricMeta[metricName] || {};
const unit = metric[3] || '';
const obs = metric[2].map((v, i) => [metric[1] + i, v]).filter(p => Number.isFinite(p[1]));
const firstYear = obs[0][0], lastYear = obs.at(-1)[0];

const state = {
  from: Math.max(firstYear, 2008) <= lastYear ? Math.max(firstYear, 2008) : firstYear,
  to: lastYear, pm: '', min: '', order: [], pinned: 'all', capture: false,
};

// Controls
const years = []; for (let y = firstYear; y <= lastYear; y++) years.push(y);
$('from').innerHTML = years.map(y => `<option>${y}</option>`).join('');
$('to').innerHTML = years.map(y => `<option>${y}</option>`).join('');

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
  const list = conclusions();
  const hero = list.find(c => c.key === state.pinned) || list[0];

  // Title with LTR-isolated range
  const range = `${state.from}–${state.to}`;
  $('title').innerHTML = `${esc(metricName)} <bdi dir="ltr" class="range">${range}</bdi>`;

  const p = pctOf(hero);
  $('heroPct').textContent = p === null ? '—' : pctTxt(p);
  $('heroPct').style.color = hero.a ? COLORS[dirOf(hero.a[1], hero.b[1])] : COLORS.navy;
  $('heroLine').textContent = (hero.key === 'all' ? '' : hero.label.split(' (')[0] + ': ') + sentence(hero);

  renderPeople();
  renderChart(hero);
  renderFoot();
  renderConclusions(list);
}

function renderPeople() {
  const blocks = [];
  for (const office of ['pm', 'min']) {
    const who = state[office];
    if (!who) continue;
    const ts_ = selectedTenures().filter(t => t.who === who);
    const p = PEOPLE[who];
    blocks.push(`<div class="person ${office}">
      <button type="button" class="portrait" data-person="${who}" aria-label="הדגשת הכהונה של ${esc(p.name)}"><img src="${W + encodeURIComponent(p.photo)}?width=160" alt="${esc(p.name)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'initials',textContent:'${esc((w => w[0][0] + w.at(-1)[0])(p.name.split(' ')))}'}))"></button>
      <div class="pname">${esc(p.name)}</div>
      ${ts_.map(t => `<button type="button" class="tenure ${state.pinned === t.id ? 'on' : ''}" data-tenure="${t.id}"><span>${esc(roleTitle(t))}${t.acting ? ' (בפועל)' : ''} · ממשלה ${t.gov}</span><bdi dir="ltr">${tenureLabel(t)}</bdi>${t.breakAt ? '<sup>*</sup>' : ''}</button>`).join('')}
      <button type="button" class="role-btn" data-role="${office}">הסבר התפקיד</button>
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
  if (!pts.length) { svg.innerHTML = '<text x="170" y="105" text-anchor="middle" class="empty">אין נתונים בתקופה</text>'; return; }
  const L = 34, R = 332, T = 22, B = 178;
  const x = t => L + (t - a) / (b + 1 - a) * (R - L);
  const max = Math.max(...pts.map(p => p[1]));
  const step = niceStep(max), top = Math.ceil(max / step) * step || step;
  const y = v => B - v / top * (B - T);
  let s = '';

  // Tenure shading (only when someone is selected): base band, darker where PM and minister overlap.
  const clip = (s0, e0) => [Math.max(s0, a), Math.min(e0, b + 1)];
  const bands = o => selectedTenures().filter(t => PEOPLE[t.who].office === o).map(t => clip(ts(t.from), te(t))).filter(([s0, e0]) => e0 > s0);
  const pmB = bands('pm'), minB = bands('min');
  for (const [s0, e0] of [...pmB, ...minB]) s += `<rect x="${x(s0)}" y="${T - 8}" width="${x(e0) - x(s0)}" height="${B - T + 8}" fill="${COLORS.band}"/>`;
  for (const [s1, e1] of pmB) for (const [s2, e2] of minB) {
    const s0 = Math.max(s1, s2), e0 = Math.min(e1, e2);
    if (e0 > s0) s += `<rect x="${x(s0)}" y="${T - 8}" width="${x(e0) - x(s0)}" height="${B - T + 8}" fill="${COLORS.overlap}"/>`;
  }

  // Grid and Y ticks
  for (let v = 0; v <= top + 1e-9; v += step) s += `<line x1="${L}" x2="${R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 5}" y="${y(v) + 3.5}" text-anchor="end" class="tick">${fmt(v)}</text>`;
  // X ticks: first and last year always, a few between
  const span = b - a, every = span <= 6 ? 1 : span <= 12 ? 2 : span <= 24 ? 4 : 5;
  const xt = new Set([a, b]); for (let yr = a + every; yr < b - every / 2; yr += every) xt.add(yr);
  for (const yr of xt) s += `<text x="${x(yr + 0.5)}" y="${B + 15}" text-anchor="middle" class="tick">${yr}</text>`;

  // Ben Gvir break marker (dotted vertical, not a data line)
  const bg = selectedTenures().find(t => t.breakAt);
  if (bg) { const m = bg.breakAt[0] + (bg.breakAt[1] - 1) / 12 + 1 / 12; if (m >= a && m <= b + 1) s += `<line x1="${x(m)}" x2="${x(m)}" y1="${T - 8}" y2="${B}" class="break"/><text x="${x(m) + 3}" y="${T - 1}" class="tick">*</text>`; }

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
    s += `<text x="${lx}" y="${ly}" text-anchor="middle" class="val">${fmt(v)}</text>`;
  }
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
    return `<li class="${state.pinned === c.key ? 'pinned' : ''}">
      <div class="c-main"><strong style="color:${COLORS[d]}">${p === null ? '—' : pctTxt(p)}</strong><span>${esc(c.label)}: ${esc(sentence(c))}</span></div>
      <div class="c-tools">
        <button type="button" data-move="${i}" data-dir="-1" aria-label="העלאה" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button type="button" data-move="${i}" data-dir="1" aria-label="הורדה" ${i === list.length - 1 ? 'disabled' : ''}>▼</button>
        <button type="button" data-pin="${c.key}" class="pin" aria-pressed="${state.pinned === c.key}">${state.pinned === c.key ? 'מוצמד' : 'הצמדה'}</button>
      </div></li>`;
  }).join('');
}

// Events
$('from').value = state.from; $('to').value = state.to;
$('from').onchange = () => { state.from = +$('from').value; if (state.from > state.to) { state.to = state.from; $('to').value = state.to; } render(); };
$('to').onchange = () => { state.to = +$('to').value; if (state.to < state.from) { state.from = state.to; $('from').value = state.from; } render(); };
$('pm').onchange = () => { state.pm = $('pm').value; pinFirst(state.pm); render(); };
$('min').onchange = () => { state.min = $('min').value; pinFirst(state.min); render(); };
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
$('capture').onclick = () => { state.capture = true; document.body.classList.add('capture'); window.scrollTo(0, 0); };
$('exitCapture').onclick = () => { state.capture = false; document.body.classList.remove('capture'); };

// Deep-link support for testing and sharing: ?pm=netanyahu&min=bengvir&from=2008&to=2025&capture=1
for (const k of ['from', 'to']) if (params.get(k) && years.includes(+params.get(k))) state[k] = +params.get(k);
$('from').value = state.from; $('to').value = state.to;
fillPeople();
for (const k of ['pm', 'min']) if (params.get(k) && PEOPLE[params.get(k)]?.office === k) { state[k] = params.get(k); pinFirst(state[k]); }
if (params.get('capture') === '1') { state.capture = true; document.body.classList.add('capture'); }
render();
})();
