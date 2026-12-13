(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rub = n => n.toLocaleString('ru-RU').replace(/ /g, ' ');
const toastEl = $('.toast');
let toastT;
function toast(msg) { toastEl.textContent = msg; toastEl.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => toastEl.hidden = true, 3600); }

/* notes toggle */
const nt = $('.notes-toggle');
const qs = new URLSearchParams(location.search);
const saved = qs.get('notes') || localStorage.getItem('md-notes');
if (saved === 'off') { document.body.classList.remove('notes-on'); nt.setAttribute('aria-pressed', 'false'); }
nt.addEventListener('click', () => {
  const on = document.body.classList.toggle('notes-on');
  nt.setAttribute('aria-pressed', on);
  localStorage.setItem('md-notes', on ? 'on' : 'off');
});

const hdn = $('.hero .dn');
hdn.addEventListener('click', () => hdn.classList.toggle('open'));
/* header border */
const top = $('.top');
addEventListener('scroll', () => top.classList.toggle('scrolled', scrollY > 10), { passive: true });

/* segmented + chips */
function seg(el, cb) {
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return;
    $$('button', el).forEach(x => x.setAttribute('aria-checked', x === b));
    cb && cb(b.dataset.v);
  });
}
const segVal = el => $('button[aria-checked=true]', el)?.dataset.v;

/* ============ PRICE DATA (их прайс, «от», без дублей) ============ */
const PRICE = [
  ['Снятие и установка ТНВД, грузовые', [
    ['Scania 113, 93', 4500], ['Scania 124 (360, 400 л.с.)', 6000], ['Scania 124 капотная', 8000],
    ['MAN 19.362, 19.372, 19.422, 19.403, 19.463, TGA', 6000], ['Volvo F-10, F-12, F-16', 5000],
    ['Iveco E-34, E-38, E-42', 6000], ['DAF 95 ATi, 95 XF', 5500], ['Mercedes-Benz, 6 цилиндров', 6000],
    ['Mercedes-Benz, 8 цилиндров', 6500], ['Renault Major, Premium 400, Magnum 390, 430, 470', 6500],
    ['Установка угла опережения впрыска', 1000]]],
  ['Диагностика и ремонт ТНВД', [
    ['Диагностика', 2500], ['Регулировка', 4500], ['Капитальный ремонт, 6 цилиндров', 9500],
    ['Капитальный ремонт, 8 цилиндров', 11500], ['Капитальный ремонт Евро-2 (2 рейки)', 15500],
    ['Ремонт регулятора ТНВД', 1500], ['Ремонт централизации ТНВД', 1500], ['Замена ремкомплекта ТНВД', 2500],
    ['Капремонт ТННД (полный ремкомплект)', 3500], ['Снятие и установка механической форсунки', 500],
    ['Регулировка механической форсунки', 500], ['Регулировка механической форсунки с восстановлением распылителя', 1000]]],
  ['Снятие и установка ТНВД Common Rail, грузовые', [
    ['Тест количества обратки и проверка клапана', 1000], ['MAN TGA, TGS, D20, D28', 5000],
    ['MAN самосвал, миксер, спецтехника', 6000], ['Renault Premium 420 DCi', 6500], ['Iveco Tector', 6500], ['Ford Cargo', 5000]]],
  ['Диагностика и ремонт ТНВД Common Rail', [
    ['Диагностика с частичной разборкой', 2500], ['Диагностика с частичной разборкой и обкаткой на стенде', 4000],
    ['Переборка с восстановлением корпуса', 6000]]],
  ['Снятие и установка насос-форсунок, грузовые', [
    ['Volvo FH-12, FH-13', 5000], ['Renault Magnum, Premium DXi', 5000], ['Scania 114, 124 PDE, HPI', 6000],
    ['Iveco Cursor, Stralis', 6000], ['Hyundai HD 500', 5000], ['Регулировка зазоров клапанов, 6 цилиндров', 3000],
    ['Регулировка зазоров клапанов, 8 цилиндров', 4000], ['Замена медных стаканов ГБЦ FH-12, FH-13', 5000],
    ['Замена медных стаканов ГБЦ Iveco без снятия ГБЦ', 15000], ['Замер давления топливной системы', 500],
    ['Замена ТННД', 500], ['Замена ТННД Scania HPI', 5000]]],
  ['PLD-секции и DAF 105 PACAR', [
    ['Диагностика PLD-секции', 500], ['Ремонт PLD-секции (клапан, ремкомплект)', 1000],
    ['Диагностика форсунки DAF 105 PACAR с диагностической картой', 1500],
    ['Ремонт форсунки DAF 105 PACAR с коррекционным кодом', 18500], ['Ремонт секции DAF 105 PACAR с коррекционным кодом', 18500]]],
  ['Форсунки Common Rail', [
    ['Снятие и установка грузовой форсунки с проверкой, 1 шт (MAN D20, D28, Renault 420 DCi, Iveco Tector, Howo, Yutong, КАМАЗ)', 1250],
    ['Снятие и установка, автобус, 6 шт', 15000], ['Экспресс-тест насос-форсунки', 500], ['Диагностика насос-форсунки с диагностической картой', 1500],
    ['Регулировка форсунки Common Rail', 3000], ['Ремонт: распылитель, ремкомплект', 5000], ['Ремонт: мультипликатор, ремкомплект', 7000],
    ['Ремонт: распылитель, мультипликатор, ремкомплект', 11000], ['Ремонт Delphi с новым клапаном', 6500], ['Ремонт Piezo с новым клапаном', 8500],
    ['Проверка 1 шт (экспресс-тест)', 1000], ['Извлечение форсунки с разборкой', 3000], ['Извлечение форсунки специнструментом', 5000], ['Фрезеровка колодца форсунки', 1000]]],
  ['Легковые насос-форсунки и двигатель', [
    ['VW T5, 4 цилиндра, снятие и установка за 1 шт', 1500], ['VW T5, 5 цилиндров, снятие и установка за 1 шт', 6000],
    ['Регулировка преднатягов насос-форсунок VW', 1000], ['Снятие и установка ГБЦ SsangYong', 25000],
    ['Замена цепей ГРМ SsangYong', 12000], ['Замена цепей ГРМ Kia, Hyundai', 18000]]],
];

