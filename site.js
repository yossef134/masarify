/* The phone on the page really works. Nothing typed here is stored or sent. */
{
const $ = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const show = n => n.toLocaleString('en-US', { maximumFractionDigits: 2 });
const icon = id => `<svg class="i" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const safe = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
/** One spelling for أ إ آ, ى, ة and Arabic digits, without marks. The same as normalize() in the app. */
const norm = s => s.replace(/[\u064B-\u0652\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[٠-٩]/g, d => d.charCodeAt() - 1632).replace(/٫/g, '.').replace(/٬/g, ',').toLowerCase();

/* ---- pictures: with the page's own data-theme they follow it, otherwise the phone's setting ---- */
const theme = () => all('source[data-dark]').forEach(s => s.media = root.dataset.theme === 'dark' ? 'all' : root.dataset.theme === 'light' ? 'not all' : '(prefers-color-scheme: dark)');
new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ['data-theme'] }); theme();

/* ---- a sentence into payments: a short form of the app's Say.kt ---- */
const KINDS = [
  ['food', 'الطعام', 'food', 'طعام اكل اكله قهوه شاي كافيه كابتشينو نسكافيه عصير فطار فطور سحور غدا عشا سندوتش سندوتشات ساندوتش مطعم كشري فول طعميه بيتزا شاورما برجر كريب حواوشي فراخ لحمه سمك جبنه لبن بيض عيش رز مكرونه زيت سكر خضار فاكهه بقاله سوبر ماركت سوبرماركت ماركت كارفور تموين حلويات حلو بسبوسه كنافه شيكولاته شوكولاته ايس كريم شيبسي بيبسي مخبز مخبوزات فرن ديليفري طلبات'],
  ['bus', 'المواصلات', 'bus', 'مواصلات مواصله اوبر كريم ديدي انديفر تاكسي مترو ميكروباص ميكروباس اتوبيس باص توكتوك مونوريل قطر بنزين سولار بانزين جراج باركينج ركنه'],
  ['health', 'الصحة', 'health', 'صحه دوا ادويه علاج صيدليه دكتور كشف كشفيه تحليل تحاليل اشعه اسنان فيتامين جيم'],
  ['fun', 'الترفيه', 'fun', 'ترفيه سينما خروجه خروج كوره ملعب بلايستيشن ستيشن نتفلكس شاهد رحله فسحه لعبه العاب كتاب مسرح حفله'],
  ['other', 'هدوم', 'clothes', 'هدوم لبس جزمه كوتشي شنطه تيشيرت قميص بنطلون فستان جاكيت شراب'],
  ['other', 'فاتورة', 'bolt', 'كهربا كهرباء غاز نت انترنت ايجار سكن قسط اقساط جمعيه فاتوره فواتير باقه شحن', true],
];
const WORDS = new Map(KINDS.flatMap(k => k[3].split(' ').map(w => [w, k])));
const SKIP = new Set('ج جنيه جنيها جنيهات ب و في من علي عند مع ل دفعت دفع صرفت صرف اشتريت جبت شربت اكلت ركبت كاش فودافون انستا انستاباي النهارده امبارح كان كانت وكمان كمان'.split(' '));
const INCOME = new Set('مرتب المرتب راتب الراتب قبضت معاش مكافاه جالي'.split(' '));
const cut = (w, ...heads) => { for (const h of heads) if (w.startsWith(h) && w.length > h.length + 1) w = w.slice(h.length); return w; };
const forms = w => [w, cut(w, 'ال'), cut(w, 'و'), cut(w, 'و', 'ال'), cut(w, 'ب'), cut(w, 'بال')];
const known = w => forms(w).map(f => WORDS.get(f)).find(Boolean);

function read(text) {
  const parts = [...text.replace(/[٠-٩]/g, d => d.charCodeAt() - 1632).matchAll(/\d{1,3}(?:[,٬]\d{3})+(?:[.٫]\d+)?|\d+(?:[.٫]\d+)?|[\p{L}\p{M}]+|[\n,،؛;+]/gu)].map(m => ({ said: m[0], n: norm(m[0]) }));
  const number = p => /^\d/.test(p.n), out = [];
  let chunk = [];
  const close = () => {
    let l = chunk; chunk = [];
    const solid = () => l.filter(p => number(p) || !SKIP.has(p.n));
    let real = solid(), sums = real.filter(number);
    if (!sums.length) { if (real.length && out.length) out[out.length - 1].words.push(...real); return; }
    // "2 قهوة ب 70": the first number is how many.
    if (sums.length > 1 && number(real[0]) && number(real[real.length - 1]) && +real[0].n <= 20) { real[0].word = true; sums = sums.slice(1); }
    const first = number(real[0]) && !real[0].word && !number(real[real.length - 1]);
    let now = null;
    const open = () => out.push(now = { words: [], sum: null });
    for (const p of real) {
      if (number(p) && !p.word) { if (!now || now.sum !== null || first) open(); now.sum = parseFloat(p.n.replace(/,/g, '')); }
      else { if (!now || (!first && now.sum !== null && sums.length > out.filter(o => o.of === l).length)) open(); now.words.push(p); }
      now.of = l;
    }
  };
  for (const p of parts) if (/^[\n,،؛;+]$/.test(p.n)) close(); else chunk.push(p);
  close();
  return out.filter(o => o.sum > 0 && o.sum < 1e7).map(o => {
    const n = o.words.map(w => w.n), water = n.some(w => forms(w).some(f => f === 'ميه' || f === 'مياه'));
    let kind = n.map(known).find(Boolean) || (water ? KINDS[o.sum <= 40 ? 0 : 5] : null);
    const note = o.words.map((w, i) => i === 0 && /^و/.test(w.n) && !WORDS.has(w.n) && known(w.n) ? w.said.slice(1) : w.said).join(' ').slice(0, 40);
    return { sum: o.sum, note, kind, income: n.some(w => INCOME.has(w)) };
  });
}

/* ---- the phone ---- */
const phone = $('#phone');
if (phone) {
  const LIMIT = 287, ROUND = 684.87;
  const TEXTS = [['سوبر ماركت', 185], ['أوبر', 40], ['صيدلية', 30]], SPOKEN = 'قهوة 45 مواصلات 20';
  const form = $('#say'), box = $('#say-in'), list = $('#lines'), undo = $('#undo'), told = $('#told'), sms = $('#sms');
  let spent = 185, past = [], job = null, text = 0, shown = LIMIT - 185, hiding = 0;
  // On a phone the keyboard only opens when the visitor taps the box.
  const touch = matchMedia('(pointer: coarse)');
  const roll = (to, now) => {
    const el = $('#ring-sum'), from = shown; shown = to;
    if (now || still.matches || from === to) { el.textContent = show(to); return; }
    const t0 = performance.now(), step = t => {
      if (shown !== to) return;
      const p = Math.min(1, Math.max(0, t - t0) / 700), e = 1 - (1 - p) ** 3;
      el.textContent = show(p < 1 ? Math.round(from + (to - from) * e) : to);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const draw = now => {
    const left = LIMIT - spent, over = left < 0, part = Math.min(1, Math.abs(left) / LIMIT);
    phone.classList.toggle('over', over);
    $('#ring-title').textContent = over ? 'عدّيت نصيب النهارده بـ' : 'تقدر تصرف النهارده';
    roll(Math.abs(left), now);
    $('#ring-of').textContent = spent > 0 ? `جنيه من ${LIMIT}` : 'جنيه';
    const arc = $('#arc'); if (now) arc.style.transition = 'none'; arc.style.strokeDashoffset = ROUND * (1 - part); arc.style.opacity = part > .002 ? 1 : 0; if (now) { arc.getBoundingClientRect(); arc.style.transition = ''; }
    undo.hidden = !past.length;
  };
  const row = (l, from) => {
    const note = [l.kind && l.note && cut(norm(l.note), 'ال') !== cut(norm(l.kind[1]), 'ال') ? safe(l.note) : '', l.kind ? '' : 'في الأبلكيشن بتختار بنده', from].filter(Boolean).join('، ');
    return `<li class="new"><span class="chip ${l.kind ? l.kind[0] : 'other'}">${icon(l.kind ? l.kind[2] : 'more')}</span><span><b>${l.kind ? l.kind[1] : safe(l.note) || 'مصروف'}</b>${note ? `<small>${note}</small>` : ''}</span><strong>${show(l.sum)}</strong></li>`;
  };
  const say = (said, from) => {
    const lines = read(said), pay = lines.filter(l => !l.income);
    if (!pay.length) {
      list.innerHTML = `<li class="note">${lines.length ? 'ده دخل مش مصروف. جرّب حاجة صرفتها، زي: قهوة 45' : 'اكتب المصروف وجنبه المبلغ، زي: قهوة 45'}</li>`;
      told.textContent = list.textContent; return false;
    }
    past.push({ spent, html: list.innerHTML });
    // The money for bills was held back already, so paying one does not touch today's number.
    const sum = l => l.reduce((a, x) => a + x.sum, 0), bill = sum(pay.filter(l => l.kind && l.kind[4]));
    spent = Math.round((spent + sum(pay) - bill) * 100) / 100;
    list.innerHTML = pay.slice(-2).map(l => row(l, from)).join('') + (pay.length > 2 ? `<li class="note">و${pay.length - 2} كمان اتسجلوا</li>` : bill && pay.length < 2 ? '<li class="note">فلوسها محجوزة من الأول، فالرقم زي ما هو.</li>' : '');
    draw();
    told.textContent = `اتسجل ${show(sum(pay))} جنيه. ${$('#ring-title').textContent} ${show(Math.abs(LIMIT - spent))} جنيه.`;
    return true;
  };

  /* Something that is playing. Any other press ends it at once with the result it was going to have. */
  const play = (steps, end) => { job = { end, timer: 0 }; const mine = job, go = i => { if (job !== mine) return; if (i === steps.length) return finish(); steps[i][1](); mine.timer = setTimeout(go, steps[i][0], i + 1); }; go(0); };
  const finish = () => { if (!job) return; const j = job; job = null; clearTimeout(j.timer); j.end(); };
  const arrive = () => {
    finish();
    const [place, sum] = TEXTS[text++ % TEXTS.length], end = () => { say(`${place} ${sum}`, 'من رسالة البنك'); hiding = setTimeout(() => sms.classList.remove('on'), 1200); };
    clearTimeout(hiding); $('#sms-text').textContent = `تم خصم ${sum} جنيه من بطاقتك عند ${place}`; sms.classList.add('on');
    if (still.matches) end(); else play([[1500, () => {}]], end);
  };
  const speak = () => {
    finish();
    const end = () => { phone.classList.remove('hears'); box.value = ''; box.placeholder = 'قهوة 45'; say(SPOKEN); };
    if (still.matches) return end();
    phone.classList.add('hears'); box.value = ''; box.placeholder = 'بيسمعك…';
    const words = SPOKEN.split(' ');
    play([[900, () => {}], ...words.map((_, i) => [i === words.length - 1 ? 800 : 300, () => { box.value = words.slice(0, i + 1).join(' '); }])], end);
  };
  form.addEventListener('submit', e => { e.preventDefault(); if (job) return finish(); if (say(box.value)) { box.value = ''; if (touch.matches) box.blur(); } else box.focus(); });
  $('#t-sms').addEventListener('click', arrive); $('#t-mic').addEventListener('click', speak); $('#mic').addEventListener('click', speak);
  undo.addEventListener('click', () => { finish(); const p = past.pop(); if (!p) return; spent = p.spent; list.innerHTML = p.html.replaceAll(' class="new"', ''); draw(); told.textContent = `رجعت زي ما كانت. ${$('#ring-title').textContent} ${show(Math.abs(LIMIT - spent))} جنيه.`; });
  box.addEventListener('focus', finish);

  // Once: a morning with nothing spent, then the bank's message arrives and is recorded by itself.
  text = 1;
  if (!still.matches && 'IntersectionObserver' in window) {
    spent = 0; text = 0; list.innerHTML = ''; draw(true);
    const eye = new IntersectionObserver(l => { if (l.some(x => x.isIntersecting)) { eye.disconnect(); if (!spent && !job && !text) setTimeout(() => { if (!spent && !job && !text) arrive(); }, 900); } }, { threshold: .5 });
    eye.observe($('#ring'));
  } else draw(true);
}

/* ---- the download fits the device ---- */
const ua = navigator.userAgent;
if (/FBAN|FBAV|Instagram|Messenger/i.test(ua)) $('#inapp')?.removeAttribute('hidden');
if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) $('#iphone')?.removeAttribute('hidden');
$('#file')?.addEventListener('click', () => { $('#started').textContent = 'التنزيل بدأ. افتحه من الإشعار أو من «التنزيلات».'; });
// On a small screen the button on top waits until the large one is out of sight.
if ($('.hero .get') && 'IntersectionObserver' in window) new IntersectionObserver(l => $('.top').classList.toggle('at', l[l.length - 1].isIntersecting)).observe($('.hero .get'));
}
