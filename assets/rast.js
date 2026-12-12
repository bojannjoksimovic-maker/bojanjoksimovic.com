/* Kalkulator percentila rasta: WHO Child Growth Standards (2006, 0–5 god.) i WHO Growth Reference (2007, 5–19 god.), LMS metod. */
(function () {
  const W = window.WHO_LMS;
  function lmsAt(key, days) {
    const t = W[key];
    if (days <= t.d0 + t.d.length - 1 && days < 1857) {          // WHO 2006, dnevne vrijednosti
      const i = Math.floor(days), f = days - i, a = t.d[i - t.d0], b = t.d[Math.min(i + 1, t.d.length - 1) - t.d0];
      if (!a) return null;
      return a.map((v, k) => v + (b[k] - v) * f);
    }
    if (!t.m0) return null;                                      // WHO 2007, mjesečne vrijednosti
    const mo = days / 30.4375, last = t.m0 + t.m.length - 1;
    if (mo < t.m0 - 1e-9) { const a = t.d[t.d.length - 1], b = t.m[0], f = (days - 1856) / (t.m0 * 30.4375 - 1856); return a.map((v, k) => v + (b[k] - v) * f); }
    if (mo > last + 1e-9) return null;
    const i = Math.floor(mo), f = mo - i, a = t.m[i - t.m0], b = t.m[Math.min(i + 1, last) - t.m0];
    return a.map((v, k) => v + (b[k] - v) * f);
  }
  const zRaw = (y, [L, M, S]) => Math.abs(L) < 1e-7 ? Math.log(y / M) / S : (Math.pow(y / M, L) - 1) / (L * S);
  const yAt = (z, [L, M, S]) => Math.abs(L) < 1e-7 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L);
  function zScore(y, lms, adjust) {
    let z = zRaw(y, lms);
    if (adjust && z > 3) { const s3 = yAt(3, lms), s2 = yAt(2, lms); z = 3 + (y - s3) / (s3 - s2); }
    if (adjust && z < -3) { const s3 = yAt(-3, lms), s2 = yAt(-2, lms); z = -3 + (y - s3) / (s2 - s3); }
    return z;
  }
  function phi(z) { // normalna raspodjela (Abramowitz-Stegun 26.2.17, greška < 7.5e-8)
    const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804014327 * Math.exp(-z * z / 2);
    const p = d * t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    return z > 0 ? 1 - p : p;
  }
  function calc(sex, days, weight, height, position) {
    const s = sex === 'm' ? 'm' : 'f', res = {};
    let h = height;
    if (h && days < 731 && position === 'standing') h += 0.7;     // WHO: dužina (ležeći) do 2. godine
    if (h && days >= 731 && days < 1857 && position === 'lying') h -= 0.7;
    if (h) { const l = lmsAt('h' + s, days); if (l) res.h = zScore(h, l, false); }
    if (weight && days <= 120 * 30.4375) { const l = lmsAt('w' + s, days); if (l) res.w = zScore(weight, l, true); }
    if (weight && h) { const bmi = weight / Math.pow(h / 100, 2), l = lmsAt('b' + s, days); res.bmiVal = bmi; if (l) res.b = zScore(bmi, l, true); }
    return res;
  }
  window.GROWTH = { lmsAt, zScore, phi, calc };

  const form = document.getElementById('growthForm');
  if (!form) return;
  const en = () => document.body.classList.contains('lang-en');
  const T = (sr, e) => en() ? e : sr;
  const pct = z => { const p = phi(z) * 100; return p < 0.1 ? '<0,1' : p > 99.9 ? '>99,9' : p.toFixed(1).replace('.', ','); };
  const fmt = (z) => (z >= 0 ? '+' : '−') + Math.abs(z).toFixed(2).replace('.', ',');
  function band(kind, z, days) {
    if (kind === 'h') {
      if (z < -3) return ['bad', T('izrazito nizak rast za uzrast', 'severely short for age')];
      if (z < -2) return ['warn', T('nizak rast za uzrast', 'short for age')];
      if (z > 3) return ['warn', T('vrlo visok rast za uzrast', 'very tall for age')];
      return ['ok', T('u granicama normale', 'within the normal range')];
    }
    if (kind === 'w') {
      if (z < -3) return ['bad', T('izrazito niska težina za uzrast', 'severely underweight for age')];
      if (z < -2) return ['warn', T('niska težina za uzrast', 'underweight for age')];
      if (z > 2) return ['warn', T('visoka težina za uzrast (procijeniti prema ITM)', 'high weight for age (assess by BMI)')];
      return ['ok', T('u granicama normale', 'within the normal range')];
    }
    if (z < -3) return ['bad', T('izražena mršavost', 'severe thinness')];
    if (z < -2) return ['warn', T('mršavost', 'thinness')];
    if (days < 1857) {
      if (z > 3) return ['bad', T('gojaznost', 'obesity')];
      if (z > 2) return ['warn', T('prekomjerna težina', 'overweight')];
      if (z > 1) return ['warn', T('rizik od prekomjerne težine', 'at risk of overweight')];
    } else {
      if (z > 2) return ['bad', T('gojaznost', 'obesity')];
      if (z > 1) return ['warn', T('prekomjerna težina', 'overweight')];
    }
    return ['ok', T('u granicama normale', 'within the normal range')];
  }
  const out = document.getElementById('growthOut');
  function run(e) {
    if (e) e.preventDefault();
    const f = new FormData(form), sex = f.get('sex');
    const dob = new Date(f.get('dob')), dm = f.get('dm') ? new Date(f.get('dm')) : new Date();
    const w = parseFloat(String(f.get('w')).replace(',', '.')), h = parseFloat(String(f.get('h')).replace(',', '.'));
    const days = Math.round((Date.UTC(dm.getFullYear(), dm.getMonth(), dm.getDate()) - Date.UTC(dob.getFullYear(), dob.getMonth(), dob.getDate())) / 864e5);
    if (!sex || isNaN(days)) { out.innerHTML = `<p class="g-err">${T('Unesite pol i datum rođenja.', 'Enter sex and date of birth.')}</p>`; return; }
    if (days < 0 || days > 228 * 30.4375) { out.innerHTML = `<p class="g-err">${T('Kalkulator važi za djecu od rođenja do 19. godine.', 'The calculator covers ages from birth to 19 years.')}</p>`; return; }
    if ((w && (w < 0.5 || w > 200)) || (h && (h < 35 || h > 220))) { out.innerHTML = `<p class="g-err">${T('Provjerite unesene vrijednosti (težina u kg, visina u cm).', 'Check the values (weight in kg, height in cm).')}</p>`; return; }
    if (!w && !h) { out.innerHTML = `<p class="g-err">${T('Unesite težinu i/ili visinu.', 'Enter weight and/or height.')}</p>`; return; }
    const r = calc(sex, days, w || 0, h || 0, f.get('pos'));
    let tm = (dm.getFullYear() - dob.getFullYear()) * 12 + (dm.getMonth() - dob.getMonth()) - (dm.getDate() < dob.getDate() ? 1 : 0); if (tm < 0) tm = 0;
    const y = Math.floor(tm / 12), mo = tm % 12;
    const ageTxt = T(`${y} god. i ${mo} mj.`, `${y} y ${mo} m`);
    const rows = [];
    const row = (kind, label, val, z) => { const [cls, txt] = band(kind, z, days); rows.push(`<tr><td>${label}<small>${val}</small></td><td class="num">${pct(z)}.</td><td class="num">${fmt(z)}</td><td><span class="gb ${cls}">${txt}</span></td></tr>`); };
    if (r.h !== undefined) row('h', T(days < 731 ? 'Dužina za uzrast' : 'Visina za uzrast', days < 731 ? 'Length for age' : 'Height for age'), h.toString().replace('.', ',') + ' cm', r.h);
    if (r.w !== undefined) row('w', T('Težina za uzrast', 'Weight for age'), w.toString().replace('.', ',') + ' kg', r.w);
    if (r.b !== undefined) row('b', T('Indeks tjelesne mase (ITM) za uzrast', 'BMI for age'), r.bmiVal.toFixed(1).replace('.', ',') + ' kg/m²', r.b);
    const notes = [];
    if (w && days > 120 * 30.4375) notes.push(T('Težina za uzrast se prema SZO procjenjuje do 10. godine; poslije toga koristi se ITM.', 'WHO assesses weight for age up to 10 years; after that BMI is used.'));
    out.innerHTML = `<div class="g-age">${T('Uzrast', 'Age')}: <b>${ageTxt}</b> · ${T(days < 1857 ? 'SZO standardi rasta (2006)' : 'SZO referentne vrijednosti (2007)', days < 1857 ? 'WHO Child Growth Standards (2006)' : 'WHO Growth Reference (2007)')}</div>
      <table class="g-tab"><thead><tr><th>${T('Mjera', 'Measure')}</th><th>${T('Percentil', 'Percentile')}</th><th>Z-skor</th><th>${T('Tumačenje', 'Interpretation')}</th></tr></thead><tbody>${rows.join('')}</tbody></table>
      ${notes.map(n => `<p class="g-note">${n}</p>`).join('')}
      <p class="g-note">${T('Percentil pokazuje koliko od 100 zdrave djece istog uzrasta i pola ima manju vrijednost. Jedno mjerenje ne govori mnogo; važnije je kako dijete napreduje kroz vrijeme.', 'The percentile shows how many of 100 healthy children of the same age and sex have a lower value. A single measurement says little; how the child grows over time matters more.')}</p>`;
  }
  // Ne oslanjamo se samo na 'submit': u nekim pregledima (sandbox iframe) slanje obrasca je blokirano.
  form.addEventListener('submit', run);
  const btn = document.getElementById('growthBtn'); if (btn) btn.addEventListener('click', run);
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); run(); } });
  document.addEventListener('langchange', () => { if (out.innerHTML.trim() && !out.querySelector('.g-err')) run(); });
  // opcije u padajućem meniju ne mogu imati dvojezične <span>, pa tekst mijenjamo pri promjeni jezika
  const optLang = () => form.querySelectorAll('option[data-sr]').forEach(o => { o.textContent = en() ? o.dataset.en : o.dataset.sr; });
  document.addEventListener('langchange', optLang); optLang();
  const dm = form.querySelector('[name=dm]'); if (dm && !dm.value) dm.value = new Date().toISOString().slice(0, 10);
})();
