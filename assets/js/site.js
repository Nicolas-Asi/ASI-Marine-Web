// ASI Marine — shared site script
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // mobile menu
  const menuBtn = $('#menuBtn'), drawer = $('#drawer');
  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', () => {
      const o = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', o);
    });
    $$('a', drawer).forEach(a => a.addEventListener('click', () => {
      drawer.classList.remove('open');
      menuBtn.setAttribute('aria-expanded', false);
    }));
  }

  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12 });
  $$('.rv').forEach(el => io.observe(el));

  // multibeam scan: a survey line sweeps across the whole hero, revealing a seabed map
  // (stepped depth bands + contour lines). Revealed returns fade IN behind the scan line;
  // when the pass is done the whole map fades OUT, then a new pass maps a fresh seabed.
  const c = $('#sonar');
  if (c) {
    const x = c.getContext('2d');
    const PAL = [[27,43,102],[38,59,128],[43,93,184],[43,109,166],[0,187,199],[58,211,221]];
    const SCAN = 7.5, HOLD = 1.4, FADE = 1.6, REVEAL = .9;   // seconds
    let w, h, pts = [], dpr = Math.min(devicePixelRatio || 1, 2), visible = true;
    let pass = 0, dir = 1, t0 = performance.now(), seedX = 0, seedY = 0;
    const depth = (u, v) => Math.sin(u * 2.1 + Math.sin(v * 1.3)) * .5 + Math.sin(v * 2.7 - u * .8) * .35 + Math.sin((u + v) * 4.3) * .15;
    const layout = () => {
      pts = [];
      const STEP = w < 700 ? 6 : 7;
      for (let py = STEP / 2; py < h; py += STEP) {
        for (let px = STEP / 2; px < w; px += STEP) {
          const d = depth(px / 300 + seedX, py / 300 + seedY);
          const lv = (d + 1) / 2 * 6;
          pts.push({ x: px, y: py, band: Math.min(5, Math.floor(lv)), edge: (lv % 1) < .12 });
        }
      }
    };
    const size = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); layout(); };
    const newPass = now => { pass++; dir = -dir; seedX = Math.random() * 20; seedY = Math.random() * 20; t0 = now; layout(); };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(c);
    const ease = k => k * k * (3 - 2 * k);
    const draw = now => {
      if (visible) {
        let el = (now - t0) / 1000;
        if (el > SCAN + HOLD + FADE) { newPass(now); el = 0; }
        const k = Math.min(1, el / SCAN);
        const scanX = dir > 0 ? ease(k) * (w + 40) - 20 : w + 20 - ease(k) * (w + 40);
        const global = el < SCAN + HOLD ? 1 : 1 - (el - SCAN - HOLD) / FADE;   // whole-map fade out
        const pxPerSec = (w + 40) / SCAN;
        x.clearRect(0, 0, w, h);
        // returns
        for (const p of pts) {
          const passed = dir > 0 ? scanX - p.x : p.x - scanX;
          if (passed <= 0) continue;
          const age = passed / pxPerSec;                           // seconds since the beam crossed it
          const a = Math.min(1, age / REVEAL) * global;             // fade in, then global fade out
          if (a < .02) continue;
          const [r, g, b] = p.edge ? [200, 248, 252] : PAL[p.band];
          x.fillStyle = `rgba(${r},${g},${b},${(p.edge ? .85 : .45) * a})`;
          const sz = p.edge ? 2.6 : 2.2;
          x.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
        }
        // scan line + glow while mapping
        if (k < 1) {
          const gw = 160 * dir;
          const g = x.createLinearGradient(scanX - gw, 0, scanX, 0);
          g.addColorStop(0, 'rgba(0,187,199,0)'); g.addColorStop(1, 'rgba(0,187,199,.22)');
          x.fillStyle = g;
          x.fillRect(Math.min(scanX - gw, scanX), 0, Math.abs(gw), h);
          x.fillStyle = 'rgba(170,244,250,.9)';
          x.fillRect(scanX - .75, 0, 1.5, h);
          // beam ticks along the line (the multibeam swath)
          for (let y = 12; y < h; y += 24) { x.fillStyle = 'rgba(170,244,250,.55)'; x.fillRect(scanX - 4, y, 8, 1); }
        }
      }
      if (!reduce) requestAnimationFrame(draw);
    };
    size(); addEventListener('resize', size);
    if (reduce) { t0 = performance.now() - SCAN * 1000 - 1; draw(performance.now()); }
    else requestAnimationFrame(draw);
  }

  // HUD readout drift
  const d = $('#depth'), hd = $('#hdg');
  if (d && hd) {
    let t = 0;
    setInterval(() => { t += .1; d.textContent = (42.6 + Math.sin(t) * 1.8).toFixed(1).padStart(5, '0'); hd.textContent = Math.round(274 + Math.sin(t * .7) * 4) + '°'; }, 400);
  }

  // rotating word: <span class="rotator" data-words="a,b,c">a</span>
  $$('.rotator').forEach(el => {
    const words = el.dataset.words.split(',');
    // reserve the width of the longest word so the headline never reflows
    const probe = el.cloneNode(); probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
    el.parentNode.appendChild(probe);
    const fit = () => { el.style.minWidth = Math.ceil(Math.max(...words.map(wd => (probe.textContent = wd, probe.getBoundingClientRect().width)))) + 'px'; };
    fit(); addEventListener('resize', fit); document.fonts && document.fonts.ready.then(fit);
    if (reduce || words.length < 2) return;
    let i = 0;
    setInterval(() => {
      el.classList.add('out');
      setTimeout(() => { i = (i + 1) % words.length; el.textContent = words[i]; el.classList.remove('out'); }, 380);
    }, 2400);
  });

  // count-up numbers: <b class="count" data-to="500" data-suffix="+">
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, to = parseFloat(el.dataset.to), dec = (el.dataset.to.split('.')[1] || '').length;
    const suf = el.dataset.suffix || '', t0 = performance.now(), dur = reduce ? 0 : 1400;
    const tick = now => {
      const k = dur ? Math.min(1, (now - t0) / dur) : 1, v = to * (1 - Math.pow(1 - k, 3));
      el.innerHTML = v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + (suf ? `<em>${suf}</em>` : '');
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick); cio.unobserve(el);
  }), { threshold: .4 });
  $$('.count').forEach(el => cio.observe(el));

  // nav shadow
  const nav = $('#nav');
  if (nav) addEventListener('scroll', () => nav.style.boxShadow = scrollY > 40 ? '0 10px 30px rgba(0,0,0,.35)' : 'none', { passive: true });
})();