/* ============ CALCULATOR ============ */
const SYS = {
  cr: { name: 'Форсунки Common Rail', per: true, works: [
      ['Проверка на стенде, экспресс-тест', 1000], ['Регулировка', 3000], ['Ремонт: распылитель + ремкомплект', 5000],
      ['Ремонт Delphi с новым клапаном', 6500], ['Ремонт: мультипликатор + ремкомплект', 7000], ['Ремонт Piezo с новым клапаном', 8500],
      ['Ремонт: распылитель + мультипликатор + ремкомплект', 11000]],
    mount: { truck: ['Снятие и установка с проверкой', 1250] } },
  pd: { name: 'Насос-форсунки', per: true, works: [['Экспресс-тест', 500], ['Диагностика с диагностической картой', 1500]],
    mount: { car: ['Снятие и установка VW T5, 4 цил.', 1500] } },
  tnvd: { name: 'ТНВД механический', per: false, works: [['Диагностика', 2500], ['Регулировка', 4500], ['Капремонт, 6 цилиндров', 9500], ['Капремонт, 8 цилиндров', 11500], ['Капремонт Евро-2, 2 рейки', 15500]],
    mount: { truck: ['Снятие и установка, грузовой (Volvo F)', 5000] } },
  tnvdcr: { name: 'ТНВД Common Rail', per: false, works: [['Диагностика с частичной разборкой', 2500], ['Диагностика + обкатка на стенде', 4000], ['Переборка с восстановлением корпуса', 6000]],
    mount: { truck: ['Снятие и установка, грузовой (MAN TGA, TGS)', 5000] } },
  pld: { name: 'PLD-секции', per: true, works: [['Диагностика секции', 500], ['Ремонт: клапан, ремкомплект', 1000]] },
};
const VEH_SYS = { car: ['cr', 'pd', 'tnvdcr', 'tnvd'], van: ['cr', 'tnvdcr', 'tnvd'], truck: ['cr', 'pd', 'tnvd', 'tnvdcr', 'pld'] };
const cveh = $('[data-name=cveh]'), csys = $('[data-name=csys]'), cwork = $('[data-name=cwork]');
const qty = $('.qty'), qtyOut = $('.qty-out'), mount = $('.mount'), qtyStep = $('.cstep-qty');
const crNum = $('.cr-num'), crLines = $('.cr-lines');
let calcState = { veh: 'truck', sys: 'cr', work: 2 };
let shown = 0, animT;
function animNum(to) {
  cancelAnimationFrame(animT); const from = shown, t0 = performance.now();
  const step = t => { const k = Math.min(1, (t - t0) / 600), e = 1 - Math.pow(1 - k, 4);
    shown = Math.round(from + (to - from) * e); crNum.textContent = rub(shown); if (k < 1) animT = requestAnimationFrame(step); };
  animT = requestAnimationFrame(step);
}
function renderSys() {
  const list = VEH_SYS[calcState.veh]; if (!list.includes(calcState.sys)) calcState.sys = list[0];
  csys.innerHTML = list.map(k => `<button type="button" aria-pressed="${k === calcState.sys}" data-v="${k}">${SYS[k].name}</button>`).join('');
  renderWorks();
}
function renderWorks() {
  const s = SYS[calcState.sys]; if (calcState.work >= s.works.length) calcState.work = 0;
  cwork.innerHTML = s.works.map(([n, p], i) => `<label><input type="radio" name="cw" value="${i}" ${i === calcState.work ? 'checked' : ''}><span>${n}</span><b>от ${rub(p)} ₽</b></label>`).join('');
  const m = s.mount && s.mount[calcState.veh];
  qtyStep.querySelector('.check').hidden = !m;
  qty.closest('.cstep').querySelector('.cstep-n').firstChild.textContent = s.per ? '4 · Количество ' : '4 · Снятие и установка ';
  qty.hidden = !s.per; qtyOut.hidden = !s.per;
  qtyStep.hidden = !s.per && !m;
  calc();
}
function calc() {
  const s = SYS[calcState.sys], [wn, wp] = s.works[calcState.work], n = s.per ? +qty.value : 1;
  qtyOut.textContent = qty.value + ' шт';
  const lines = [[`${wn}${s.per ? ` × ${n}` : ''}`, wp * n]];
  const m = s.mount && s.mount[calcState.veh];
  if (m && mount.checked) lines.push([`${m[0]}${s.per ? ` × ${n}` : ''}`, m[1] * n]);
  if (!m) lines.push(['Снятие и установка', null]);
  const sum = lines.reduce((a, l) => a + (l[1] || 0), 0);
  crLines.innerHTML = lines.map(([a, b]) => `<li><span>${a}</span><b>${b == null ? 'по согласованию' : 'от ' + rub(b) + ' ₽'}</b></li>`).join('');
  animNum(sum);
  calcState.sum = sum; calcState.text = `${s.name}: ${wn}${s.per ? ', ' + n + ' шт' : ''}, от ${rub(sum)} ₽`;
}
seg(cveh, v => { calcState.veh = v; renderSys(); });
csys.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; calcState.sys = b.dataset.v; calcState.work = 0; renderSys(); });
cwork.addEventListener('change', e => { calcState.work = +e.target.value; calc(); });
qty.addEventListener('input', calc); mount.addEventListener('change', calc);
renderSys();

