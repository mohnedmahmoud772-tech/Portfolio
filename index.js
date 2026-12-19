(function () {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var root = document.documentElement;
  function $(id) { return document.getElementById(id); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeInOut(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }

  /* ---------- theme ---------- */
  var themeBtn = $('theme-btn');
  var metaTheme = document.querySelector('meta[name="theme-color"]');
  function currentTheme() { return root.getAttribute('data-theme') === 'light' ? 'light' : 'dark'; }
  function applyTheme(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('mm-theme', t); } catch (e) {}
    if (metaTheme) metaTheme.setAttribute('content', t === 'light' ? '#fbf3f7' : '#07050a');
    if (themeBtn) {
      themeBtn.setAttribute('aria-label', t === 'light' ? 'Dark mode' : 'Light mode');
      themeBtn.setAttribute('aria-pressed', t === 'light' ? 'true' : 'false');
    }
  }
  applyTheme(currentTheme());
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      var next = currentTheme() === 'light' ? 'dark' : 'light';
      if (!document.startViewTransition || reduceMotion) { applyTheme(next); return; }
      var r = themeBtn.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      var end = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      var vt = document.startViewTransition(function () { applyTheme(next); });
      vt.ready.then(function () {
        root.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + end + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 700, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(function () {});
    });
  }

  /* ---------- rotating word ---------- */
  var rot = $('rot');
  if (rot && !reduceMotion) {
    var words = ['Brand Identities', 'Social Campaigns', 'Key Visuals', 'UI / UX Screens', 'Visual Systems'];
    var ri = 0;
    setInterval(function () {
      rot.classList.add('out');
      setTimeout(function () {
        ri = (ri + 1) % words.length;
        rot.textContent = words[ri];
        rot.classList.remove('out');
        rot.classList.add('in-start');
        void rot.offsetWidth;
        rot.classList.remove('in-start');
      }, 380);
    }, 2600);
  }

  /* ---------- marquee ---------- */
  document.querySelectorAll('.marquee-track').forEach(function (track) {
    var dark = track.getAttribute('data-dark') === '1';
    var list = track.getAttribute('data-words').split('|');
    var star = '<svg width="18" height="18" viewBox="0 0 24 24" fill="' + (dark ? '#07050a' : '#ff4d94') + '" aria-hidden="true"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z"/></svg>';
    function group() {
      var g = document.createElement('div');
      g.style.display = 'flex';
      list.forEach(function (w) {
        var s = document.createElement('span');
        s.className = 'm-item' + (dark ? ' dk' : '');
        s.innerHTML = star;
        s.appendChild(document.createTextNode(w));
        g.appendChild(s);
      });
      return g;
    }
    function build() {
      track.innerHTML = '';
      var half = document.createElement('div');
      half.style.display = 'flex';
      half.appendChild(group());
      track.appendChild(half);
      var need = window.innerWidth + 400;
      while (half.scrollWidth < need) half.appendChild(group());
      track.appendChild(half.cloneNode(true));
      track.style.setProperty('--marq-dur', Math.round(half.scrollWidth / 70) + 's');
    }
    build();
    var rt, lastW = window.innerWidth;
    window.addEventListener('resize', function () {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth;
      clearTimeout(rt); rt = setTimeout(build, 200);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
  });

  /* ---------- counters ---------- */
  function countUp(el) {
    var to = parseFloat(el.getAttribute('data-to'));
    if (reduceMotion) { el.textContent = to; return; }
    var start = null, dur = 1600;
    function step(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll('.count');
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { countUp(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { co.observe(c); });
  } else counters.forEach(function (c) { c.textContent = c.getAttribute('data-to'); });

  /* ---------- scroll reveal ---------- */
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12 }) : null;
  document.querySelectorAll('.rv-scroll').forEach(function (el) { if (io) io.observe(el); else el.classList.add('in'); });

  /* ---------- statement ---------- */
  var statement = $('statement');
  var stRows = statement ? statement.querySelectorAll('.st-row') : [];
  if (statement && finePointer && !reduceMotion) {
    statement.querySelector('.st-words').addEventListener('mousemove', function (e) {
      statement.classList.remove('auto');
      stRows.forEach(function (r) {
        var b = r.getBoundingClientRect();
        r.style.setProperty('--x', (e.clientX - b.left).toFixed(0) + 'px');
        r.style.setProperty('--y', (e.clientY - b.top).toFixed(0) + 'px');
      });
    });
    statement.querySelector('.st-words').addEventListener('mouseleave', function () { statement.classList.add('auto'); });
  }

  /* ---------- work filter + lightbox ---------- */
  var cards = [].slice.call(document.querySelectorAll('.work-card'));
  var wFilters = $('work-filters');
  var wVal = '*';
  function matches(c) { return wVal === '*' || c.getAttribute('data-category') === wVal; }
  if (wFilters) {
    wFilters.addEventListener('click', function (e) {
      var b = e.target.closest('.wf');
      if (!b) return;
      wFilters.querySelectorAll('.wf').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      wVal = b.getAttribute('data-val');
      var k = 0;
      cards.forEach(function (c) {
        var on = matches(c);
        c.classList.toggle('is-hidden', !on);
        if (on) {
          c.classList.add('in'); c.classList.remove('pop'); void c.offsetWidth;
          c.style.animationDelay = (k++ * 0.06) + 's'; c.classList.add('pop');
        }
      });
    });
  }
  cards.forEach(function (c) {
    c.addEventListener('animationend', function () { c.classList.remove('pop'); c.style.animationDelay = ''; });
  });

  var lb, list = [], pos = 0, lastFocus = null;
  var arrowR = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
  var arrowL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  function buildLb() {
    lb = document.createElement('div');
    lb.className = 'lb';
    lb.setAttribute('role', 'dialog');
    lb.setAttribute('aria-modal', 'true');
    lb.setAttribute('aria-label', 'Project preview');
    lb.innerHTML =
      '<div class="lb-backdrop" data-close></div><div class="lb-box">' +
      '<button class="lb-btn lb-x" type="button" aria-label="Close" data-close><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12"/><path d="M18 6L6 18"/></svg></button>' +
      '<div class="lb-media"><img alt=""></div><div class="lb-info"><span class="lb-cat"></span><strong class="lb-title"></strong>' +
      '<span class="lb-client"></span><p class="lb-desc"></p>' +
      '<a class="btn-pill blue lb-be" id="lbLink" target="_blank" rel="noopener noreferrer"><span>View Full Case Study on Behance</span></a>' +
      '<div class="lb-nav"><button class="lb-btn" type="button" data-step="-1" aria-label="Previous project">' + arrowR + '</button>' +
      '<button class="lb-btn" type="button" data-step="1" aria-label="Next project">' + arrowL + '</button><span class="lb-count"></span></div></div></div>';
    document.body.appendChild(lb);
    lb.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { closeLb(); return; }
      var s = e.target.closest('[data-step]');
      if (s) stepLb(parseInt(s.getAttribute('data-step'), 10));
    });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') closeLb();
      else if (e.key === 'ArrowRight') stepLb(1);
      else if (e.key === 'ArrowLeft') stepLb(-1);
      else if (e.key === 'Tab') {
        var f = lb.querySelectorAll('button, a[href]');
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }
  function renderLb(dir) {
    var c = cards[list[pos]];
    var img = lb.querySelector('.lb-media img');
    img.classList.remove('swap-l', 'swap-r');
    img.src = c.getAttribute('data-img');
    img.alt = c.getAttribute('data-title');
    if (dir) { void img.offsetWidth; img.classList.add(dir > 0 ? 'swap-l' : 'swap-r'); }
    lb.querySelector('.lb-cat').textContent = c.getAttribute('data-type');
    lb.querySelector('.lb-title').textContent = c.getAttribute('data-title');
    lb.querySelector('.lb-client').textContent = c.getAttribute('data-client');
    lb.querySelector('.lb-desc').textContent = c.getAttribute('data-desc');
    lb.querySelector('#lbLink').setAttribute('href', c.getAttribute('data-link'));
    lb.querySelector('.lb-count').textContent = (pos + 1) + ' / ' + list.length;
  }
  function openLb(i) {
    if (!lb) buildLb();
    list = [];
    cards.forEach(function (c, idx) { if (matches(c)) list.push(idx); });
    pos = Math.max(0, list.indexOf(i));
    renderLb(0);
    lastFocus = document.activeElement;
    lb.classList.add('open');
    document.body.classList.add('lb-lock');
    setTimeout(function () { lb.querySelector('.lb-x').focus(); }, 60);
  }
  function stepLb(d) { if (list.length < 2) return; pos = (pos + d + list.length) % list.length; renderLb(d); }
  function closeLb() {
    lb.classList.remove('open');
    document.body.classList.remove('lb-lock');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  cards.forEach(function (c, i) {
    function open(e) { e.preventDefault(); openLb(i); }
    c.addEventListener('click', open);
    c.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') open(e); });
  });

  /* ---------- start picks -> WhatsApp ---------- */
  var picks = $('picks'), startBtn = $('start-btn'), startNote = $('start-note');
  function updateStart() {
    var sel = [].filter.call(picks.querySelectorAll('.pick'), function (b) { return b.getAttribute('aria-pressed') === 'true'; })
      .map(function (b) { return b.textContent.trim(); });
    var msg = 'Hi Muhannad 👋\nI saw your portfolio and I would like to start a project with you.' +
      (sel.length ? '\nProject type: ' + sel.join(', ') : '') + '\nProject idea: ';
    startBtn.href = 'https://wa.me/201118186848?text=' + encodeURIComponent(msg);
    if (startNote) startNote.textContent = sel.length ? 'Your message will include: ' + sel.join(', ') : 'Pick one or more types, or just message me your idea.';
  }
  if (picks && startBtn) {
    picks.addEventListener('click', function (e) {
      var b = e.target.closest('.pick');
      if (!b) return;
      b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
      updateStart();
    });
    document.querySelectorAll('[data-pick]').forEach(function (a) {
      a.addEventListener('click', function () {
        var v = a.getAttribute('data-pick');
        picks.querySelectorAll('.pick').forEach(function (b) { if (b.textContent.trim() === v) b.setAttribute('aria-pressed', 'true'); });
        updateStart();
      });
    });
    updateStart();
  }

  /* ---------- hero scroll scene ---------- */
  var heroPin = $('hero-pin'), heroEl = document.querySelector('.home-hero'), stageEl = $('stage');
  var ribbonsEl = document.querySelector('.ribbons');
  var pinMQ = window.matchMedia('(min-width:1041px) and (min-height:620px)');
  var pinMode = false, stageDx = 0, stageDy = 0;
  function setupHero() {
    if (!heroPin || !heroEl || !stageEl) return;
    pinMode = pinMQ.matches && !reduceMotion;
    root.classList.toggle('pin-on', pinMode);
    stageEl.style.setProperty('--sx', '0px');
    stageEl.style.setProperty('--sy', '0px');
    if (pinMode) {
      var navWrap = document.querySelector('.nav-wrap');
      var top = navWrap ? Math.round(navWrap.getBoundingClientRect().height + 20) : 84;
      root.style.setProperty('--pin-top', top + 'px');
      var hr = heroEl.getBoundingClientRect(), sr = stageEl.getBoundingClientRect();
      stageDx = (hr.left + hr.width / 2) - (sr.left + sr.width / 2);
      stageDy = (top + (window.innerHeight - top) / 2) - (sr.top + sr.height / 2);
    }
  }
  function heroFx() {
    if (!heroEl || !stageEl || reduceMotion) return;
    if (pinMode) {
      var total = heroPin.offsetHeight - heroEl.offsetHeight;
      var p = clamp01(-(heroPin.getBoundingClientRect().top) / (total || 1));
      var e = easeInOut(p);
      heroEl.style.setProperty('--hp', p.toFixed(4));
      stageEl.style.setProperty('--sx', (stageDx * e).toFixed(1) + 'px');
      stageEl.style.setProperty('--sy', (stageDy * e * .6).toFixed(1) + 'px');
      stageEl.style.setProperty('--zoom', (1 + e * .32).toFixed(4));
      stageEl.style.setProperty('--spread', (1 + e * 1.5).toFixed(4));
      stageEl.style.setProperty('--spin', (e * 260).toFixed(1));
      stageEl.style.setProperty('--obo', (1 - clamp01((p - .55) / .4)).toFixed(3));
    } else {
      var r = stageEl.getBoundingClientRect();
      var k = easeOut(clamp01((window.innerHeight - r.top) / (window.innerHeight * .7)));
      stageEl.style.setProperty('--zoom', (.72 + k * .28).toFixed(4));
      stageEl.style.setProperty('--spread', (2.4 - k * 1.4).toFixed(4));
      stageEl.style.setProperty('--spin', ((1 - k) * -220).toFixed(1));
      stageEl.style.setProperty('--obo', (.15 + k * .85).toFixed(3));
    }
  }
  function ribbonFx() {
    if (!ribbonsEl || reduceMotion) return;
    var r = ribbonsEl.getBoundingClientRect();
    ribbonsEl.style.setProperty('--rp', (1 - easeOut(clamp01((window.innerHeight - r.top) / (window.innerHeight * .65)))).toFixed(4));
  }
  setupHero();
  var heroRT;
  window.addEventListener('resize', function () {
    clearTimeout(heroRT);
    heroRT = setTimeout(function () { setupHero(); heroFx(); ribbonFx(); }, 150);
  });

  /* ---------- scroll: progress, nav, to-top, statement drift ---------- */
  var progress = document.querySelector('.progress');
  var nav = document.querySelector('.nav');
  var toTop = document.querySelector('.to-top');
  var ticking = false;
  function onScroll() {
    heroFx(); ribbonFx();
    var h = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = 'scaleX(' + (h > 0 ? window.scrollY / h : 0).toFixed(4) + ')';
    if (nav) nav.classList.toggle('scrolled', window.scrollY > 30);
    if (toTop) toTop.classList.toggle('show', window.scrollY > 700);
    if (stRows.length === 2 && !reduceMotion) {
      var sr = statement.getBoundingClientRect();
      var sp = (window.innerHeight - sr.top) / (window.innerHeight + sr.height);
      if (sp > -0.1 && sp < 1.1) {
        sp = Math.max(0, Math.min(1, sp)) - 0.5;
        stRows[0].style.transform = 'translateX(' + (sp * -160).toFixed(1) + 'px)';
        stRows[1].style.transform = 'translateX(' + (sp * 160).toFixed(1) + 'px)';
      }
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  if (reduceMotion || !finePointer) return;

  /* ---------- mouse light + custom cursor ---------- */
  var spot = document.querySelector('.spot');
  var mx = window.innerWidth / 2, my = window.innerHeight / 3, sx = mx, sy = my;
  window.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; var b = document.querySelector('.bg'); if (b) b.classList.add('hot'); }, { passive: true });
  document.addEventListener('mouseleave', function () { var b = document.querySelector('.bg'); if (b) b.classList.remove('hot'); });
  (function loop() {
    sx += (mx - sx) * 0.12; sy += (my - sy) * 0.12;
    var bgEl = document.querySelector('.bg'); if (bgEl) { bgEl.style.setProperty('--gx', sx.toFixed(0) + 'px'); bgEl.style.setProperty('--gy', sy.toFixed(0) + 'px'); } if (spot) spot.style.transform = 'translate(' + (sx - 300).toFixed(1) + 'px,' + (sy - 300).toFixed(1) + 'px)';
    requestAnimationFrame(loop);
  })();
  var cursor = document.querySelector('.cursor');
  if (cursor) {
    var cLabel = cursor.querySelector('b'), cx = mx, cy = my;
    cursor.classList.add('is-hidden');
    window.addEventListener('mousemove', function first(e) {
      cx = e.clientX; cy = e.clientY; cursor.classList.remove('is-hidden');
      window.removeEventListener('mousemove', first);
    });
    (function cLoop() {
      cx += (mx - cx) * 0.3; cy += (my - cy) * 0.3;
      cursor.style.transform = 'translate(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px)';
      requestAnimationFrame(cLoop);
    })();
    document.addEventListener('mouseover', function (e) {
      var t = e.target, lbl = '';
      if (t.closest('.work-card')) lbl = 'View';
      else if (t.closest('.st-words')) lbl = 'Paint';
      cursor.classList.toggle('is-label', !!lbl);
      cursor.classList.toggle('is-link', !lbl && !!t.closest('a, button'));
      cLabel.textContent = lbl;
    });
    document.addEventListener('mouseleave', function () { cursor.classList.add('is-hidden'); });
    document.addEventListener('mouseenter', function () { cursor.classList.remove('is-hidden'); });
  }

  /* ---------- magnetic buttons + 3D tilt ---------- */
  document.querySelectorAll('.magnetic').forEach(function (btn) {
    btn.addEventListener('mousemove', function (e) {
      var r = btn.getBoundingClientRect();
      btn.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.25).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.35).toFixed(1) + 'px)';
    });
    btn.addEventListener('mouseleave', function () { btn.style.transform = ''; });
  });
  function tiltOn(el, max, lift) {
    el.addEventListener('mousemove', function (e) {
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = 'perspective(900px) translateY(' + lift + 'px) rotateX(' + (-y * max).toFixed(2) + 'deg) rotateY(' + (x * max).toFixed(2) + 'deg)';
      el.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%');
      el.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
    });
    el.addEventListener('mouseenter', function () { el.style.transitionDelay = '0s'; });
    el.addEventListener('mouseleave', function () { el.style.transform = ''; });
  }
  document.querySelectorAll('.work-card').forEach(function (el) { tiltOn(el, 10, -6); });
  document.querySelectorAll('.svc').forEach(function (el) { tiltOn(el, 7, -6); });

  var area = document.querySelector('.hh-visual');
  if (stageEl && area) {
    area.addEventListener('mousemove', function (e) {
      var r = area.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      stageEl.style.transform = 'perspective(1000px) rotateX(' + (-y * 8).toFixed(2) + 'deg) rotateY(' + (x * 12).toFixed(2) + 'deg)';
      stageEl.style.setProperty('--px', (x * 2).toFixed(3));
      stageEl.style.setProperty('--py', (y * 2).toFixed(3));
    });
    area.addEventListener('mouseleave', function () {
      stageEl.style.transform = ''; stageEl.style.setProperty('--px', 0); stageEl.style.setProperty('--py', 0);
    });
  }
})();

