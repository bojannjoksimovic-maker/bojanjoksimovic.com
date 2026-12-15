{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const isEn = () => document.body.classList.contains('lang-en');

  /* JEZIK */
  function setLang(l) {
    document.body.classList.toggle('lang-en', l === 'en');
    document.documentElement.lang = l;
    $('#bsr')?.classList.toggle('on', l === 'sr');
    $('#ben')?.classList.toggle('on', l === 'en');
    try { localStorage.setItem('lang', l); } catch (e) {}
    document.dispatchEvent(new Event('langchange'));
  }
  $('#bsr')?.addEventListener('click', () => setLang('sr'));
  $('#ben')?.addEventListener('click', () => setLang('en'));
  /* natpisi u obrascima (placeholder, izbori) po izabranom jeziku */
  function formLang() {
    const en = isEn();
    $$('[data-ph-en]').forEach(el => { if (!el.dataset.phSr) el.dataset.phSr = el.placeholder; el.placeholder = en ? el.dataset.phEn : el.dataset.phSr; });
    $$('option[data-en]').forEach(o => { if (!o.dataset.sr) o.dataset.sr = o.textContent; o.textContent = en ? o.dataset.en : o.dataset.sr; });
  }
  document.addEventListener('langchange', formLang);
  /* poruke o greškama u obrascu na jeziku sajta, a ne pregledača */
  document.addEventListener('invalid', e => {
    const el = e.target, v = el.validity, en = isEn();
    if (v.valueMissing) el.setCustomValidity(el.type === 'checkbox' ? (en ? 'Please tick this box to continue.' : 'Označite ovo polje da biste nastavili.') : (en ? 'Please fill in this field.' : 'Molimo popunite ovo polje.'));
    else if (v.typeMismatch && el.type === 'email') el.setCustomValidity(en ? 'Please enter a valid e-mail address.' : 'Unesite ispravnu e-mail adresu.');
  }, true);
  ['input', 'change'].forEach(t => document.addEventListener(t, e => { if (e.target.setCustomValidity) e.target.setCustomValidity(''); }, true));
  try { if (localStorage.getItem('lang') === 'en') setLang('en'); } catch (e) {}
  formLang();

  /* MENI NA TELEFONU */
  const burger = $('#burger');
  burger?.addEventListener('click', () => {
    const o = document.body.classList.toggle('menu-open');
    burger.setAttribute('aria-expanded', o);
  });
  $$('#menu a').forEach(a => a.addEventListener('click', () => document.body.classList.remove('menu-open')));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('menu-open')) {
      document.body.classList.remove('menu-open'); burger?.setAttribute('aria-expanded', 'false'); burger?.focus();
    }
  });

  /* ZAKAZIVANJE */
  const bk = $('#booking');
  $('#bkFab')?.addEventListener('click', () => bk.classList.toggle('open'));
  $('#bkClose')?.addEventListener('click', () => bk.classList.remove('open'));
  $$('[data-open-booking]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); bk.classList.add('open'); }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { bk?.classList.remove('open'); closeLb(); } });
  /* plutajuće dugme "Zakaži pregled" se sklanja kad su kontakt ili podnožje na ekranu */
  if (bk && 'IntersectionObserver' in window) {
    const seen = new Set();
    const io = new IntersectionObserver(es => {
      es.forEach(x => x.isIntersecting ? seen.add(x.target) : seen.delete(x.target));
      document.body.classList.toggle('bk-hide', seen.size > 0);
    }, { threshold: 0 });
    $$('#kontakt, .site-foot').forEach(el => io.observe(el));
  }

  /* GALERIJA (lightbox po stranici; radi i u jednom HTML fajlu) */
  let figs = [], lb = null, cur = 0;
  function showLb(i) {
    cur = (i + figs.length) % figs.length;
    const f = figs[cur];
    $('img', lb).src = f.dataset.full || $('img', f).src;
    $('p', lb).textContent = (isEn() ? f.dataset.en : f.dataset.sr) || '';
    lb.classList.add('on');
  }
  function closeLb() { lb?.classList.remove('on'); }
  $$('.gal figure').forEach(f => f.addEventListener('click', () => {
    const scope = f.closest('.spa-page') || document;
    figs = $$('.gal figure', scope); lb = $('.lb', scope);
    if (lb) showLb(figs.indexOf(f));
  }));
  $$('.lb').forEach(l => {
    $('.x', l).addEventListener('click', closeLb);
    $('.pv', l).addEventListener('click', e => { e.stopPropagation(); showLb(cur - 1); });
    $('.nx', l).addEventListener('click', e => { e.stopPropagation(); showLb(cur + 1); });
    l.addEventListener('click', e => { if (e.target === l) closeLb(); });
  });
  document.addEventListener('keydown', e => {
    if (!lb || !lb.classList.contains('on')) return;
    if (e.key === 'ArrowLeft') showLb(cur - 1);
    if (e.key === 'ArrowRight') showLb(cur + 1);
  });

  /* BIBLIOGRAFIJA */
  const list = $('#bibList');
  if (list && window.BIB) {
    const TOPICS = window.BIB_TOPICS;
    const state = { q: '', topic: 'all', year: 'all' };
    const years = [...new Set(BIB.map(p => p.y))].sort((a, b) => b - a);
    const ysel = $('#bibYear');
    years.forEach(y => { const o = document.createElement('option'); o.value = y; o.textContent = y; ysel.appendChild(o); });
    const chips = $('#bibChips');
    function renderChips() {
      chips.innerHTML = Object.entries(TOPICS).map(([k, v]) =>
        `<button type="button" class="chip${state.topic === k ? ' on' : ''}" data-k="${esc(k)}">${esc(isEn() ? v[1] : v[0])}</button>`).join('');
      $$('.chip', chips).forEach(c => c.addEventListener('click', () => { state.topic = c.dataset.k; renderChips(); render(); }));
    }
    function render() {
      const q = state.q.toLowerCase();
      const items = BIB.filter(p =>
        (state.topic === 'all' || p.t.includes(state.topic)) &&
        (state.year === 'all' || String(p.y) === state.year) &&
        (!q || (p.title + ' ' + p.au + ' ' + p.j).toLowerCase().includes(q)));
      $('#bibCount').textContent = isEn() ? `${items.length} of ${BIB.length} papers` : `Prikazano radova: ${items.length} od ${BIB.length}`;
      let html = '', last = null;
      items.forEach(p => {
        if (p.y !== last) { html += `<div class="bib-year">${esc(p.y)}</div>`; last = p.y; }
        const au = esc(p.au).replace(/(Joksimovi[cć][^,.;]*|Bojan Joksimovic)/g, '<b>$1</b>');
        const tags = p.t.map(k => `<span>${esc(isEn() ? TOPICS[k][1] : TOPICS[k][0])}</span>`).join('');
        const ifs = '';
        const doi = p.doi ? `<a href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener">DOI</a>` : '';
        const lnk = p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">Link</a>` : '';
        html += `<div class="bib-item"><div class="n">${esc(p.n)}.</div><div><div class="t">${esc(p.title)}</div><div class="a">${au}</div><div class="j">${esc(p.j)}</div><div class="m">${tags}${ifs}${doi}${lnk}</div></div></div>`;
      });
      list.innerHTML = html || `<p class="bib-count">${isEn() ? 'No results.' : 'Nema rezultata.'}</p>`;
    }
    $('#bibQ').addEventListener('input', e => { state.q = e.target.value; render(); });
    ysel.addEventListener('change', e => { state.year = e.target.value; render(); });
    document.addEventListener('langchange', () => { renderChips(); render(); });
    renderChips(); render();
  }

  /* OBRAZAC ZA STUDENTE (otvara e-mail program) */
  // Obrasci za upit: šalju se direktno na e-mail preko FormSubmit (formsubmit.co); rezerva je mailto
  document.querySelectorAll('form.js-inq').forEach(form => {
    const out = form.querySelector('.inq-out');
    const btn = form.querySelector('button[type="submit"]');
    const say = (cls, sr, en) => { if (out) { out.className = 'inq-out ' + cls; out.textContent = isEn() ? en : sr; } };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      const to = form.dataset.to, kind = form.dataset.kind || 'Upit';
      const d = new FormData(form);
      if (d.get('_honey')) return;
      const subj = `[Sajt – ${kind}] ${d.get('type') || ''} – ${d.get('name')}`;
      const lines = [['Ime i prezime', d.get('name')], ['E-mail', d.get('email')], ['Telefon', d.get('phone')], ['Uzrast djeteta', d.get('age')], ['Ustanova / studij', d.get('inst')], ['Vrsta upita', d.get('type')]].filter(x => x[1]);
      const mailto = () => { window.location.href = `mailto:${to}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(lines.map(x => x[0] + ': ' + x[1]).join('\n') + '\n\n' + d.get('msg'))}`; };
      if (!to) { say('err', 'E-mail adresa za kontakt nije podešena.', 'The contact e-mail address is not set.'); return; }
      if (location.protocol === 'file:') { mailto(); say('ok', 'Otvoriće se vaš e-mail program sa pripremljenom porukom.', 'Your e-mail app will open with the message ready.'); return; }
      const payload = { _subject: subj, _template: 'table', _replyto: d.get('email'), 'Vrsta': kind };
      lines.forEach(([k, v]) => payload[k] = v);
      payload['Poruka'] = d.get('msg');
      payload['Stranica'] = location.href;
      if (btn) btn.disabled = true;
      say('', 'Šaljem…', 'Sending…');
      try {
        const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(to), { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload) });
        const j = await r.json().catch(() => ({}));
        if (r.ok && String(j.success) === 'true') {
          form.reset();
          say('ok', 'Hvala! Vaš upit je poslat. Odgovor ćete dobiti na e-mail koji ste upisali.', 'Thank you! Your enquiry has been sent. You will receive a reply at the e-mail address you entered.');
        } else throw new Error(j.message || r.status);
      } catch (err) {
        say('err', 'Slanje trenutno nije uspjelo. Otvaram vaš e-mail program sa pripremljenom porukom.', 'Sending failed. Opening your e-mail app with the message ready.');
        setTimeout(mailto, 900);
      } finally { if (btn) btn.disabled = false; }
    });
  });

  // YouTube: učitava se tek na klik (privatnost i brzina)
  document.querySelectorAll('.yt').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.yt, st = +b.dataset.start || 0;
    if (location.protocol === 'file:') { window.open('https://www.youtube.com/watch?v=' + id + (st ? '&t=' + st + 's' : ''), '_blank'); return; }
    b.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0' + (st ? '&start=' + st : '') + '" title="YouTube" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
  }));

  // Kopiranje teksta (stranica za medije)
  document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => {
    const box = document.querySelector(b.dataset.copy); if (!box) return;
    const vis = [...box.querySelectorAll(document.body.classList.contains('lang-en') ? '.en p' : '.sr p')].map(p => p.innerText).join('\n\n');
    const done = () => { const t = b.textContent; b.textContent = '✓'; setTimeout(() => b.textContent = t, 1500); };
    if (navigator.clipboard) navigator.clipboard.writeText(vis).then(done, done); else done();
  }));
}