/* full price list with search */
const pt = $('.price-table'), ps = $('.field-search input');
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
function renderPrice(q = '') {
  const ql = q.trim().toLowerCase(); let html = '';
  for (const [g, rows] of PRICE) {
    const r = rows.filter(([n]) => !ql || n.toLowerCase().includes(ql) || g.toLowerCase().includes(ql));
    if (!r.length) continue;
    html += `<div class="pt-group" role="rowgroup"><h3>${g}</h3>` + r.map(([n, p]) => {
      let t = esc(n); if (ql) { const i = n.toLowerCase().indexOf(ql); if (i > -1) t = esc(n.slice(0, i)) + '<mark>' + esc(n.slice(i, i + ql.length)) + '</mark>' + esc(n.slice(i + ql.length)); }
      return `<div class="pt-row" role="row"><span role="cell">${t}</span><b role="cell">от ${rub(p)} ₽</b></div>`; }).join('') + '</div>';
  }
  pt.innerHTML = html || '<p class="pt-empty">Такой услуги в прайсе нет. Напишите в ИИ-диагност или позвоните мастеру.</p>';
}
ps.addEventListener('input', () => renderPrice(ps.value)); renderPrice();

/* ============ AI DIAGNOST (демо, правила) ============ */
const SYM = {
  white: { t: 'белый дым', c: { inj: 3, comp: 2, glow: 1 } }, black: { t: 'чёрный дым', c: { inj: 3, turbo: 2, air: 1 } },
  rough: { t: 'троит', c: { inj: 3, tnvd: 1 } }, start: { t: 'плохо заводится', c: { ret: 3, tnvd: 2, inj: 1, glow: 1 } },
  power: { t: 'пропала тяга', c: { inj: 2, tnvd: 2, turbo: 2 } }, fuel: { t: 'вырос расход', c: { inj: 3, turbo: 1 } },
  knock: { t: 'стучит', c: { inj: 3, angle: 2 } }, error: { t: 'ошибка давления', c: { tnvd: 3, ret: 3 } },
};
const CAUSE = {
  inj: ['Форсунки: износ распылителя или клапана', 'Форсунка льёт или неравномерно подаёт топливо. Самая частая причина при таких симптомах.'],
  ret: ['Большая обратка форсунок', 'Топливо уходит в обратку, в рампе не набирается давление.'],
  tnvd: ['ТНВД не держит давление', 'Насос изношен или неисправен регулятор давления.'],
  turbo: ['Турбина', 'Не хватает воздуха, топливо сгорает не полностью.'],
  comp: ['Компрессия или антифриз в цилиндре', 'Проверим, чтобы не менять форсунки зря.'],
  glow: ['Свечи накала', 'На холодную двигатель запускается тяжело.'],
  air: ['Впуск, EGR, фильтр', 'Подсос или засор по воздуху.'],
  angle: ['Угол опережения впрыска', 'Для механических ТНВД: сбит угол, мотор работает жёстко.'],
};
const CHECK = {
  inj: ['Проверка форсунок на стенде, за 1 шт', 1000], ret: ['Тест обратки и проверка клапана', 1000], tnvd: ['Диагностика ТНВД', 2500],
  turbo: ['Диагностика турбины', null], comp: ['Компьютерная диагностика двигателя', 2500], glow: ['Компьютерная диагностика', 2500],
  air: ['Компьютерная диагностика', 2500], angle: ['Установка угла опережения впрыска', 1000],
};
const KW = [[/бел/, 'white'], [/ч[её]рн|копт/, 'black'], [/трои|неровн|дёрг|дерг/, 'rough'], [/завод|стартер|крутит/, 'start'], [/тяг|не ед|мощн|разгон/, 'power'], [/расход|жр[её]т/, 'fuel'], [/стук|ж[её]стк|звен/, 'knock'], [/ошибк|давлен|чек|check/, 'error']];
const vehDiag = $('[data-name=veh]'), symBox = $('[data-name=sym]'), dOut = $('.diag-out'), dText = $('.diag-form textarea');
seg(vehDiag);
symBox.addEventListener('click', e => { const b = e.target.closest('button'); if (b) b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); });
let dxRun = 0;
$('[data-act=diag]').addEventListener('click', async () => {
  const run = ++dxRun;
  const picked = new Set($$('button[aria-pressed=true]', symBox).map(b => b.dataset.v));
  const txt = dText.value.toLowerCase(); KW.forEach(([re, k]) => re.test(txt) && picked.add(k));
  if (!picked.size) { dOut.innerHTML = '<div class="diag-empty"><p>Отметьте хотя бы один признак или опишите проблему словами.</p></div>'; return; }
  const sc = {}; picked.forEach(k => Object.entries(SYM[k].c).forEach(([c, w]) => sc[c] = (sc[c] || 0) + w));
  const veh = segVal(vehDiag);
  if (veh === 'car' || veh === 'van') delete sc.angle;
  const top3 = Object.entries(sc).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const max = top3[0][1];
  const symTxt = [...picked].map(k => SYM[k].t).join(', ');
  dOut.innerHTML = `<p class="dx-title">Что проверить</p><p class="dx-sub">По признакам: ${symTxt}. <span class="demo">демо</span></p><p class="dx-type typing"></p>`;
  const typeEl = $('.dx-type', dOut);
  const intro = 'Похоже на неисправность топливной системы. Точный ответ даст стенд, но начать стоит отсюда:';
  for (let i = 0; i <= intro.length; i += 2) { if (run !== dxRun) return; typeEl.textContent = intro.slice(0, i); await new Promise(r => setTimeout(r, 14)); }
  typeEl.textContent = intro; typeEl.classList.remove('typing');
  const ul = document.createElement('ul'); ul.className = 'dx-causes';
  ul.innerHTML = top3.map(([c, s]) => `<li><span>${CAUSE[c][0]}</span><span>${Math.round(s / max * 100) > 90 ? 'вероятнее всего' : 'возможно'}</span><span class="dx-meter"><i data-w="${Math.round(30 + 65 * s / max)}"></i></span><small>${CAUSE[c][1]}</small></li>`).join('');
  dOut.appendChild(ul);
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.dx-meter i', ul).forEach(i => i.style.width = i.dataset.w + '%')));
  const checks = []; const seen = new Set();
  top3.forEach(([c]) => { const ch = CHECK[c]; if (!seen.has(ch[0])) { seen.add(ch[0]); checks.push(ch); } });
  const box = document.createElement('div'); box.className = 'dx-checks';
  box.innerHTML = `<p>Проверки по прайсу</p><ul>${checks.map(([n, p]) => `<li><span>${n}</span><b>${p ? 'от ' + rub(p) + ' ₽' : 'у мастера'}</b></li>`).join('')}</ul>`;
  dOut.appendChild(box);
  const a = document.createElement('a'); a.className = 'btn btn-red btn-wide'; a.href = '#zapis'; a.textContent = 'Записаться на диагностику';
  a.addEventListener('click', () => { $('.book-form [name=what]').value = 'По ИИ-диагносту: ' + symTxt + (dText.value ? '. ' + dText.value : ''); });
  dOut.appendChild(a);
  const f = document.createElement('p'); f.className = 'dx-fine';
  f.textContent = 'Демо: ответ собран по шаблону из услуг и прайса «Мастер Дизель». В рабочей версии отвечает языковая модель на ваших данных, а мастер получает заявку с симптомами.';
  dOut.appendChild(f);
});