(function(){var s=document.getElementById('slTrack'),v=document.getElementById('viewer');if(!s||!v)return;var im=v.querySelector('img');
s.addEventListener('click',function(e){var b=e.target.closest('.sl-item');if(!b)return;im.src=b.dataset.src;v.classList.add('open');v.querySelector('.x').focus()});
function c(){v.classList.remove('open')}v.addEventListener('click',function(e){if(e.target!==im)c()});document.addEventListener('keydown',function(e){if(e.key==='Escape')c()});})();

(function(){
'use strict';
    function initContactForm() {
        const form = document.getElementById('contactForm');
        if (!form) return;

        const nameInput = document.getElementById('contactName');
        const emailInput = document.getElementById('contactEmail');
        const subjectInput = document.getElementById('contactSubject');
        const messageInput = document.getElementById('contactMessage');
        const submitBtn = document.getElementById('contactSubmitBtn');
        const statusEl = document.getElementById('contactFormStatus');

        const nameError = document.getElementById('nameError');
        const emailError = document.getElementById('emailError');
        const subjectError = document.getElementById('subjectError');
        const messageError = document.getElementById('messageError');

        function clearErrors() {
            [nameInput, emailInput, subjectInput, messageInput].forEach(input => {
                if (input) input.classList.remove('is-invalid');
            });
            [nameError, emailError, subjectError, messageError].forEach(el => {
                if (el) el.textContent = '';
            });
            if (statusEl) {
                statusEl.className = 'form-status-msg';
                statusEl.textContent = '';
            }
        }

        // Live error clearing as user types
        [nameInput, emailInput, subjectInput, messageInput].forEach(input => {
            if (!input) return;
            input.addEventListener('input', () => {
                input.classList.remove('is-invalid');
                const errorSpan = input.parentElement ? input.parentElement.querySelector('.form-error-hint') : null;
                if (errorSpan) errorSpan.textContent = '';
            });
        });

        function validateEmail(email) {
            return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
        }

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearErrors();

            const name = (nameInput?.value || '').trim();
            const email = (emailInput?.value || '').trim();
            const subject = (subjectInput?.value || '').trim();
            const message = (messageInput?.value || '').trim();

            let hasError = false;
            let firstInvalidEl = null;

            if (!name || name.length < 2) {
                hasError = true;
                if (nameInput) nameInput.classList.add('is-invalid');
                if (nameError) nameError.textContent = 'Please enter your full name (at least 2 characters).';
                if (!firstInvalidEl) firstInvalidEl = nameInput;
            }

            if (!email || !validateEmail(email)) {
                hasError = true;
                if (emailInput) emailInput.classList.add('is-invalid');
                if (emailError) emailError.textContent = 'Please provide a valid email address.';
                if (!firstInvalidEl) firstInvalidEl = emailInput;
            }

            if (!subject || subject.length < 3) {
                hasError = true;
                if (subjectInput) subjectInput.classList.add('is-invalid');
                if (subjectError) subjectError.textContent = 'Please specify the project subject or inquiry.';
                if (!firstInvalidEl) firstInvalidEl = subjectInput;
            }

            if (!message || message.length < 10) {
                hasError = true;
                if (messageInput) messageInput.classList.add('is-invalid');
                if (messageError) messageError.textContent = 'Please provide a brief message description (at least 10 characters).';
                if (!firstInvalidEl) firstInvalidEl = messageInput;
            }

            if (hasError) {
                if (firstInvalidEl) firstInvalidEl.focus();
                return;
            }

            // Set loading state
            const originalBtnContent = submitBtn ? submitBtn.innerHTML : '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<span>Sending message...</span> ';
            }
            if (statusEl) {
                statusEl.className = 'form-status-msg';
                statusEl.innerHTML = 'Transmitting your message securely...';
            }

            const targetEmail = 'mohned.mahmoud772@gmail.com';

            try {
                // Real submission to FormSubmit AJAX endpoint
                const response = await fetch(`https://formsubmit.co/ajax/${targetEmail}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify({
                        name: name,
                        email: email,
                        _subject: `Portfolio Inquiry: ${subject} (${name})`,
                        message: message,
                        _template: 'table'
                    })
                });

                if (response.ok) {
                    if (statusEl) {
                        statusEl.className = 'form-status-msg success';
                        statusEl.innerHTML = 'Message sent successfully! Muhannad will get back to you promptly.';
                    }
                    form.reset();
                } else {
                    throw new Error('Service responded with non-200 status');
                }
            } catch (err) {
                // If network is offline, CORS-restricted, or blocked: fallback to prefilled mailto
                // NON-DECEPTIVE: Explicitly tell user their email client was triggered
                if (statusEl) {
                    statusEl.className = 'form-status-msg';
                    statusEl.innerHTML = 'Network transmission restricted. Launching your email client...';
                }

                const mailtoUrl = `mailto:${targetEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
                    `From: ${name} (${email})\n\nMessage:\n${message}`
                )}`;

                setTimeout(() => {
                    window.location.href = mailtoUrl;
                }, 400);
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnContent;
                }
            }
        });
    }

    /* ==========================================================================
       6. ACCESSIBLE CLIPBOARD COPY WITH FEEDBACK
       ========================================================================== */
    function initClipboardCopy() {
        const copyBar = document.getElementById('emailCopyBar');
        const copyBtn = document.getElementById('copyBtn');
        const toast = document.getElementById('toastNotice');
        const toastMsg = document.getElementById('toastMsg');
        let toastTimeout = null;

        function triggerCopy(textToCopy) {
            function showToast(msg) {
                if (toastMsg) toastMsg.textContent = msg;
                if (toast) {
                    toast.classList.add('show');
                    clearTimeout(toastTimeout);
                    toastTimeout = setTimeout(() => {
                        toast.classList.remove('show');
                    }, 3200);
                }
            }

            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(textToCopy)
                    .then(() => showToast(`Copied to clipboard: ${textToCopy}`))
                    .catch(() => fallbackCopy(textToCopy));
            } else {
                fallbackCopy(textToCopy);
            }

            function fallbackCopy(text) {
                try {
                    const tempInput = document.createElement('input');
                    tempInput.value = text;
                    tempInput.setAttribute('readonly', '');
                    tempInput.style.position = 'absolute';
                    tempInput.style.left = '-9999px';
                    document.body.appendChild(tempInput);
                    tempInput.select();
                    document.execCommand('copy');
                    document.body.removeChild(tempInput);
                    showToast(`Copied to clipboard: ${text}`);
                } catch (e) {
                    showToast(`Email: ${text}`);
                }
            }
        }

        if (copyBar) {
            const email = copyBar.getAttribute('data-email') || 'mohned.mahmoud772@gmail.com';
            copyBar.addEventListener('click', () => triggerCopy(email));
        }

        if (copyBtn) {
            copyBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                triggerCopy('mohned.mahmoud772@gmail.com');
            });
        }
    }


    function initMobileNav() {
        const toggle = document.getElementById('mobileToggle');
        const header = document.querySelector('.site-header');
        const navContainer = document.querySelector('.nav-container');
        const menu = document.getElementById('navMenu');
        if (!toggle || !menu || !navContainer) return;

        function toggleMenu() {
            const isCurrentlyOpen = navContainer.classList.contains('nav-open');
            const willOpen = !isCurrentlyOpen;

            navContainer.classList.toggle('nav-open', willOpen);
            toggle.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            toggle.setAttribute('aria-label', willOpen ? 'Close Navigation Menu' : 'Open Navigation Menu');
        }

        function closeMenu() {
            if (navContainer.classList.contains('nav-open')) {
                navContainer.classList.remove('nav-open');
                toggle.setAttribute('aria-expanded', 'false');
                toggle.setAttribute('aria-label', 'Open Navigation Menu');
            }
        }

        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleMenu();
        });

        // Close on nav link click
        menu.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => closeMenu());
        });

        // Close when clicking outside header
        document.addEventListener('click', (e) => {
            if (header && !header.contains(e.target)) {
                closeMenu();
            }
        });

        // Close on Escape key
        window.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeMenu();
            }
        });

        // Close on resize across mobile breakpoint
        window.addEventListener('resize', () => {
            if (window.innerWidth > 960) {
                closeMenu();
            }
        }, { passive: true });
    }
initContactForm(); initClipboardCopy(); initMobileNav();
document.querySelectorAll('[data-pick]').forEach(function(a){a.addEventListener('click',function(){var s=document.getElementById('contactSubject');if(s&&!s.value)s.value=a.getAttribute('data-pick')+' project';});});
var v=document.getElementById('reel1'),ph=document.getElementById('phone1'),pl=document.getElementById('reelPlay'),sn=document.getElementById('reelSnd');
if(v&&ph){var bar=ph.querySelector('.reel-bar i');
function play(){var p=v.play();if(p&&p.catch)p.catch(function(){});}
function sync(){ph.classList.toggle('playing',!v.paused);}
v.addEventListener('play',sync);v.addEventListener('pause',sync);
v.addEventListener('timeupdate',function(){if(v.duration)bar.style.transform='scaleX('+(v.currentTime/v.duration)+')';});
ph.addEventListener('click',function(e){if(e.target.closest('.reel-snd'))return;if(v.paused)play();else v.pause();});
if(sn)sn.addEventListener('click',function(){v.muted=!v.muted;sn.setAttribute('aria-pressed',String(!v.muted));sn.setAttribute('aria-label',v.muted?'Turn sound on':'Turn sound off');});
if('IntersectionObserver' in window)new IntersectionObserver(function(en){en.forEach(function(x){if(!x.isIntersecting&&!v.paused)v.pause();});},{threshold:.2}).observe(ph);}
})();


/* ===== v7: sketchbook auto-slider + live footer clock ===== */
(function(){
'use strict';
var sl=document.getElementById('slider');
if(sl){
  var track=document.getElementById('slTrack'),view=track.parentNode,items=[].slice.call(track.children),
      dotsEl=document.getElementById('slDots'),nowEl=document.getElementById('slNow'),allEl=document.getElementById('slAll'),
      prev=document.getElementById('slPrev'),next=document.getElementById('slNext'),
      reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      steps=[],cur=0,timer=null,hover=false,visible=false,INTERVAL=2000;
  function build(){
    var max=Math.max(0,track.scrollWidth-view.clientWidth),seen={};steps=[];
    items.forEach(function(it){var t=Math.min(it.offsetLeft,max);t=Math.round(t);if(!seen[t]){seen[t]=1;steps.push(t);}});
    if(!steps.length)steps=[0];
    dotsEl.innerHTML='';
    steps.forEach(function(_,i){var d=document.createElement('i');d.addEventListener('click',function(){go(i,true)});dotsEl.appendChild(d);});
    if(cur>=steps.length)cur=0;
    allEl.textContent=('0'+steps.length).slice(-2);
    go(cur,false);
  }
  function go(i,user){
    cur=(i+steps.length)%steps.length;
    track.style.transform='translate3d('+(-steps[cur])+'px,0,0)';
    var d=dotsEl.children;for(var k=0;k<d.length;k++)d[k].className=k===cur?'on':'';
    nowEl.textContent=('0'+(cur+1)).slice(-2);
    if(user)restart();
  }
  function stop(){clearInterval(timer);timer=null}
  function start(){stop();if(reduce||hover||!visible||document.hidden)return;timer=setInterval(function(){go(cur+1,false)},INTERVAL)}
  function restart(){start()}
  prev.addEventListener('click',function(){go(cur-1,true)});
  next.addEventListener('click',function(){go(cur+1,true)});
  sl.addEventListener('mouseenter',function(){hover=true;stop()});
  sl.addEventListener('mouseleave',function(){hover=false;start()});
  sl.addEventListener('focusin',function(){hover=true;stop()});
  sl.addEventListener('focusout',function(){hover=false;start()});
  document.addEventListener('visibilitychange',start);
  var sx=null;
  track.addEventListener('touchstart',function(e){sx=e.touches[0].clientX;hover=true;stop()},{passive:true});
  track.addEventListener('touchend',function(e){if(sx!==null){var dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>40)go(cur+(dx<0?1:-1),true);}sx=null;hover=false;start()},{passive:true});
  if('IntersectionObserver' in window){new IntersectionObserver(function(en){visible=en[0].isIntersecting;start()},{threshold:.25}).observe(sl);}else{visible=true;}
  var rt;window.addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(build,150)});
  window.addEventListener('load',build);
  build();start();
}
var ck=document.getElementById('liveClock');
if(ck){
  var f=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true});
  var fz=new Intl.DateTimeFormat('en-US',{timeZone:'Africa/Cairo',timeZoneName:'shortOffset'});
  function tick(){var d=new Date(),z='EET';try{var p=fz.formatToParts(d).filter(function(x){return x.type==='timeZoneName'})[0];if(p&&/\+3/.test(p.value))z='EEST';}catch(e){}
    ck.textContent='GIZA, EGYPT \u2022 '+f.format(d)+' ('+z+')';}
  tick();setInterval(tick,1000);
}
var yr=document.getElementById('yr');if(yr)yr.textContent=new Date().getFullYear();
})();
