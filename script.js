/* ============================================================
   PORTFOLIO — script.js
   ============================================================ */

gsap.registerPlugin(ScrollTrigger);

/* ============================================================
   DOT GRID CURSOR GLOW
   ============================================================ */
(function initDotGlow() {
  if (!window.matchMedia('(hover: hover)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.id    = 'dotGlowCanvas';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  const GRID   = 32;
  const HALF   = GRID / 2;
  const RADIUS = 110;
  const TAU    = Math.PI * 2;
  const hero   = document.querySelector('.hero');

  let W, H, mx = -9999, my = -9999;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize, { passive: true });
  resize();

  document.addEventListener('mousemove', e => { mx = e.clientX; my = e.clientY; });

  (function tick() {
    ctx.clearRect(0, 0, W, H);

    const sx    = window.scrollX;
    const sy    = window.scrollY;
    const heroB = hero ? hero.getBoundingClientRect().bottom : 0;
    const active = my > heroB;

    const g0x = Math.floor((sx - HALF) / GRID);
    const g1x = Math.ceil( (W + sx + HALF) / GRID);
    const g0y = Math.floor((sy - HALF) / GRID);
    const g1y = Math.ceil( (H + sy + HALF) / GRID);

    /* precompute cursor influence range */
    const c0x = active ? Math.floor((mx + sx - RADIUS - HALF) / GRID) : 0;
    const c1x = active ? Math.ceil( (mx + sx + RADIUS - HALF) / GRID) : -1;
    const c0y = active ? Math.floor((my + sy - RADIUS - HALF) / GRID) : 0;
    const c1y = active ? Math.ceil( (my + sy + RADIUS - HALF) / GRID) : -1;

    /* build a quick set of which grid cells are near cursor */
    const near = new Set();
    if (active) {
      for (let gx = c0x; gx <= c1x; gx++) {
        for (let gy = c0y; gy <= c1y; gy++) {
          const vx   = gx * GRID + HALF - sx;
          const vy   = gy * GRID + HALF - sy;
          const dist = Math.hypot(vx - mx, vy - my);
          if (dist < RADIUS) near.set ? near.add(`${gx},${gy}`) : null;
          near[`${gx},${gy}`] = dist;
        }
      }
    }

    /* --- pass 1: static dots (batched) --- */
    ctx.beginPath();
    for (let gx = g0x; gx <= g1x; gx++) {
      for (let gy = g0y; gy <= g1y; gy++) {
        if (near[`${gx},${gy}`] !== undefined) continue; /* drawn in pass 2 */
        const vx = gx * GRID + HALF - sx;
        const vy = gy * GRID + HALF - sy;
        ctx.moveTo(vx + 1, vy);
        ctx.arc(vx, vy, 1, 0, TAU);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,0.055)';
    ctx.fill();

    /* --- pass 2: shape-shifted dots near cursor --- */
    for (let gx = c0x; gx <= c1x; gx++) {
      for (let gy = c0y; gy <= c1y; gy++) {
        const dist = near[`${gx},${gy}`];
        if (dist === undefined || dist >= RADIUS) continue;

        const vx    = gx * GRID + HALF - sx;
        const vy    = gy * GRID + HALF - sy;
        const t     = 1 - dist / RADIUS;
        const ease  = t * t * (3 - 2 * t);
        const angle = Math.atan2(vy - my, vx - mx);

        /* elongate radially away from cursor */
        const rMajor = 1 + ease * 3.5;
        const rMinor = Math.max(0.4, 1 - ease * 0.5);
        const alpha  = 0.055 + ease * 0.18;

        ctx.beginPath();
        ctx.ellipse(vx, vy, rMajor, rMinor, angle, 0, TAU);
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(3)})`;
        ctx.fill();
      }
    }

    requestAnimationFrame(tick);
  }());
}());

/* ============================================================
   DOT GRID — MOBILE GYRO VERSION
   ============================================================ */
(function initDotGlowMobile() {
  if (!window.matchMedia('(hover: none)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.id    = 'dotGlowCanvas';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  const GRID = 32;
  const HALF = GRID / 2;
  const TAU  = Math.PI * 2;

  let W, H;
  let targetAngle  = 0;
  let targetAmount = 0;
  let smoothAngle  = 0;
  let smoothAmount = 0;

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize, { passive: true });
  resize();

  function onOrientation(e) {
    const gamma = e.gamma || 0;
    const beta  = (e.beta  || 90) - 90; /* 0 when upright */
    targetAngle  = Math.atan2(gamma, -beta);
    targetAmount = Math.min(Math.sqrt(gamma * gamma + beta * beta) / 25, 1);
  }

  function startGyro() {
    window.addEventListener('deviceorientation', onOrientation, { passive: true });
  }

  if (window.DeviceOrientationEvent &&
      typeof DeviceOrientationEvent.requestPermission !== 'function') {
    startGyro(); /* Android / non-iOS — no permission needed */
  }

  (function tick() {
    ctx.clearRect(0, 0, W, H);

    /* smooth tilt values */
    let da = targetAngle - smoothAngle;
    if (da >  Math.PI) da -= Math.PI * 2;
    if (da < -Math.PI) da += Math.PI * 2;
    smoothAngle  += da * 0.07;
    smoothAmount += (targetAmount - smoothAmount) * 0.07;

    const sx     = window.scrollX;
    const sy     = window.scrollY;
    const rMajor = 1 + smoothAmount * 3.5;
    const rMinor = Math.max(0.4, 1 - smoothAmount * 0.55);
    const alpha  = (0.055 + smoothAmount * 0.12).toFixed(3);

    const g0x = Math.floor((sx - HALF) / GRID);
    const g1x = Math.ceil( (W + sx + HALF) / GRID);
    const g0y = Math.floor((sy - HALF) / GRID);
    const g1y = Math.ceil( (H + sy + HALF) / GRID);

    /* all dots share the same shape — single batched fill */
    ctx.beginPath();
    for (let gx = g0x; gx <= g1x; gx++) {
      for (let gy = g0y; gy <= g1y; gy++) {
        const vx = gx * GRID + HALF - sx;
        const vy = gy * GRID + HALF - sy;
        ctx.moveTo(vx + rMajor, vy);
        ctx.ellipse(vx, vy, rMajor, rMinor, smoothAngle, 0, TAU);
      }
    }
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fill();

    requestAnimationFrame(tick);
  }());
}());

/* ============================================================
   SCROLL PROGRESS LINE
   ============================================================ */
(function initScrollLine() {
  const fill = document.getElementById('scrollFill');
  if (!fill) return;

  function update() {
    const scrolled  = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct       = docHeight > 0 ? Math.min(scrolled / docHeight * 100, 100) : 0;
    fill.style.height = pct + '%';
  }

  window.addEventListener('scroll', update, { passive: true });
  update();
}());

/* ============================================================
   CUSTOM CURSOR
   ============================================================ */
(function initCursor() {
  if (!window.matchMedia('(hover: hover)').matches) return;
  const cursor = document.getElementById('cursor');
  if (!cursor) return;

  gsap.set(cursor, { opacity: 0 });

  document.addEventListener('mousemove', e => {
    gsap.to(cursor, { x: e.clientX, y: e.clientY, duration: 0.14, ease: 'power2.out', opacity: 1 });
  });
  document.addEventListener('mouseleave', () => gsap.to(cursor, { opacity: 0, duration: 0.3 }));

  document.querySelectorAll('a, button, .card, .hustle__item, .featured-card').forEach(el => {
    el.addEventListener('mouseenter', () => gsap.to(cursor, { width: 32, height: 32, duration: 0.22, ease: 'power2.out' }));
    el.addEventListener('mouseleave', () => gsap.to(cursor, { width: 10, height: 10, duration: 0.22, ease: 'power2.out' }));
  });
})();

/* ============================================================
   HERO INTERACTIVE CANVAS — particle constellation
   ============================================================ */
(function initHeroCanvas() {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'heroCanvas';
  hero.prepend(canvas);
  const ctx = canvas.getContext('2d');

  const ACCENT      = { r: 0, g: 200, b: 255 };
  const CONNECT_R   = 160;
  const REPEL_R     = 200;
  const REPEL_F     = 5.5;
  const PARTICLE_N  = () => Math.min(140, Math.floor((canvas.width * canvas.height) / 5500));

  let W, H, particles;
  const mouse = { x: -9999, y: -9999 };

  class Particle {
    constructor() { this.init(); }
    init() {
      this.ox = Math.random() * W;
      this.oy = Math.random() * H;
      this.x  = this.ox;
      this.y  = this.oy;
      this.vx = (Math.random() - 0.5) * 0.25;
      this.vy = (Math.random() - 0.5) * 0.25;
      this.r  = Math.random() * 1.8 + 0.6;
      this.a  = Math.random() * 0.55 + 0.25;
    }
    update() {
      /* drift origin */
      this.ox += this.vx;
      this.oy += this.vy;
      if (this.ox < 0 || this.ox > W) this.vx *= -1;
      if (this.oy < 0 || this.oy > H) this.vy *= -1;

      /* mouse repel */
      const dx   = this.x - mouse.x;
      const dy   = this.y - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < REPEL_R && dist > 0) {
        const force = ((REPEL_R - dist) / REPEL_R) * REPEL_F;
        this.x += (dx / dist) * force;
        this.y += (dy / dist) * force;
      }

      /* ease back to drifting origin */
      this.x += (this.ox - this.x) * 0.04;
      this.y += (this.oy - this.y) * 0.04;
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${ACCENT.r},${ACCENT.g},${ACCENT.b},${this.a})`;
      ctx.fill();
    }
  }

  function resize() {
    W = canvas.width  = hero.offsetWidth;
    H = canvas.height = hero.offsetHeight;
  }

  function build() {
    resize();
    particles = Array.from({ length: PARTICLE_N() }, () => new Particle());
  }

  function drawConnections() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx   = particles[i].x - particles[j].x;
        const dy   = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CONNECT_R) {
          const alpha = (1 - dist / CONNECT_R) * 0.35;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(${ACCENT.r},${ACCENT.g},${ACCENT.b},${alpha})`;
          ctx.lineWidth   = 0.6;
          ctx.stroke();
        }
      }
    }
  }

  /* subtle glow that follows the mouse inside the hero */
  function drawMouseGlow() {
    if (mouse.x < 0 || mouse.x > W) return;
    const grad = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 300);
    grad.addColorStop(0,   'rgba(0,200,255,0.10)');
    grad.addColorStop(1,   'rgba(0,200,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  function loop() {
    ctx.clearRect(0, 0, W, H);
    drawMouseGlow();
    drawConnections();
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(loop);
  }

  hero.addEventListener('mousemove', e => {
    const r = hero.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });
  hero.addEventListener('mouseleave', () => { mouse.x = -9999; mouse.y = -9999; });

  /* touch — same repel interaction as mouse on desktop */
  hero.addEventListener('touchmove', e => {
    const r = hero.getBoundingClientRect();
    const t = e.touches[0];
    mouse.x = t.clientX - r.left;
    mouse.y = t.clientY - r.top;
  }, { passive: true });
  hero.addEventListener('touchend', () => { mouse.x = -9999; mouse.y = -9999; });

  window.addEventListener('resize', build);
  build();
  loop();
})();

/* ============================================================
   GYROSCOPE ORB PARALLAX — mobile tilt effect
   ============================================================ */
(function initGyroscope() {
  if (!window.DeviceOrientationEvent) return;
  if (!window.matchMedia('(hover: none)').matches) return;

  const orb1 = document.querySelector('.hero__orb--1');
  const orb2 = document.querySelector('.hero__orb--2');
  if (!orb1 || !orb2) return;

  let baseB = null, baseG = null;

  function handleOrientation(e) {
    if (e.beta === null || e.gamma === null) return;
    if (baseB === null) { baseB = e.beta; baseG = e.gamma; return; }

    const dx = Math.max(-1, Math.min(1, (e.gamma - baseG) / 25));
    const dy = Math.max(-1, Math.min(1, (e.beta  - baseB) / 25));

    gsap.to(orb1, { x: dx * 50, y: dy * 35, duration: 1.4, ease: 'power2.out', overwrite: true });
    gsap.to(orb2, { x: dx * -30, y: dy * 22, duration: 1.8, ease: 'power2.out', overwrite: true });
  }

  /* iOS 13+ requires permission via user gesture */
  if (typeof DeviceOrientationEvent.requestPermission === 'function') {
    const hero = document.querySelector('.hero');
    if (!hero) return;
    hero.addEventListener('touchstart', function ask() {
      DeviceOrientationEvent.requestPermission()
        .then(state => { if (state === 'granted') window.addEventListener('deviceorientation', handleOrientation, { passive: true }); })
        .catch(() => {});
      hero.removeEventListener('touchstart', ask);
    }, { once: true });
  } else {
    window.addEventListener('deviceorientation', handleOrientation, { passive: true });
  }
}());

/* ============================================================
   NAV — scroll blur + mobile menu
   ============================================================ */
(function initNav() {
  const nav = document.getElementById('nav');
  if (!nav) return;

  ScrollTrigger.create({
    start: 'top -60',
    onUpdate: self => nav.classList.toggle('scrolled', self.progress > 0)
  });

  const burger     = document.getElementById('navBurger');
  const mobileMenu = document.getElementById('navMobile');
  if (!burger || !mobileMenu) return;

  burger.addEventListener('click', () => {
    const open = mobileMenu.classList.toggle('open');
    burger.classList.toggle('open', open);
  });
  document.querySelectorAll('.nav__mobile-link').forEach(l => {
    l.addEventListener('click', () => {
      mobileMenu.classList.remove('open');
      burger.classList.remove('open');
    });
  });
})();

/* ============================================================
   HERO NAME SCRAMBLE
   ============================================================ */
function scrambleLine(el, delay = 0) {
  const CHARS    = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const target   = el.dataset.text || el.textContent.trim();
  const INTERVAL = 38;   /* ms per frame */
  const SETTLE   = 9;    /* random frames before a char locks */

  /* each char settles left-to-right with a stagger */
  const settleAt = target.split('').map((ch, i) =>
    ch === ' ' ? 0 : Math.round(i * (SETTLE * 0.65) + SETTLE)
  );
  const totalFrames = Math.max(...settleAt) + 2;
  let frame = 0;

  setTimeout(() => {
    const id = setInterval(() => {
      el.textContent = target.split('').map((ch, i) => {
        if (ch === ' ')            return ' ';
        if (frame >= settleAt[i]) return ch;
        return CHARS[Math.floor(Math.random() * CHARS.length)];
      }).join('');

      if (++frame > totalFrames) {
        el.textContent = target;
        clearInterval(id);
      }
    }, INTERVAL);
  }, delay);
}

/* ============================================================
   HERO ENTRANCE
   ============================================================ */
(function initHero() {
  const tl = gsap.timeline({ delay: 0.2 });

  tl.fromTo('.hero__eyebrow',
    { opacity: 0, y: 16 },
    { opacity: 1, y: 0, duration: 0.75, ease: 'power3.out' }
  )
  .fromTo('.hero__name',
    { opacity: 0 },
    {
      opacity: 1, duration: 0.01,
      onComplete: () => {
        const lines = document.querySelectorAll('.hero__line');
        scrambleLine(lines[0], 0);
        scrambleLine(lines[1], 180);
      }
    },
    '-=0.1'
  )
  .fromTo('.hero__tagline',
    { opacity: 0, y: 20 },
    { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out' },
    '+=0.8'
  )
  .fromTo('.hero__scroll',
    { opacity: 0 },
    { opacity: 1, duration: 0.5 },
    '-=0.3'
  );
})();

/* ============================================================
   TAGLINE ROTATOR
   ============================================================ */
(function initTaglineRotator() {
  const el = document.getElementById('heroTagline');
  if (!el) return;

  const lines = [
    'Building at the intersection of marketing and AI.',
    'Data-driven. AI-powered. Ahead of the curve.',
    'From strategy to execution — faster than ever.'
  ];
  let idx = 0;
  el.textContent = lines[0];

  setInterval(() => {
    gsap.to(el, {
      opacity: 0, y: -10, duration: 0.38, ease: 'power2.in',
      onComplete: () => {
        idx = (idx + 1) % lines.length;
        el.textContent = lines[idx];
        gsap.fromTo(el,
          { opacity: 0, y: 12 },
          { opacity: 1, y: 0,  duration: 0.48, ease: 'power2.out' }
        );
      }
    });
  }, 3600);
})();

/* ============================================================
   COUNT-UP NUMBERS
   ============================================================ */
(function initCountUp() {
  function countUp(el) {
    const target   = parseInt(el.dataset.target, 10);
    const duration = 1200;
    const start    = performance.now();

    function easeInOutQuart(t) {
      return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
    }

    function tick(now) {
      const t     = Math.min((now - start) / duration, 1);
      const eased = easeInOutQuart(t);
      const suffix = el.dataset.suffix || '';
      el.textContent = Math.round(eased * target) + suffix;
      if (t < 1) requestAnimationFrame(tick);
      else el.textContent = target + suffix;
    }
    requestAnimationFrame(tick);
  }

  document.querySelectorAll('.count-up').forEach(el => {
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => countUp(el)
    });
  });
})();

/* ============================================================
   SCROLL REVEALS
   ============================================================ */
(function initScrollAnimations() {

  function reveal(selector, opts = {}) {
    gsap.utils.toArray(selector).forEach((el, i) => {
      gsap.fromTo(el,
        { opacity: 0, y: opts.y ?? 44 },
        {
          opacity: 1,
          y: 0,
          duration: opts.duration ?? 0.85,
          ease: 'power3.out',
          delay: (opts.stagger ?? 0) * i,
          scrollTrigger: {
            trigger: opts.trigger ?? el,
            start: opts.start ?? 'top 88%',
            toggleActions: 'play none none none'
          }
        }
      );
    });
  }

  reveal('.section-label',  { y: 16, duration: 0.6 });
  reveal('.section-heading',{ y: 52, duration: 1.0 });
  reveal('.about__bio',     { y: 28, duration: 0.8 });
  reveal('.about__image',   { y: 64, duration: 1.0 });
  reveal('.stat',           { y: 32, duration: 0.65, stagger: 0.1, trigger: '.about__stats', start: 'top 88%' });
  reveal('.featured-card',  { y: 64, duration: 1.0 });

  document.querySelectorAll('.cards-grid').forEach(grid => {
    grid.querySelectorAll('.card').forEach((card, i) => {
      gsap.fromTo(card,
        { opacity: 0, y: 56 },
        {
          opacity: 1, y: 0,
          duration: 0.75,
          ease: 'power3.out',
          delay: i * 0.1,
          scrollTrigger: { trigger: grid, start: 'top 86%', toggleActions: 'play none none none' }
        }
      );
    });
  });

  gsap.utils.toArray('.hustle__item').forEach((el, i) => {
    gsap.fromTo(el,
      { opacity: 0, y: 30 },
      {
        opacity: 1, y: 0,
        duration: 0.55,
        ease: 'power3.out',
        delay: i * 0.07,
        scrollTrigger: { trigger: '.hustle__strip', start: 'top 88%', toggleActions: 'play none none none' }
      }
    );
  });

  reveal('.contact__heading', { y: 64, duration: 1.2 });
  reveal('.contact__actions', { y: 32, duration: 0.7 });
})();

/* ============================================================
   LANGUAGE BARS
   ============================================================ */
(function initLangBars() {
  document.querySelectorAll('.lang__fill').forEach(bar => {
    ScrollTrigger.create({
      trigger: bar,
      start: 'top 92%',
      once: true,
      onEnter: () => bar.classList.add('animated')
    });
  });
})();

/* ============================================================
   BRAND TABS
   ============================================================ */
(function initBrandTabs() {
  const tabs   = document.querySelectorAll('.brand-tab');
  const panels = document.querySelectorAll('.brand-panel');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      document.querySelector(`.brand-panel[data-panel="${tab.dataset.tab}"]`).classList.add('active');
    });
  });
}());

/* ============================================================
   MEDIA SLIDER
   ============================================================ */
(function initMediaSlider() {
  const track   = document.querySelector('.media-slider__track');
  const dots    = document.querySelectorAll('.media-slider__dot');
  const prevBtn = document.querySelector('.media-slider__arrow--prev');
  const nextBtn = document.querySelector('.media-slider__arrow--next');
  if (!track || !dots.length) return;

  const total = dots.length;

  function update(index) {
    dots.forEach((d, i) => d.classList.toggle('active', i === index));
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === total - 1;
  }

  track.addEventListener('scroll', () => {
    update(Math.round(track.scrollLeft / track.offsetWidth));
  }, { passive: true });

  dots.forEach((dot, i) => {
    dot.addEventListener('click', () => {
      track.scrollTo({ left: i * track.offsetWidth, behavior: 'smooth' });
    });
  });

  if (prevBtn) prevBtn.addEventListener('click', () => {
    const i = Math.round(track.scrollLeft / track.offsetWidth);
    track.scrollTo({ left: (i - 1) * track.offsetWidth, behavior: 'smooth' });
  });

  if (nextBtn) nextBtn.addEventListener('click', () => {
    const i = Math.round(track.scrollLeft / track.offsetWidth);
    track.scrollTo({ left: (i + 1) * track.offsetWidth, behavior: 'smooth' });
  });

  update(0);
})();

/* ============================================================
   KITSUNE CAROUSEL
   ============================================================ */
(function initKitsuneSlider() {
  const slider = document.getElementById('kitsuneSlider');
  if (!slider) return;
  const track = slider.querySelector('.kitsune-slider__track');
  const dots  = slider.querySelectorAll('.kitsune-dot');
  const total = dots.length;
  let current = 0;
  let timer;

  function goTo(index) {
    current = (index + total) % total;
    track.style.transform = `translateX(-${current * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === current));
  }

  function start() {
    timer = setInterval(() => goTo(current + 1), 3000);
  }

  dots.forEach((dot, i) => dot.addEventListener('click', () => {
    clearInterval(timer);
    goTo(i);
    start();
  }));

  start();
}());