// ссылка вида ?sym=white,start сразу показывает ответ диагноста (для рекламы и рассылок)
if (qs.get('sym')) {
  qs.get('sym').split(',').forEach(k => { const b = $(`[data-name=sym] [data-v="${k}"]`); b && b.setAttribute('aria-pressed', 'true'); });
  $('[data-act=diag]').click();
}

/* ============ STATUS ============ */
const chart = $('.tp-chart');
const NORM = [38, 44], MINV = 30, MAXV = 56; const pct = v => (v - MINV) / (MAXV - MINV) * 100;
const DATA = { before: [41.2, 52.6, 49.8, 40.1], after: [41.0, 42.3, 40.6, 40.4] };
chart.innerHTML = `<div class="tp-band" style="bottom:${pct(NORM[0])}%;height:${pct(NORM[1]) - pct(NORM[0])}%"></div>` +
  [0, 1, 2, 3].map(i => `<div class="tp-bar" style="--h:0%"><span></span><em>Форсунка ${i + 1}</em></div>`).join('');
function drawTP(k) {
  $$('.tp-bar', chart).forEach((b, i) => { const v = DATA[k][i]; b.style.setProperty('--h', pct(v) + '%');
    b.classList.toggle('bad', v < NORM[0] || v > NORM[1]); b.querySelector('span').textContent = v.toFixed(1).replace('.', ','); });
}
seg($('[data-name=tp]'), drawTP);
drawTP('before');
const track = $$('.st-track li'); const nowLi = $('.st-track .now'); nowLi.dataset.label = 'Согласование сметы';
$('[data-act=approve]').addEventListener('click', e => {
  const sm = $('.st-smeta'); if (sm.classList.contains('ok')) return;
  sm.classList.add('ok'); e.target.textContent = 'Смета согласована ✓';
  $('.bubble-me').hidden = false;
  setTimeout(() => { $('.bubble-2').hidden = false; }, 900);
  setTimeout(() => {
    track.forEach((li, i) => { li.className = i < 6 ? 'done' : 'now'; delete li.dataset.label; });
    track[6].dataset.label = 'Выдача · стенд после пройден';
    $('[data-name=tp] [data-v=after]').click(); $('.st-warranty').hidden = false;
    toast('Демо: перемотали до выдачи. Тест-план «после» и гарантийный талон в заказе.');
  }, 2200);
});

