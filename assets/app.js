(() => {
  document.documentElement.classList.add('js');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const KEY = 'md-offer-v1';
  let S = {};
  try { S = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { S = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} update(); };

  /* photo placeholders */
  const PHOTOS = [
    'Въезд и вывеска на Ахметова', 'Ремонтная база в Вавилово', 'Цех целиком',
    'Стенды: Bosch, Hartridge, CMAX', 'Мастер за работой, крупно руки', 'Форсунка или ТНВД на стенде',
    'Команда', 'Где клиент сдаёт и ждёт машину', 'Сертификаты и дипломы', 'Деталь до и после ремонта',
    'Грузовик на базе', 'Логотип в хорошем качестве'
  ];
  const cam = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z"/><circle cx="12" cy="13.2" r="3.2"/></svg>';
  const box = $('.photos');
  box.innerHTML = PHOTOS.map((n, i) => `
    <div class="ph" data-q="ph-${i}" data-title="${n}">
      <div class="ph-frame"><span>${cam}Здесь будет фото</span></div>
      <p class="ph-name">${n}</p>
      <div class="chips" role="group" aria-label="${n}">
        <button type="button" class="chip" data-v="Есть">Есть</button>
        <button type="button" class="chip" data-v="Сниму">Сниму</button>
        <button type="button" class="chip" data-v="Не надо">Не надо</button>
      </div>
    </div>`).join('');

  /* chips */
  const groups = $$('[data-q]').filter(g => g.querySelector('.chip'));
  groups.forEach(g => {
    const q = g.dataset.q, multi = g.hasAttribute('data-multi');
    const chips = $$('.chip', g);
    chips.forEach(c => { if (!c.dataset.v) c.dataset.v = c.textContent.replace(/\s+/g, ' ').trim(); });
    const paint = () => {
      const v = S[q];
      chips.forEach(c => {
        const on = multi ? Array.isArray(v) && v.includes(c.dataset.v) : v === c.dataset.v;
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (g.classList.contains('ph')) {
        g.classList.toggle('is-have', v === 'Есть');
        g.classList.toggle('is-shoot', v === 'Сниму');
      }
    };
    chips.forEach(c => c.addEventListener('click', () => {
      const val = c.dataset.v;
      if (multi) {
        const arr = Array.isArray(S[q]) ? S[q] : [];
        S[q] = arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val];
        if (!S[q].length) delete S[q];
      } else {
        if (S[q] === val) delete S[q]; else S[q] = val;
      }
      paint(); save();
    }));
    const other = $('[data-other]', g);
    if (other) {
      other.value = S[q + '-other'] || '';
      other.addEventListener('input', () => { const t = other.value.trim(); if (t) S[q + '-other'] = t; else delete S[q + '-other']; save(); });
    }
    paint();
  });

  /* text fields */
  $$('textarea[data-q], input[data-q]').forEach(f => {
    const q = f.dataset.q;
    f.value = S[q] || '';
    f.addEventListener('input', () => { const t = f.value.trim(); if (t) S[q] = t; else delete S[q]; save(); });
  });

  /* summary */
  const title = el => (el.dataset.title || '').replace(/ /g, ' ');
  function summary() {
    const L = ['Ответы «Мастер Дизель» для Арсения', ''];
    const ideas = $$('#idei [data-q]').filter(e => S[e.dataset.q]);
    if (ideas.length) { L.push('ИДЕИ'); ideas.forEach(e => L.push(`• ${title(e)}: ${S[e.dataset.q]}`)); L.push(''); }
    const qs = $$('#voprosy [data-q]').filter(e => S[e.dataset.q] || S[e.dataset.q + '-other']);
    if (qs.length) {
      L.push('ВОПРОСЫ');
      qs.forEach(e => {
        const q = e.dataset.q, v = S[q], o = S[q + '-other'];
        const parts = [].concat(v || []);
        if (o) parts.push(o);
        L.push(`• ${title(e)}: ${parts.join(', ')}`);
      });
      L.push('');
    }
    const ph = $$('.ph').filter(e => S[e.dataset.q]);
    if (ph.length) {
      L.push('ФОТО');
      ['Есть', 'Сниму', 'Не надо'].forEach(k => {
        const n = ph.filter(e => S[e.dataset.q] === k).map(title);
        if (n.length) L.push(`• ${k}: ${n.join('; ')}`);
      });
    }
    return L.join('\n').trim();
  }
  function count() {
    const keys = new Set(Object.keys(S).map(k => k.replace(/-other$/, '')));
    const ph = [...keys].filter(k => k.startsWith('ph-')).length;
    return { n: [...keys].filter(k => !k.startsWith('ph-')).length, ph };
  }
  const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 12 || h > 14) ? b : c; };
  function update() {
    const { n, ph } = count();
    const prog = $('#prog');
    if (!n && !ph) prog.textContent = 'Пока ничего не отмечено';
    else prog.innerHTML = `Отмечено: <b>${n}</b> ${plural(n, 'ответ', 'ответа', 'ответов')}` + (ph ? ` и <b>${ph}</b> ${plural(ph, 'фото', 'фото', 'фото')}` : '');
    $('#summary').textContent = summary() || 'Пока пусто';
  }
  update();

  /* send */
  const toast = (t) => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 4200); };
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch {}
    const ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0;top:0';
    document.body.appendChild(ta); ta.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch {}
    ta.remove(); return ok;
  }
  const empty = () => { if (Object.keys(S).length) return false; toast('Пока нечего отправлять. Отметьте хотя бы пару ответов выше'); $('#idei').scrollIntoView({ behavior: 'smooth' }); return true; };
  $('#copy').addEventListener('click', async () => {
    if (empty()) return;
    toast(await copy(summary()) ? 'Текст скопирован' : 'Не получилось скопировать. Откройте «Посмотреть, что отправится» и выделите текст');
  });
  $('#share').addEventListener('click', async () => {
    if (empty()) return;
    const text = summary();
    const touch = matchMedia('(pointer:coarse)').matches;
    if (touch && navigator.share) {
      try { await navigator.share({ text }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    const ok = await copy(text);
    toast(ok ? 'Текст скопирован. Вставьте его в чат с Арсением' : 'Скопируйте текст из «Посмотреть, что отправится»');
    window.open('https://t.me/semechka1106', '_blank', 'noopener');
  });

  /* calculator mock */
  const n = $('#mcN'), sum = $('#mcSum');
  if (n) {
    const fmt = v => 'от ' + v.toLocaleString('ru-RU').replace(/\s/g, ' ') + ' ₽';
    const st = $$('.mc-step i');
    const set = d => { const v = Math.min(8, Math.max(1, +n.textContent + d)); n.textContent = v; sum.textContent = fmt(v * 5000); };
    st[0].addEventListener('click', () => set(-1));
    st[1].addEventListener('click', () => set(1));
  }

  /* tagline reveal: words light up as they cross the line */
  const rv = $('#reveal');
  if (rv) {
    const walk = node => {
      [...node.childNodes].forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/([ \n\t]+)/).forEach(p => {
            if (!p) return;
            if (/^[ \n\t]+$/.test(p)) frag.appendChild(document.createTextNode(p));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = p; frag.appendChild(s); }
          });
          ch.replaceWith(frag);
        } else walk(ch);
      });
    };
    walk(rv);
    const words = $$('.w', rv);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) words.forEach(w => w.classList.add('on'));
    else {
      let ticking = false;
      const tick = () => {
        ticking = false;
        const line = innerHeight * 0.72;
        words.forEach(w => w.classList.toggle('on', w.getBoundingClientRect().top < line));
      };
      const on = () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } };
      const io = new IntersectionObserver(es => {
        es.forEach(e => {
          if (e.isIntersecting) { addEventListener('scroll', on, { passive: true }); on(); }
          else removeEventListener('scroll', on);
        });
      });
      io.observe(rv);
    }
  }
  /* preview windows play only while visible */
  const wins = $$('.win');
  if (wins.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const wio = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('play', e.isIntersecting)), { threshold: .25 });
    wins.forEach(w => wio.observe(w));
  }
})();