/* ================= MODERAN IZGLED (2026-11) ================= */
(function () {
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement, body = document.body;

  /* 6. Tamni režim */
  function setTheme(t) {
    body.classList.toggle('dark', t === 'dark');
    var mc = document.querySelector('meta[name="theme-color"]'); if (mc) mc.content = t === 'dark' ? '#0A1322' : '#0B2545';
  }
  var saved = null; try { saved = localStorage.getItem('theme'); } catch (e) {}
  setTheme(saved || (window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  document.querySelectorAll('.theme-t').forEach(function (b) {
    b.addEventListener('click', function () {
      var t = body.classList.contains('dark') ? 'light' : 'dark';
      setTheme(t); try { localStorage.setItem('theme', t); } catch (e) {}
    });
  });

  /* Staklasti meni: sjenka pri skrolovanju */
  var hdr = document.querySelector('header');
  function onScroll() { if (hdr) hdr.classList.toggle('scrolled', scrollY > 8); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* 8. Traka logotipa koja klizi */
  document.querySelectorAll('.logos .row-l').forEach(function (row) {
    if (reduce || row.classList.contains('marquee')) return;
    var track = document.createElement('div'); track.className = 'mq-track';
    var items = Array.prototype.slice.call(row.children);
    items.forEach(function (n) { track.appendChild(n); });
    items.forEach(function (n) { var c = n.cloneNode(true); c.setAttribute('aria-hidden', 'true'); track.appendChild(c); });
    row.appendChild(track); row.classList.add('marquee');
  });

  if (reduce || !('IntersectionObserver' in window)) return;
  root.classList.add('anim');

  /* 3. Naslovni dio: plutajući oblici + paralaksa */
  document.querySelectorAll('.hero').forEach(function (h) {
    ['o1', 'o2', 'o3'].forEach(function (c) { var o = document.createElement('span'); o.className = 'fx-orb ' + c; h.appendChild(o); });
  });
  var px = document.querySelectorAll('.hero .photo img, .bh-img img');
  var ticking = false;
  addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = Math.min(scrollY, 700);
      px.forEach(function (el) { el.style.transform = 'translateY(' + (y * 0.06).toFixed(1) + 'px)'; });
      ticking = false;
    });
  }, { passive: true });

  /* 1. Animacije pri skrolovanju */
  var SEL = 'main h2, .sec-head, .bento .bx, .nw, .card, .art-card, .bcard, .prep-step, .gal figure, .numbers .wrap > div, .trust > div, .stat, .article > .sr > *, .article > .en > *, .callout, .post-cta, .press-grid > *, .lg-wrap, .vcard, .awards > *, .clinic-row, .bib-item, .page-hero .wrap > *, .post-hero .wrap > *';
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  function prime(scope) {
    var groups = new Map();
    scope.querySelectorAll(SEL).forEach(function (el) {
      if (el.classList.contains('rv') || el.closest('.lb, .booking, header, .hero .photo')) return;
      var p = el.parentElement, i = groups.get(p) || 0; groups.set(p, i + 1);
      el.style.setProperty('--d', Math.min(i, 6) * 0.07 + 's');
      el.classList.add('rv'); io.observe(el);
    });
    scope.querySelectorAll('.timeline, .bio-side .bcard:first-child ul').forEach(function (t) {
      t.querySelectorAll('.tl, li').forEach(function (li, i) { li.style.transitionDelay = (0.25 + i * 0.12) + 's'; });
      io.observe(t);
    });
  }
  prime(document);
  /* sigurnosna mreža: ništa ne smije ostati nevidljivo */
  setTimeout(function () { document.querySelectorAll('.rv:not(.in)').forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) el.classList.add('in'); }); }, 1500);

  /* 2. Brojke koje se odbrojavaju */
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      var el = e.target, m = el.dataset.count.match(/^(\d+)(.*)$/), end = +m[1], suf = m[2], t0 = null, dur = 1400;
      function step(ts) {
        if (!t0) t0 = ts; var k = Math.min((ts - t0) / dur, 1), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
        el.textContent = v + suf; if (k < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('.numbers b, .trust b, .stat b').forEach(function (b) {
    var txt = b.textContent.trim(); if (!/^\d+/.test(txt)) return;
    b.dataset.count = txt; b.style.fontVariantNumeric = 'tabular-nums'; b.textContent = '0' + txt.replace(/^\d+/, '');
    cio.observe(b);
  });
})();