/* ============ HISTORY rail: wheel → horizontal ============ */
const rail = $('.hist-rail');
rail.addEventListener('wheel', e => {
  if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return;
  const max = rail.scrollWidth - rail.clientWidth;
  if ((e.deltaY > 0 && rail.scrollLeft < max - 2) || (e.deltaY < 0 && rail.scrollLeft > 2)) { rail.scrollLeft += e.deltaY; e.preventDefault(); }
}, { passive: false });

/* ============ BOOKING ============ */
const days = $('[data-name=day]'), slots = $('[data-name=slot]');
const DN = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб'];
const today = new Date();
let html = '';
for (let i = 1; i <= 7; i++) { const d = new Date(today); d.setDate(d.getDate() + i);
  html += `<button type="button" aria-pressed="${i === 1}" data-d="${d.toISOString().slice(0, 10)}"><b>${d.getDate()}</b><small>${DN[d.getDay()]}</small></button>`; }
days.innerHTML = html;
const TIMES = ['9:00', '10:00', '11:00', '12:00', '13:30', '14:30', '15:30', '16:30', '17:30'];
function renderSlots(seed) {
  slots.innerHTML = TIMES.map((t, i) => { const busy = ((i * 7 + seed) % 5) < 2;
    return `<button type="button" aria-pressed="false" ${busy ? 'disabled aria-label="' + t + ' занято"' : ''}>${t}</button>`; }).join('');
}
renderSlots(1);
days.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
  $$('button', days).forEach(x => x.setAttribute('aria-pressed', x === b)); renderSlots(+b.querySelector('b').textContent); });
