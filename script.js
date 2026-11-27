(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const body = document.body;

  /* ---------- intro ---------- */
  const start = () => {
    body.classList.remove('is-loading');
    setTimeout(() => body.classList.add('ready'), reduce ? 0 : 250);
  };
  if (reduce) start();
  else window.addEventListener('load', () => setTimeout(start, 900));
  setTimeout(start, 3500); // safety net

  /* ---------- split quote into words ---------- */
  const q = $('[data-scrub-words]');
  if (q) {
    const words = q.textContent.trim().split(/\s+/);
    const from = +(q.dataset.redFrom || 999);
    q.innerHTML = words.map((w, i) => `<span class="w${i >= from ? ' r' : ''}">${w}</span>`).join(' ');
  }
  const qWords = q ? $$('.w', q) : [];

  /* ---------- reveal on view ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const sibs = el.parentElement ? $$(':scope > .reveal', el.parentElement) : [];
      const idx = Math.max(0, sibs.indexOf(el));
      el.style.transitionDelay = `${Math.min(idx, 5) * 90}ms`;
      el.classList.add('in');
      io.unobserve(el);
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, [data-clip]').forEach((el) => io.observe(el));

  /* ---------- counters ---------- */
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const el = e.target;
      const end = +el.dataset.count;
      const from = el.hasAttribute('data-plain') ? 1900 : 0;
      const dur = 1800;
      const t0 = performance.now();
      const tick = (t) => {
        const p = clamp((t - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(from + (end - from) * eased);
        if (p < 1) requestAnimationFrame(tick);
      };
      if (!reduce) requestAnimationFrame(tick);
      countIO.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  /* ---------- nav ---------- */
  const nav = $('#nav');
  const burger = $('.nav__burger');
  const menu = $('#menu');
  const setMenu = (open) => {
    body.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    menu.setAttribute('aria-hidden', !open);
  };
  burger.addEventListener('click', () => setMenu(!body.classList.contains('menu-open')));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));

  const navLinks = $$('.nav__links a');
  const sections = navLinks.map((a) => $(a.getAttribute('href')));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((s) => s && spy.observe(s));

  /* prefill form topic from CTA */
  $$('[data-topic]').forEach((a) => a.addEventListener('click', () => {
    const r = $(`.topics input[value="${a.dataset.topic}"]`);
    if (r) r.checked = true;
  }));

  /* ---------- contact form (AJAX with friendly fallback) ---------- */
  const form = $('form[name=contact]');
  if (form) form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button[type=submit]', form);
    const label = btn.innerHTML;
    btn.disabled = true; btn.textContent = 'Sending…';
    try {
      const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams(new FormData(form)).toString() });
      if (!res.ok) throw new Error(res.status);
      location.href = '/thanks.html';
    } catch (err) {
      btn.disabled = false; btn.innerHTML = label;
      let note = $('.form__note', form);
      if (!note) { note = document.createElement('p'); note.className = 'form__note'; form.appendChild(note); }
      note.innerHTML = 'Bob Robb would love to hear from you directly — please call or text <a href="tel:+12484313612">248-431-3612</a>.';
    }
  });

  /* ---------- scroll-driven effects ---------- */
  const bar = $('.progress i');
  const hero = $('.hero');
  const portrait = $('.hero__frame img');
  const seats = $('.seats');
  const seatItems = seats ? $$('li', seats) : [];
  const how = $('.how');
  const steps = $$('.step');
  const footBig = $('.footer__big');
  const track = $('.ticker__track');
  let lastY = scrollY, vel = 0, tickX = 0, ticking = false;

  const onScroll = () => {
    const y = scrollY, vh = innerHeight;
    const docH = document.documentElement.scrollHeight - vh;
    bar.style.transform = `scaleX(${clamp(y / docH)})`;

    // nav state
    nav.classList.toggle('scrolled', y > 40);
    if (!body.classList.contains('menu-open')) nav.classList.toggle('hide', y > lastY && y > vh * 0.8);
    vel = y - lastY;
    lastY = y;
    if (reduce) return;


    // quote words
    if (qWords.length) {
      const r = q.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35));
      const n = Math.round(p * qWords.length);
      qWords.forEach((w, i) => w.classList.toggle('on', i < n));
    }

    // portrait parallax
    if (portrait) {
      const r = portrait.parentElement.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh) portrait.style.translate = `0 ${(r.top - vh / 2) * -0.06}px`;
    }

    // career line
    if (seats) {
      const r = seats.getBoundingClientRect();
      const p = clamp((vh * 0.7 - r.top) / r.height);
      seats.style.setProperty('--fill', p);
      seatItems.forEach((li, i) => li.classList.toggle('lit', p >= (i + 0.5) / seatItems.length));
    }

    // pinned steps
    if (how && innerWidth > 820) {
      const r = how.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - vh));
      how.style.setProperty('--p', p);
      const active = Math.min(steps.length - 1, Math.floor(p * steps.length * 0.999));
      steps.forEach((s, i) => {
        s.classList.toggle('on', i === active);
        s.classList.toggle('done', i < active);
      });
    }

    // footer wordmark fill
    if (footBig) {
      footBig.style.setProperty('--f', clamp(1 - (docH - y) / (vh * 0.55)) * 100 + '%');
    }
  };
  addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(() => { onScroll(); ticking = false; }); ticking = true; }
  }, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();

  /* ---------- velocity ticker ---------- */
  if (track && !reduce) {
    track.innerHTML += track.innerHTML;
    let half = track.scrollWidth / 2, boost = 0;
    addEventListener('resize', () => { half = track.scrollWidth / 2; });
    const loop = () => {
      boost += (vel - boost) * 0.08;
      vel *= 0.9;
      const speed = 0.95 + Math.min(Math.abs(boost) * 0.25, 12);
      tickX -= speed * (boost < -0.5 ? -1 : 1);
      if (tickX <= -half) tickX += half;
      if (tickX > 0) tickX -= half;
      track.style.transform = `translate3d(${tickX}px,0,0) skewX(${clamp(-boost * 0.15, -8, 8)}deg)`;
      requestAnimationFrame(loop);
    };
    loop();
  }

  /* ---------- 3D tilt cards ---------- */
  if (finePointer && !reduce) {
    $$('[data-tilt]').forEach((c) => {
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        c.style.transform = `rotateY(${(px - 0.5) * 10}deg) rotateX(${(0.5 - py) * 8}deg) translateY(-6px)`;
        c.style.setProperty('--mx', px * 100 + '%');
        c.style.setProperty('--my', py * 100 + '%');
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });

    /* magnetic buttons */
    $$('[data-magnetic]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.18}px,${(e.clientY - r.top - r.height / 2) * 0.28}px)`;
      });
      b.addEventListener('pointerleave', () => { b.style.transform = ''; });
      b.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1), color .45s, border-color .45s';
    });

    /* cursor */
    const cur = $('.cursor');
    let cx = -100, cy = -100, x = -100, y = -100;
    addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; cur.classList.add('on'); });
    document.addEventListener('pointerleave', () => cur.classList.remove('on'));
    $$('a, button, label, [data-tilt]').forEach((el) => {
      el.addEventListener('pointerenter', () => cur.classList.add('hover'));
      el.addEventListener('pointerleave', () => cur.classList.remove('hover'));
    });
    const follow = () => {
      cx += (x - cx) * 0.2; cy += (y - cy) * 0.2;
      cur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
      requestAnimationFrame(follow);
    };
    follow();
  }
})();