/* ===== Česta pitanja: kartice i pretraga ===== */
(function () {
  document.querySelectorAll('#pitanja').forEach(function (sec) {
    var tabs = sec.querySelectorAll('.faq-tabs button'), inp = sec.querySelector('.faq-search input'), none = sec.querySelector('.faq-none');
    var cur = 'all';
    function norm(t) { return (t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'dj'); }
    function apply() {
      var q = norm(inp ? inp.value.trim() : ''), shown = 0;
      sec.querySelectorAll('.faq-grp').forEach(function (g) {
        var vis = 0;
        g.querySelectorAll('details').forEach(function (d) {
          var ok = (cur === 'all' || d.dataset.g === cur) && (!q || norm(d.textContent).indexOf(q) > -1);
          d.hidden = !ok; if (ok) vis++;
          if (q && ok) d.open = true;
        });
        g.hidden = vis === 0; shown += vis;
      });
      if (none) none.hidden = shown > 0;
    }
    tabs.forEach(function (b) {
      b.addEventListener('click', function () {
        tabs.forEach(function (x) { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', x === b); });
        cur = b.dataset.fg; apply();
      });
    });
    if (inp) inp.addEventListener('input', apply);
  });
})();

/* ===== Pristupačnost: veća slova i jači kontrast ===== */
(function () {
  var body = document.body;
  var en = function () { return body.classList.contains('lang-en'); };
  var skip = document.createElement('a'); skip.className = 'skip'; skip.href = '#sadrzaj';
  skip.innerHTML = '<span class="sr">Preskoči na sadržaj</span><span class="en">Skip to content</span>';
  var main = document.querySelector('main'); if (main) { main.id = main.id || 'sadrzaj'; main.setAttribute('tabindex', '-1'); }
  skip.addEventListener('click', function (e) { e.preventDefault(); if (main) { main.focus(); main.scrollIntoView(); } });
  body.insertBefore(skip, body.firstChild);

  var opts = [['big', 'Veća slova', 'Larger text'], ['hc', 'Jači kontrast', 'Higher contrast']];
  var box = document.createElement('div'); box.className = 'a11y';
  box.innerHTML = '<div class="a11y-panel" id="a11yPanel" role="group" aria-label="Pristupačnost"><b><span class="sr">Pristupačnost</span><span class="en">Accessibility</span></b>' +
    opts.map(function (o) { return '<button type="button" data-a="' + o[0] + '" aria-pressed="false"><span><span class="sr">' + o[1] + '</span><span class="en">' + o[2] + '</span></span><span class="sw"></span></button>'; }).join('') +
    '</div><button type="button" class="a11y-fab" aria-expanded="false" aria-controls="a11yPanel" aria-label="Pristupačnost / Accessibility" title="Pristupačnost / Accessibility"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="1.8" fill="currentColor"/><path d="M5 8.5l7 1.5 7-1.5M12 10v4.5M12 14.5l-3 6M12 14.5l3 6"/></svg></button>';
  body.appendChild(box);
  var fab = box.querySelector('.a11y-fab');
  fab.addEventListener('click', function () { var o = box.classList.toggle('open'); fab.setAttribute('aria-expanded', o); });
  document.addEventListener('click', function (e) { if (!box.contains(e.target)) { box.classList.remove('open'); fab.setAttribute('aria-expanded', 'false'); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') box.classList.remove('open'); });
  function set(k, on) {
    body.classList.toggle(k, on);
    var b = box.querySelector('[data-a="' + k + '"]'); if (b) b.setAttribute('aria-pressed', on);
    try { localStorage.setItem('a11y-' + k, on ? '1' : '0'); } catch (e) {}
  }
  opts.forEach(function (o) {
    var v = null; try { v = localStorage.getItem('a11y-' + o[0]); } catch (e) {}
    if (v === '1') set(o[0], true);
    box.querySelector('[data-a="' + o[0] + '"]').addEventListener('click', function () { set(o[0], !body.classList.contains(o[0])); });
  });
})();

/* ===== Vremenska linija karijere: linija se crta sa skrolovanjem ===== */
(function () {
  if (!document.documentElement.classList.contains('anim')) return;
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.15 });
  document.querySelectorAll('.ct-item').forEach(function (li) { io.observe(li); });
  var lists = document.querySelectorAll('.ct');
  function upd() {
    lists.forEach(function (ol) {
      var r = ol.getBoundingClientRect(); if (!r.height) return;
      var p = (innerHeight * 0.8 - r.top) / r.height;
      ol.style.setProperty('--prog', Math.max(0, Math.min(1, p)).toFixed(3));
    });
  }
  addEventListener('scroll', upd, { passive: true }); addEventListener('hashchange', function () { setTimeout(upd, 60); }); upd();
})();

/* ===== Mobilna verzija: donja traka i kartice za prevlačenje ===== */
(function () {
  var body = document.body;
  var I = {
    vb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 01-9 8.4 8.6 8.6 0 01-3.8-.9L3 20l1.1-4.6A8.4 8.4 0 1121 11.5z"/><path d="M9.5 9.5c.4 1.8 1.6 3.4 3.5 4.3l1-1 1.8.8-.4 1.6c-3 .2-6.6-3-6.8-6l1.6-.4.8 1.8z"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21l1.6-4.6A8.5 8.5 0 1112 20.5a8.6 8.6 0 01-4.3-1.1z"/><path d="M9 9.2c.3 2.3 2.4 4.6 5.4 5.4l.9-1.3-1.7-.8-.8.8"/></svg>',
    call: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1.9.4 1.8.7 2.7a2 2 0 01-.5 2.1L8 9.8a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.7.7a2 2 0 011.7 2z"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="3"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>',
    ax: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.5" r="1.8" fill="currentColor"/><path d="M5 8.5l7 1.5 7-1.5M12 10v4.5M12 14.5l-3 6M12 14.5l3 6"/></svg>'
  };
  function L(a, b) { return '<span class="sr">' + a + '</span><span class="en">' + b + '</span>'; }
  var bar = document.createElement('nav'); bar.className = 'mbar'; bar.setAttribute('aria-label', 'Brze akcije');
  bar.innerHTML =
    '<a class="vb" href="viber://chat?number=%2B38766755755">' + I.vb + 'Viber</a>' +
    '<a class="wa" href="https://wa.me/38766755755">' + I.wa + 'WhatsApp</a>' +
    '<a class="call" href="tel:+38766755755">' + I.call + L('Pozovi', 'Call') + '</a>' +
    '<button type="button" class="bk">' + I.cal + L('Zakaži', 'Book') + '</button>' +
    '<button type="button" class="ax" aria-label="Pristupačnost / Accessibility">' + I.ax + '</button>';
  body.appendChild(bar);
  bar.querySelector('.bk').addEventListener('click', function (e) {
    e.stopPropagation(); var bk = document.getElementById('booking'); if (bk) bk.classList.toggle('open');
  });
  bar.querySelector('.ax').addEventListener('click', function (e) {
    e.stopPropagation(); var f = document.querySelector('.a11y-fab'); if (f) f.click();
  });

  /* kartice za prevlačenje (samo na telefonu, preko CSS-a) */
  function mk(el, narrow) {
    if (el.classList.contains('swipe') || el.children.length < 2) return;
    el.classList.add('swipe'); if (narrow) el.classList.add('narrow');
    var d = document.createElement('div'); d.className = 'sw-dots'; d.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < el.children.length; i++) d.appendChild(document.createElement('i'));
    d.firstChild.className = 'on'; el.parentNode.insertBefore(d, el.nextSibling);
    var t = false;
    el.addEventListener('scroll', function () {
      if (t) return; t = true;
      requestAnimationFrame(function () {
        var w = el.firstElementChild.getBoundingClientRect().width + 14, k = Math.round(el.scrollLeft / w);
        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) k = el.children.length - 1;
        Array.prototype.forEach.call(d.children, function (x, j) { x.className = j === k ? 'on' : ''; }); t = false;
      });
    }, { passive: true });
  }
  document.querySelectorAll('.art-grid').forEach(function (g) { if (g.children.length <= 4) mk(g); });
  document.querySelectorAll('.locs, .nw-teaser .nw-grid, .pubs, .press-grid, .media .vgrid').forEach(function (g) { mk(g); });
})();

/* Video Preventiva Kids: veliko dugme za puštanje; data: izvor (pregled u jednom fajlu) pretvara se u blob, jer ga Safari/iPhone i neki pregledači ne puštaju */
(function(){
  document.querySelectorAll('.pkv-media').forEach(function(f){
    var v=f.querySelector('video'),b=f.querySelector('.pkv-play');if(!v)return;
    var s=v.querySelector('source[src^="data:"]');
    if(s){try{var d=atob(s.src.split(',')[1]),u=new Uint8Array(d.length);for(var i=0;i<d.length;i++)u[i]=d.charCodeAt(i);
      v.src=URL.createObjectURL(new Blob([u],{type:'video/mp4'}));s.remove();v.load();}catch(e){}}
    function on(){f.classList.add('playing');}
    v.addEventListener('play',on);v.addEventListener('ended',function(){f.classList.remove('playing');});
    if(b)b.addEventListener('click',function(){var p=v.play();if(p&&p.catch)p.catch(function(){v.controls=true;});on();});
  });
})();

/*! Lenis 1.3.30 | MIT License | (c) darkroom.engineering | https://github.com/darkroomengineering/lenis */
(function(){var e=`1.3.30`;function t(e,t,n){return Math.max(e,Math.min(t,n))}function n(e,t,n){return(1-n)*e+n*t}function r(e,t,r,i){return n(e,t,1-Math.exp(-r*i))}function i(e,t){return(e%t+t)%t}var a=class{isRunning=!1;value=0;from=0;to=0;currentTime=0;lerp;duration;easing;onUpdate;advance(e){if(!this.isRunning)return;let n=!1;if(this.duration&&this.easing){this.currentTime+=e;let r=t(0,this.currentTime/this.duration,1);n=r>=1;let i=n?1:this.easing(r);this.value=this.from+(this.to-this.from)*i}else this.lerp?(this.value=r(this.value,this.to,this.lerp*60,e),Math.abs(this.to-this.value)<.05&&(this.value=this.to,n=!0)):(this.value=this.to,n=!0);n&&this.stop(),this.onUpdate?.(this.value,n)}stop(){this.isRunning=!1}fromTo(e,t,{lerp:n,duration:r,easing:i,onStart:a,onUpdate:o}){this.from=this.value=e,this.to=t,this.lerp=n,this.duration=r,this.easing=i,this.currentTime=0,this.isRunning=!0,a?.(),this.onUpdate=o}};function o(e,t){let n;return function(...r){clearTimeout(n),n=setTimeout(()=>{n=void 0,e.apply(this,r)},t)}}var s=class{wrapper;content;width=0;height=0;scrollHeight=0;scrollWidth=0;debouncedResize;wrapperResizeObserver;contentResizeObserver;constructor(e,t,{autoResize:n=!0,debounce:r=250}={}){this.wrapper=e,this.content=t,n&&(this.debouncedResize=o(this.resize,r),this.wrapper instanceof Window?window.addEventListener(`resize`,this.debouncedResize):(this.wrapperResizeObserver=new ResizeObserver(this.debouncedResize),this.wrapperResizeObserver.observe(this.wrapper)),this.contentResizeObserver=new ResizeObserver(this.debouncedResize),this.contentResizeObserver.observe(this.content)),this.resize()}destroy(){this.wrapperResizeObserver?.disconnect(),this.contentResizeObserver?.disconnect(),this.wrapper===window&&this.debouncedResize&&window.removeEventListener(`resize`,this.debouncedResize)}resize=()=>{this.onWrapperResize(),this.onContentResize()};onWrapperResize=()=>{this.wrapper instanceof Window?(this.width=window.innerWidth,this.height=window.innerHeight):(this.width=this.wrapper.clientWidth,this.height=this.wrapper.clientHeight)};onContentResize=()=>{this.wrapper instanceof Window?(this.scrollHeight=this.content.scrollHeight,this.scrollWidth=this.content.scrollWidth):(this.scrollHeight=this.wrapper.scrollHeight,this.scrollWidth=this.wrapper.scrollWidth)};get limit(){return{x:this.scrollWidth-this.width,y:this.scrollHeight-this.height}}},c=class{events={};emit(e,...t){let n=this.events[e]||[];for(let e=0,r=n.length;e<r;e++)n[e]?.(...t)}on(e,t){return this.events[e]?this.events[e].push(t):this.events[e]=[t],()=>{this.events[e]=this.events[e]?.filter(e=>t!==e)}}off(e,t){this.events[e]=this.events[e]?.filter(e=>t!==e)}destroy(){this.events={}}};let l={passive:!1};function u(e,t){return e===1?16.666666666666668:e===2?t:1}var d=class{element;options;touchStart={x:0,y:0};lastDelta={x:0,y:0};window={width:0,height:0};emitter=new c;constructor(e,t={wheelMultiplier:1,touchMultiplier:1}){this.element=e,this.options=t,window.addEventListener(`resize`,this.onWindowResize),this.onWindowResize(),this.element.addEventListener(`wheel`,this.onWheel,l),this.element.addEventListener(`touchstart`,this.onTouchStart,l),this.element.addEventListener(`touchmove`,this.onTouchMove,l),this.element.addEventListener(`touchend`,this.onTouchEnd,l)}on(e,t){return this.emitter.on(e,t)}destroy(){this.emitter.destroy(),window.removeEventListener(`resize`,this.onWindowResize),this.element.removeEventListener(`wheel`,this.onWheel,l),this.element.removeEventListener(`touchstart`,this.onTouchStart,l),this.element.removeEventListener(`touchmove`,this.onTouchMove,l),this.element.removeEventListener(`touchend`,this.onTouchEnd,l)}onTouchStart=e=>{let{clientX:t,clientY:n}=e.targetTouches?e.targetTouches[0]:e;this.touchStart.x=t,this.touchStart.y=n,this.lastDelta={x:0,y:0},this.emitter.emit(`scroll`,{deltaX:0,deltaY:0,event:e})};onTouchMove=e=>{let{clientX:t,clientY:n}=e.targetTouches?e.targetTouches[0]:e,r=-(t-this.touchStart.x)*this.options.touchMultiplier,i=-(n-this.touchStart.y)*this.options.touchMultiplier;this.touchStart.x=t,this.touchStart.y=n,this.lastDelta={x:r,y:i},this.emitter.emit(`scroll`,{deltaX:r,deltaY:i,event:e})};onTouchEnd=e=>{this.emitter.emit(`scroll`,{deltaX:this.lastDelta.x,deltaY:this.lastDelta.y,event:e})};onWheel=e=>{let{deltaX:t,deltaY:n,deltaMode:r}=e,i=u(r,this.window.width),a=u(r,this.window.height);t*=i,n*=a,t*=this.options.wheelMultiplier,n*=this.options.wheelMultiplier,this.emitter.emit(`scroll`,{deltaX:t,deltaY:n,event:e})};onWindowResize=()=>{this.window={width:window.innerWidth,height:window.innerHeight}}};let f=e=>Math.min(1,1.001-2**(-10*e)),p=/* @__PURE__ */ new WeakMap;var m=class n{_isScrolling=!1;_isStopped=!1;_isLocked=!1;_isManuallyLocked=!1;_preventNextNativeScrollEvent=!1;_resetVelocityTimeout=null;_rafId=null;_isDraggingSelection=!1;nestedInstances=/* @__PURE__ */ new Set;_nestedSweepFrame=0;_adopter=null;reducedMotionMediaQuery=window.matchMedia(`(prefers-reduced-motion: reduce)`);isTouching;isIos;time=0;userData={};lastVelocity=0;velocity=0;direction=0;options;targetScroll;animatedScroll;animate=new a;emitter=new c;dimensions;virtualScroll;static get(e){return p.get(e)}constructor({wrapper:t=window,content:n=document.documentElement,eventsTarget:r=t,smoothWheel:i=!0,syncTouch:a=!1,syncTouchLerp:o=.075,touchInertiaExponent:c=1.7,duration:l,easing:u,lerp:m=.1,infinite:h=!1,orientation:g=`vertical`,gestureOrientation:_=g===`horizontal`?`both`:`vertical`,touchMultiplier:v=1,wheelMultiplier:y=1,autoResize:b=!0,prevent:x,virtualScroll:S,overscroll:C=!0,autoRaf:w=!1,anchors:T=!1,autoToggle:E=!1,allowNestedScroll:D=!1,__experimental__naiveDimensions:O=!1,naiveDimensions:k=O,stopInertiaOnNavigate:A=!1,respectReducedMotion:j=!0}={}){window.lenisVersion=e,window.lenis||(window.lenis={}),window.lenis.version=e,g===`horizontal`&&(window.lenis.horizontal=!0),a===!0&&(window.lenis.touch=!0),this.isIos=/(iPad|iPhone|iPod)/g.test(navigator.userAgent),t&&t!==document.documentElement||(t=window),typeof l==`number`&&typeof u!=`function`?u=f:typeof u==`function`&&typeof l!=`number`&&(l=1),this.options={wrapper:t,content:n,eventsTarget:r,smoothWheel:i,syncTouch:a,syncTouchLerp:o,touchInertiaExponent:c,duration:l,easing:u,lerp:m,infinite:h,gestureOrientation:_,orientation:g,touchMultiplier:v,wheelMultiplier:y,autoResize:b,prevent:x,virtualScroll:S,overscroll:C,autoRaf:w,anchors:T,autoToggle:E,allowNestedScroll:D,naiveDimensions:k,stopInertiaOnNavigate:A,respectReducedMotion:j},this.dimensions=new s(t,n,{autoResize:b}),this.updateClassName(),this.targetScroll=this.animatedScroll=this.actualScroll,this.options.wrapper.addEventListener(`scroll`,this.onNativeScroll),this.options.wrapper.addEventListener(`scrollend`,this.onScrollEnd,{capture:!0}),(this.options.anchors||this.options.stopInertiaOnNavigate)&&this.options.wrapper.addEventListener(`click`,this.onClick),this.options.wrapper.addEventListener(`pointerdown`,this.onPointerDown),this.virtualScroll=new d(r,{touchMultiplier:v,wheelMultiplier:y}),this.virtualScroll.on(`scroll`,this.onVirtualScroll),this.options.autoToggle&&(this.checkOverflow(),this.rootElement.addEventListener(`transitionend`,this.onTransitionEnd)),p.set(this.rootElement,this)}destroy(){for(let e of this.nestedInstances)e.destroy();this.nestedInstances.clear(),p.get(this.rootElement)===this&&p.delete(this.rootElement),this.emitter.destroy(),this._resetVelocityTimeout!==null&&(clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=null),this.options.wrapper.removeEventListener(`scroll`,this.onNativeScroll),this.options.wrapper.removeEventListener(`scrollend`,this.onScrollEnd,{capture:!0}),this.options.wrapper.removeEventListener(`pointerdown`,this.onPointerDown),(this.options.anchors||this.options.stopInertiaOnNavigate)&&this.options.wrapper.removeEventListener(`click`,this.onClick),this.options.autoToggle&&this.rootElement.removeEventListener(`transitionend`,this.onTransitionEnd),this.virtualScroll.destroy(),this.dimensions.destroy(),this.cleanUpClassName(),this._rafId&&cancelAnimationFrame(this._rafId)}on(e,t){return this.emitter.on(e,t)}off(e,t){return this.emitter.off(e,t)}onScrollEnd=e=>{e instanceof CustomEvent||(this.isScrolling===`smooth`||this.isScrolling===!1)&&e.stopPropagation()};dispatchScrollendEvent=()=>{this.options.wrapper.dispatchEvent(new CustomEvent(`scrollend`,{bubbles:this.options.wrapper===window,detail:{lenisScrollEnd:!0}}))};get overflow(){let e=this.isHorizontal?`overflow-x`:`overflow-y`;return getComputedStyle(this.rootElement)[e]}checkOverflow(){[`hidden`,`clip`].includes(this.overflow)?this.internalStop():this.internalStart()}onTransitionEnd=e=>{e.propertyName?.includes(`overflow`)&&e.target===this.rootElement&&this.checkOverflow()};setScroll(e){this.isHorizontal?this.options.wrapper.scrollTo({left:e,behavior:`instant`}):this.options.wrapper.scrollTo({top:e,behavior:`instant`})}onClick=e=>{let t=e.composedPath().filter(e=>e instanceof HTMLAnchorElement&&e.href).map(e=>new URL(e.href)),n=new URL(window.location.href);if(this.options.anchors){let e=t.find(e=>n.host===e.host&&n.pathname===e.pathname&&e.hash);if(e){let t=typeof this.options.anchors==`object`&&this.options.anchors?this.options.anchors:void 0,n=decodeURIComponent(e.hash);this.scrollTo(n,t);return}}this.options.stopInertiaOnNavigate&&t.some(e=>n.host===e.host&&n.pathname!==e.pathname)&&this.internalReset()};onPointerDown=e=>{e.button===1&&this.internalReset()};isTouchOnSelectionHandle(e){let t=window.getSelection();if(!t||t.isCollapsed||t.rangeCount===0)return!1;let n=e.targetTouches[0]??e.changedTouches[0];if(!n)return!1;let r=t.getRangeAt(0).getClientRects();if(r.length===0)return!1;let i=r[0],a=r[r.length-1],o=Math.hypot(n.clientX-i.left,n.clientY-i.top)<=40,s=Math.hypot(n.clientX-a.right,n.clientY-a.bottom)<=40;return o||s}onVirtualScroll=e=>{if(typeof this.options.virtualScroll==`function`&&this.options.virtualScroll(e)===!1)return;let{deltaX:t,deltaY:n,event:r}=e;if(this.emitter.emit(`virtual-scroll`,{deltaX:t,deltaY:n,event:r}),r.ctrlKey||r.lenisStopPropagation)return;let i=r.type.includes(`touch`),a=r.type.includes(`wheel`);if(i&&this.isIos&&(r.type===`touchstart`&&(this._isDraggingSelection=this.isTouchOnSelectionHandle(r)),this._isDraggingSelection)){r.type===`touchend`&&(this._isDraggingSelection=!1);return}this.isTouching=r.type===`touchstart`||r.type===`touchmove`;let o=t===0&&n===0;if(this.options.syncTouch&&i&&r.type===`touchstart`&&o&&!this.isStopped&&!this.isLocked){this.internalReset();return}let s=this.options.gestureOrientation===`vertical`&&n===0||this.options.gestureOrientation===`horizontal`&&t===0,c=this.options.allowNestedScroll===`smooth`;if(o||s&&!c)return;let l=Math.abs(t)>=Math.abs(n)?`horizontal`:`vertical`;if(this._adopter&&l!==(this.isHorizontal?`horizontal`:`vertical`))return;let u=r.composedPath();u=u.slice(0,u.indexOf(this.rootElement));let d=this.options.prevent,f=e=>typeof d==`function`&&d?.(e)||e.hasAttribute?.(`data-lenis-prevent`)||l===`vertical`&&e.hasAttribute?.(`data-lenis-prevent-vertical`)||l===`horizontal`&&e.hasAttribute?.(`data-lenis-prevent-horizontal`)||i&&e.hasAttribute?.(`data-lenis-prevent-touch`)||a&&e.hasAttribute?.(`data-lenis-prevent-wheel`),p=u.find(e=>e instanceof HTMLElement&&(f(e)||this.options.allowNestedScroll&&this.hasNestedScroll(e,{deltaX:t,deltaY:n})));if(p){c&&(a&&this.options.smoothWheel||i&&this.options.syncTouch)&&!u.slice(u.indexOf(p)).some(e=>e instanceof HTMLElement&&f(e))&&this.isNestedAdoptable(p)&&this.adoptNestedScroller(p,e);return}if(s)return;let m=this.options.syncTouch&&i||this.options.smoothWheel&&a,h=!m&&r.type===`touchmove`&&!r.cancelable;if(this.isStopped||this.isLocked&&!h){r.cancelable&&r.preventDefault();return}if(!m){this.isScrolling=`native`,this.isLocked=!1,this.animate.stop(),this.settleNativeScrollLater(),r.lenisStopPropagation=!0;return}let g=n;this.options.gestureOrientation===`both`?g=Math.abs(n)>Math.abs(t)?n:t:this.options.gestureOrientation===`horizontal`&&(g=t),(!this.options.overscroll||this.options.infinite||this.options.wrapper!==window&&this.limit>0&&(this.animatedScroll>0&&this.animatedScroll<this.limit||this.animatedScroll===0&&(this._adopter?g:n)>0||this.animatedScroll===this.limit&&(this._adopter?g:n)<0))&&(r.lenisStopPropagation=!0),r.cancelable&&r.preventDefault();let _=i&&this.options.syncTouch,v=i&&r.type===`touchend`;v&&(g=Math.sign(g)*Math.abs(this.velocity)**this.options.touchInertiaExponent),this.scrollTo(this.targetScroll+g,{programmatic:!1,..._?{lerp:v?this.options.syncTouchLerp:1}:{lerp:this.options.lerp,duration:this.options.duration,easing:this.options.easing}})};resize(){this.sweepNestedInstances(),this.dimensions.resize(),this.animatedScroll=this.targetScroll=this.actualScroll,this.emit()}emit(){this.emitter.emit(`scroll`,this)}onNativeScroll=()=>{if(this._resetVelocityTimeout!==null&&(clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=null),this._preventNextNativeScrollEvent)this._preventNextNativeScrollEvent=!1;else if(this.isScrolling===!1||this.isScrolling===`native`){let e=this.animatedScroll;this.animatedScroll=this.targetScroll=this.actualScroll,this.lastVelocity=this.velocity,this.velocity=this.animatedScroll-e,this.direction=Math.sign(this.animatedScroll-e),this.isStopped||(this.isScrolling=`native`),this.emit(),this.settleNativeScrollLater()}};settleNativeScrollLater(){this._resetVelocityTimeout!==null&&clearTimeout(this._resetVelocityTimeout),this._resetVelocityTimeout=setTimeout(()=>{this._resetVelocityTimeout=null,this.isScrolling!==`smooth`&&(this.isScrolling!==!1||this.velocity!==0)&&(this.lastVelocity=this.velocity,this.velocity=0,this.isScrolling=!1,this.emit())},400)}internalReset(){this.isLocked=!1,this.isScrolling=!1,this.animatedScroll=this.targetScroll=this.actualScroll,this.lastVelocity=this.velocity=0,this.animate.stop()}reset(){this.internalReset(),this.emit()}start(){this.isStopped&&(this.options.autoToggle?this.rootElement.style.removeProperty(`overflow`):this.internalStart())}internalStart(){this.isStopped&&(this.internalReset(),this.isStopped=!1,this.emit())}stop(){this.isStopped||(this.options.autoToggle?this.rootElement.style.setProperty(`overflow`,`clip`):this.internalStop())}internalStop(){this.isStopped||(this.internalReset(),this.isStopped=!0,this.emit())}lock(){this._isManuallyLocked=!0,this.updateClassName()}unlock(){this._isManuallyLocked=!1,this._isLocked=!1,this.updateClassName()}raf=e=>{let t=this.time||e;if(this.time=e,this.animate.advance((e-t)*.001),this.nestedInstances.size>0){for(let n of this.nestedInstances)n.time=t,n.raf(e);++this._nestedSweepFrame>=60&&(this._nestedSweepFrame=0,this.sweepNestedInstances())}this.options.autoRaf&&(this._rafId=this.isAnimating?requestAnimationFrame(this.raf):null)};get isAnimating(){if(this.animate.isRunning)return!0;for(let e of this.nestedInstances)if(e.isAnimating)return!0;return!1}startRaf(){if(this._adopter)return this._adopter.startRaf();this.options.autoRaf&&this._rafId===null&&(this._rafId=requestAnimationFrame(e=>{this.time=e-1e3/60,this.raf(e)}))}scrollTo(e,{offset:n=0,immediate:r=!1,lock:i=!1,programmatic:a=!0,lerp:o=a?this.options.lerp:void 0,duration:s=a?this.options.duration:void 0,easing:c=a?this.options.easing:void 0,onStart:l,onComplete:u,force:d=!1,userData:p}={}){if(this.prefersReducedMotion&&(a?r=!0:(o=1,s=void 0,c=void 0)),(this.isStopped||this._isLocked)&&!d)return;let m=e,h=n;if(typeof m==`string`&&[`top`,`left`,`start`,`#`].includes(m))m=0;else if(typeof m==`string`&&[`bottom`,`right`,`end`].includes(m))m=this.limit;else{let e=null;if(typeof m==`string`?(e=m.startsWith(`#`)?document.getElementById(m.slice(1)):document.querySelector(m),e||(m===`#top`?m=0:console.warn(`Lenis: Target not found`,m))):m instanceof Element&&(e=m),e){if(this.options.wrapper!==window){let e=this.rootElement.getBoundingClientRect();h-=this.isHorizontal?e.left:e.top}let t=e.getBoundingClientRect(),n=getComputedStyle(e),r=this.isHorizontal?Number.parseFloat(n.scrollMarginLeft):Number.parseFloat(n.scrollMarginTop),i=getComputedStyle(this.rootElement),a=this.isHorizontal?Number.parseFloat(i.scrollPaddingLeft):Number.parseFloat(i.scrollPaddingTop);m=(this.isHorizontal?t.left:t.top)+this.animatedScroll-(Number.isNaN(r)?0:r)-(Number.isNaN(a)?0:a)}}if(typeof m==`number`){if(m+=h,this.options.infinite){if(a){this.targetScroll=this.animatedScroll=this.scroll;let e=m-this.animatedScroll;e>this.limit/2?m-=this.limit:e<-this.limit/2&&(m+=this.limit)}}else m=t(0,m,this.limit);m===this.targetScroll?(l?.(this),u?.(this)):(this.userData=p??{},r?(this.animatedScroll=this.targetScroll=m,this.setScroll(this.scroll),this.internalReset(),this.preventNextNativeScrollEvent(),this.emit(),u?.(this),this.userData={},requestAnimationFrame(()=>{this.dispatchScrollendEvent()})):(a||(this.targetScroll=m),typeof s==`number`&&typeof c!=`function`?c=f:typeof c==`function`&&typeof s!=`number`&&(s=1),this.animate.fromTo(this.animatedScroll,m,{duration:s,easing:c,lerp:o,onStart:()=>{i&&(this.isLocked=!0),this.isScrolling=`smooth`,l?.(this)},onUpdate:(e,t)=>{this.isScrolling=`smooth`,this.lastVelocity=this.velocity,this.velocity=e-this.animatedScroll,this.direction=Math.sign(this.velocity),this.animatedScroll=e,this.setScroll(this.scroll),a&&(this.targetScroll=e),t||this.emit(),t&&(this.internalReset(),this.emit(),u?.(this),this.userData={},requestAnimationFrame(()=>{this.dispatchScrollendEvent()}),this.preventNextNativeScrollEvent())}}),this.startRaf()))}}preventNextNativeScrollEvent(){this._preventNextNativeScrollEvent=!0,requestAnimationFrame(()=>{this._preventNextNativeScrollEvent=!1})}sweepNestedInstances(){for(let e of this.nestedInstances)e.rootElement.isConnected||(this.nestedInstances.delete(e),e.destroy())}isNestedAdoptable(e){return!(p.has(e)||e instanceof HTMLInputElement||e instanceof HTMLTextAreaElement||e instanceof HTMLSelectElement||e.isContentEditable)}adoptNestedScroller(e,t){let r=getComputedStyle(e),i=[`auto`,`overlay`,`scroll`].includes(r.overflowX)&&e.scrollWidth>e.clientWidth,a=[`auto`,`overlay`,`scroll`].includes(r.overflowY)&&e.scrollHeight>e.clientHeight,o=i&&!a?`horizontal`:`vertical`,s=window.lenis?.horizontal,c=new n({wrapper:e,content:e.firstElementChild??e,eventsTarget:e,orientation:o,gestureOrientation:o,smoothWheel:this.options.smoothWheel,syncTouch:this.options.syncTouch,syncTouchLerp:this.options.syncTouchLerp,touchInertiaExponent:this.options.touchInertiaExponent,duration:this.options.duration,easing:this.options.easing,lerp:this.options.lerp,touchMultiplier:this.options.touchMultiplier,wheelMultiplier:this.options.wheelMultiplier,autoResize:this.options.autoResize,prevent:this.options.prevent,overscroll:this.options.overscroll,allowNestedScroll:this.options.allowNestedScroll,naiveDimensions:this.options.naiveDimensions,respectReducedMotion:this.options.respectReducedMotion,infinite:!1,anchors:!1,autoToggle:!1,stopInertiaOnNavigate:!1,autoRaf:!1});c._adopter=this,window.lenis&&(window.lenis.horizontal=s),this.nestedInstances.add(c),t.event.type.includes(`touch`)&&(c.virtualScroll.touchStart.x=this.virtualScroll.touchStart.x,c.virtualScroll.touchStart.y=this.virtualScroll.touchStart.y,c.virtualScroll.lastDelta.x=this.virtualScroll.lastDelta.x,c.virtualScroll.lastDelta.y=this.virtualScroll.lastDelta.y),c.onVirtualScroll(t)}hasNestedScroll(e,{deltaX:t,deltaY:n}){let r=Date.now();e._lenis||={};let i=e._lenis,a,o,s,c,l,u,d,f,p,m;if(r-(i.time??0)>2e3){i.time=Date.now();let t=window.getComputedStyle(e);if(i.computedStyle=t,a=[`auto`,`overlay`,`scroll`].includes(t.overflowX),o=[`auto`,`overlay`,`scroll`].includes(t.overflowY),l=[`auto`].includes(t.overscrollBehaviorX),u=[`auto`].includes(t.overscrollBehaviorY),i.hasOverflowX=a,i.hasOverflowY=o,!(a||o))return!1;d=e.scrollWidth,f=e.scrollHeight,p=e.clientWidth,m=e.clientHeight,s=d>p,c=f>m,i.isScrollableX=s,i.isScrollableY=c,i.scrollWidth=d,i.scrollHeight=f,i.clientWidth=p,i.clientHeight=m,i.hasOverscrollBehaviorX=l,i.hasOverscrollBehaviorY=u}else s=i.isScrollableX,c=i.isScrollableY,a=i.hasOverflowX,o=i.hasOverflowY,d=i.scrollWidth,f=i.scrollHeight,p=i.clientWidth,m=i.clientHeight,l=i.hasOverscrollBehaviorX,u=i.hasOverscrollBehaviorY;if(!(a&&s||o&&c))return!1;let h=Math.abs(t)>=Math.abs(n)?`horizontal`:`vertical`,g,_,v,y,b,x;if(h===`horizontal`)g=Math.round(e.scrollLeft),_=d-p,v=t,y=a,b=s,x=l;else if(h===`vertical`)g=Math.round(e.scrollTop),_=f-m,v=n,y=o,b=c,x=u;else return!1;return!x&&(g>=_||g<=0)||(v>0?g<_:g>0)&&y&&b}get rootElement(){return this.options.wrapper===window?document.documentElement:this.options.wrapper}get limit(){return this.options.naiveDimensions?this.isHorizontal?this.rootElement.scrollWidth-this.rootElement.clientWidth:this.rootElement.scrollHeight-this.rootElement.clientHeight:this.dimensions.limit[this.isHorizontal?`x`:`y`]}get isHorizontal(){return this.options.orientation===`horizontal`}get actualScroll(){let e=this.options.wrapper;return this.isHorizontal?e.scrollX??e.scrollLeft:e.scrollY??e.scrollTop}get scroll(){return this.options.infinite?i(this.animatedScroll,this.limit):this.animatedScroll}get progress(){return this.limit===0?1:this.scroll/this.limit}get isScrolling(){return this._isScrolling}set isScrolling(e){this._isScrolling!==e&&(this._isScrolling=e,this.updateClassName())}get isStopped(){return this._isStopped}set isStopped(e){this._isStopped!==e&&(this._isStopped=e,this.updateClassName())}get isLocked(){return this._isLocked||this._isManuallyLocked}set isLocked(e){this._isLocked!==e&&(this._isLocked=e,this.updateClassName())}get isSmooth(){return this.isScrolling===`smooth`}get prefersReducedMotion(){return this.options.respectReducedMotion&&this.reducedMotionMediaQuery.matches}get className(){let e=`lenis`;return this.options.autoToggle&&(e+=` lenis-autoToggle`),this.isStopped&&(e+=` lenis-stopped`),this.isLocked&&(e+=` lenis-locked`),this.isScrolling&&(e+=` lenis-scrolling`),this.isScrolling===`smooth`&&(e+=` lenis-smooth`),e}updateClassName(){this.cleanUpClassName(),this.className.split(` `).forEach(e=>{this.rootElement.classList.add(e)})}cleanUpClassName(){for(let e of Array.from(this.rootElement.classList))(e===`lenis`||e.startsWith(`lenis-`))&&this.rootElement.classList.remove(e)}};globalThis.Lenis=m,globalThis.Lenis.prototype=m.prototype})();

/* ===== Umjerene animacije (12/2026): mekši skrol, dugme za vrh, traka napretka,
   magnetno dugme, lagani nagib kartica i svjetlo koje prati kursor.
   Sve se isključuje kod "smanjenog kretanja"; efekti miša samo na računaru. ===== */
(function () {
  var mm = function (q) { return window.matchMedia && matchMedia(q).matches; };
  var reduce = mm('(prefers-reduced-motion: reduce)');
  var desk = mm('(hover: hover) and (pointer: fine)');
  var body = document.body, root = document.documentElement;
  var lenis = null;

  /* 1. Mekši skrol (Lenis) – samo računar sa mišem, bez smanjenog kretanja */
  if (desk && !reduce && window.Lenis) {
    try {
      lenis = new Lenis({ autoRaf: true, lerp: 0.12, wheelMultiplier: 0.95, allowNestedScroll: true, smoothWheel: true });
      window.__lenis = lenis;
      /* pri prelasku na drugu stranicu/sidro: zaustavi tekuću animaciju da ne "vuče" nazad */
      addEventListener('hashchange', function () { lenis.reset(); }, true);
      /* prozori i paneli sa svojim skrolom */
      document.querySelectorAll('.bk-panel, .a11y-panel, .lb, header nav, .menu, .swipe').forEach(function (el) { el.setAttribute('data-lenis-prevent', ''); });
    } catch (e) { lenis = null; }
  }
  function toTop() {
    if (lenis) lenis.scrollTo(0, { duration: 1.1 });
    else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  }

  /* 2. Dugme za povratak na vrh + tanka traka napretka čitanja */
  var up = document.createElement('button');
  up.type = 'button'; up.className = 'to-top'; up.setAttribute('aria-label', 'Na vrh / Back to top'); up.title = 'Na vrh / Back to top';
  up.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>';
  up.addEventListener('click', function () { toTop(); var s = document.getElementById('sadrzaj'); if (s) s.focus({ preventScroll: true }); });
  body.appendChild(up);
  var bar = document.createElement('div'); bar.className = 'read-prog'; bar.setAttribute('aria-hidden', 'true');
  body.appendChild(bar);
  var tick = false;
  function upd() {
    var y = window.scrollY || root.scrollTop, h = root.scrollHeight - innerHeight;
    up.classList.toggle('on', y > 700);
    bar.style.transform = 'scaleX(' + (h > 40 ? Math.min(1, y / h) : 0).toFixed(4) + ')';
    tick = false;
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener('hashchange', function () { setTimeout(upd, 80); });
  addEventListener('resize', upd); upd();

  if (reduce || !desk) return;
  root.classList.add('fx-desk');

  /* 3. Magnetno glavno dugme (pomjeranje najviše ~6 px) */
  document.querySelectorAll('.btn-primary, .bk-fab').forEach(function (b) {
    var raf = 0;
    b.addEventListener('pointermove', function (e) {
      var r = b.getBoundingClientRect(), dx = (e.clientX - r.left - r.width / 2) / r.width, dy = (e.clientY - r.top - r.height / 2) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () { b.style.translate = (dx * 10).toFixed(1) + 'px ' + (dy * 8).toFixed(1) + 'px'; });
    });
    b.addEventListener('pointerleave', function () { cancelAnimationFrame(raf); b.style.translate = ''; });
  });

  /* 4. Kartice: lagani nagib (najviše 3°) i blago svjetlo koje prati kursor */
  var CARDS = '.card, .art-card, .nw, .bcard, a.bx, .ct-card, .prep-step, .vcard';
  document.querySelectorAll(CARDS).forEach(function (c) {
    if (c.closest('.swipe, .lb, .booking, header')) return;
    c.classList.add('fx-c');
    var big = function () { return c.offsetWidth > 520 || c.offsetHeight > 560; };
    var raf = 0;
    c.addEventListener('pointerenter', function () { c.classList.add('fx-on'); });
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        c.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        c.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        if (big() || (c.classList.contains('rv') && !c.classList.contains('in'))) return;
        c.style.setProperty('--rx', ((0.5 - py) * 5).toFixed(2) + 'deg');
        c.style.setProperty('--ry', ((px - 0.5) * 6).toFixed(2) + 'deg');
        c.classList.add('fx-tilt');
      });
    });
    c.addEventListener('pointerleave', function () {
      cancelAnimationFrame(raf);
      c.classList.remove('fx-on', 'fx-tilt');
      c.style.removeProperty('--rx'); c.style.removeProperty('--ry');
    });
  });
})();