slots.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return;
  $$('button', slots).forEach(x => x.setAttribute('aria-pressed', x === b)); });
seg($('[data-name=place]'));
$('[data-act=calc-book]').addEventListener('click', () => { $('.book-form [name=what]').value = 'Расчёт: ' + calcState.text; });
const form = $('.book-form');
form.addEventListener('submit', e => {
  e.preventDefault();
  $$('.err-msg', form).forEach(x => x.remove()); $$('.field.err', form).forEach(x => x.classList.remove('err'));
  let ok = true;
  const need = (name, msg, test) => { const i = form.elements[name]; if (!test(i.value.trim())) { ok = false; const f = i.closest('.field'); f.classList.add('err'); f.insertAdjacentHTML('beforeend', `<span class="err-msg">${msg}</span>`); } };
  need('name', 'Напишите, как к вам обращаться', v => v.length > 0);
  need('tel', 'Нужен телефон, чтобы мастер подтвердил время', v => v.replace(/\D/g, '').length >= 10);
  if (!ok) { form.querySelector('.err input')?.focus(); return; }
  const slot = $('button[aria-pressed=true]', slots)?.textContent;
  const day = $('button[aria-pressed=true]', days);
  const done = $('.bf-done', form);
  done.hidden = false;
  done.textContent = `Демо: заявка не отправлена. В рабочей версии она уйдёт мастеру в Telegram${slot ? `, а время ${day.querySelector('b').textContent} числа в ${slot} закрепится за вами` : ''}.`;
});
})();
