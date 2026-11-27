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
  const heroBg = $('.hero__bg');
  const hero = $('.hero');
  const portrait = $('.about__frame img');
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

    // hero parallax
    if (y < hero.offsetHeight) heroBg.style.transform = `translate3d(0,${y * 0.35}px,0)`;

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

  /* ---------- hero light streaks ---------- */
  const cv = $('.hero__streaks');
  if (cv && !reduce) {
    const ctx = cv.getContext('2d');
    let w, h, dpr, vx, vy, streaks = [];
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      vx = w * 0.7; vy = h * 0.42; // vanishing point, matches photo
    };
    const make = () => {
      const red = Math.random() < 0.55;
      const ang = 0.04 + Math.pow(Math.random(), 1.4) * 0.42; // radians below horizontal, heading left
      return { ang, d: Math.random() * 0.15, sp: 0.004 + Math.random() * 0.012, len: 0.08 + Math.random() * 0.22,
        red, a: 0.35 + Math.random() * 0.5, wd: 0.6 + Math.random() * 1.4 };
    };
    size();
    streaks = Array.from({ length: innerWidth < 700 ? 22 : 46 }, () => { const s = make(); s.d = Math.random(); return s; });
    addEventListener('resize', size);
    let mx = 0, my = 0, tx = 0, ty = 0, visible = true;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(cv);
    if (finePointer) hero.addEventListener('pointermove', (e) => { tx = (e.clientX / w - 0.5) * 40; ty = (e.clientY / h - 0.5) * 24; });
    const R = Math.hypot(innerWidth, innerHeight);
    const draw = () => {
      requestAnimationFrame(draw);
      if (!visible) return;
      mx += (tx - mx) * 0.05; my += (ty - my) * 0.05;
      ctx.clearRect(0, 0, w, h);
      const ox = vx + mx, oy = vy + my;
      for (const s of streaks) {
        s.d += s.sp * (0.4 + s.d * 1.6);
        if (s.d > 1.1) Object.assign(s, make());
        const d1 = Math.pow(s.d, 2) * R, d0 = Math.pow(Math.max(0, s.d - s.len), 2) * R;
        const cx = Math.cos(s.ang), cy = Math.sin(s.ang);
        // streaks fly from the vanishing point toward the viewer (down and to the left)
        const x0 = ox - cx * d0, y0 = oy + cy * d0;
        const x1 = ox - cx * d1, y1 = oy + cy * d1;
        const g = ctx.createLinearGradient(x0, y0, x1, y1);
        const col = s.red ? '224,41,63' : '225,228,232';
        const fade = Math.min(1, s.d * 3) * s.a;
        g.addColorStop(0, `rgba(${col},0)`);
        g.addColorStop(1, `rgba(${col},${fade})`);
        ctx.strokeStyle = g;
        ctx.lineWidth = s.wd * (0.4 + s.d * 1.8);
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      }
    };
    draw();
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