/* Naslov na naslovnoj: animacija riječ po riječ ISKLJUČENA (12.12.2026, želja profesora) — naslov se prikazuje odmah. */

/* Blijede fotografije: pauza kad naslovni dio nije na ekranu; isključene kod uštede podataka */
(function () {
  var f = document.querySelector('.hero-fade'); if (!f) return;
  var c = navigator.connection;
  if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) { f.remove(); return; }
  if (!('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (es) { f.classList.toggle('paused', !es[0].isIntersecting); }).observe(f);
})();

/* Sidra iz padajućih menija: ako je naslov sa id-jem skriven (npr. srpski tekst dok je izabran engleski), skroluj na vidljivi par (data-anc) */
(function () {
  function go() {
    var h = location.hash.replace(/^#\/?/, ''), parts = h.split('/'), a = parts.length > 1 ? parts.slice(1).join('/') : (h.indexOf('/') < 0 && !document.querySelector('.spa-page') ? h : '');
    if (!a) return;
    var els = document.querySelectorAll('[id="' + a + '"], [data-anc="' + a + '"]'), t = null;
    for (var i = 0; i < els.length; i++) if (els[i].offsetParent !== null && !els[i].closest('[hidden]')) { t = els[i]; break; }
    if (!t || t.id === a && els[0] === t && t.getBoundingClientRect().top > -5 && t.getBoundingClientRect().top < 200) return;
    if (window.__lenis) window.__lenis.scrollTo(t, { offset: -90, duration: 1 }); else t.scrollIntoView({ behavior: 'smooth' });
  }
  addEventListener('hashchange', function () { setTimeout(go, 160); });
  if (location.hash) setTimeout(go, 400);
})();
