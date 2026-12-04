(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const scenes = $$('.scene');
  const dots = $('#dots');
  let cur = 0, busy = false, auto = false, timers = [];

  /* ── background music ── */
  const music = $('#bgMusic');
  const musicToggle = $('#musicToggle');
  let finalMusicTimer = null;
  const toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200); };
  const setMusicState = playing => {
    musicToggle.classList.toggle('playing', playing);
    musicToggle.setAttribute('aria-pressed', String(playing));
    musicToggle.setAttribute('aria-label', playing ? 'Pause background music' : 'Play background music');
    musicToggle.title = playing ? 'Pause background music' : 'Play background music';
  };
  const playMusic = (unmute = false) => {
    if (unmute) music.muted = false;
    return music.play()
      .then(() => setMusicState(true))
      .catch(error => {
        setMusicState(false);
        console.error('Unable to play background music:', error);
        toast('Unable to play music. Please try again.');
      });
  };
  music.addEventListener('play', () => setMusicState(true));
  music.addEventListener('pause', () => setMusicState(false));
  musicToggle.addEventListener('click', () => music.paused ? playMusic(true) : music.pause());
  $('#mapBtn').addEventListener('click', () => music.pause());
  $('#directionsBtn').addEventListener('click', () => music.pause());

  scenes.forEach((_, i) => { if (i >= 3) dots.appendChild(document.createElement('i')); });

  /* ── auto-advance helpers ── */
  const later = (fn, ms) => { timers.push(setTimeout(fn, ms)); };
  const stopAuto = () => { auto = false; timers.forEach(clearTimeout); timers = []; };
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ── fit each content scene on ONE screen (scale down if needed, never scroll) ── */
  function fit(scene) {
    const f = $('.fit', scene), w = $('.wrap', scene);
    if (!f || !w) return;
    f.style.transform = 'none';
    const cs = getComputedStyle(w);
    const availH = w.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const s = Math.min(1, availH / f.offsetHeight);
    f.style.transform = s < 1 ? 'scale(' + s.toFixed(3) + ')' : 'none';
  }
  const fitAll = () => $$('.scene.light').forEach(fit);
  window.addEventListener('resize', fitAll);
  window.addEventListener('orientationchange', () => setTimeout(fitAll, 250));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
  window.addEventListener('load', fitAll);
  fitAll();

  function show(n) {
    clearTimeout(finalMusicTimer);
    finalMusicTimer = null;
    cur = n;
    scenes.forEach((s, i) => s.classList.toggle('active', i === n));
    $$('i', dots).forEach((d, i) => d.classList.toggle('on', i === n - 3));
    dots.classList.toggle('show', n >= 3);
    const pb = $('#prevBtn'); if (pb) pb.hidden = n < 3;
    const sc = $('.scroller', scenes[n]);
    if (sc) sc.scrollTop = 0;
    fit(scenes[n]);
    if (n === scenes.length - 1) {
      finalMusicTimer = setTimeout(() => {
        if (cur === n) music.pause();
      }, 3000);
    }
  }

  /* ── 1 → 2 : the opening gesture starts music and the invitation ── */
  function startAuto() {
    stopAuto(); auto = true;
    show(1);
    later(unroll, 4000);
  }
  $('#openBtn').addEventListener('click', () => {
    startAuto();
    playMusic(true);
  });

  /* ── 2: scroll unrolls → doors ── */
  async function unroll() {
    if (busy || cur !== 1) return; busy = true;
    $('#scroll').classList.add('open');
    $('#s1').classList.add('unrolled');
    await wait(4000);
    show(2);
    busy = false;
    if (auto) enter();
  }
  const sw = $('#scrollWrap');
  sw.addEventListener('click', unroll);
  sw.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); unroll(); } });

  /* ── 3: doors open → welcome → (auto) wedding celebrations ── */
  async function enter() {
    if (busy || cur !== 2) return; busy = true;
    const t = $('#temple');
    $('#enterBtn').style.visibility = 'hidden';
    t.classList.add('open');
    await wait(1900);
    t.classList.add('gone');
    await wait(650);
    show(3);
    busy = false;
    if (auto) later(() => { if (auto && cur === 3) { show(4); } auto = false; }, 6900);
  }
  $('#enterBtn').addEventListener('click', enter);
  $('#temple').addEventListener('click', enter);

  /* ── manual navigation (stops the automatic flow) ── */
  const go = n => { stopAuto(); show(Math.max(3, Math.min(n, scenes.length - 1))); };
  $$('[data-next]').forEach(b => b.addEventListener('click', () => go(cur + 1)));
  $$('[data-goto]').forEach(b => b.addEventListener('click', () => go(+b.dataset.goto)));

  let y0 = null;
  document.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (y0 === null || cur < 3) return;
    const dy = y0 - e.changedTouches[0].clientY; y0 = null;
    const sc = $('.scroller', scenes[cur]);
    const atEnd = !sc || sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 4;
    const atTop = !sc || sc.scrollTop <= 2;
    if (dy > 70 && atEnd && cur < scenes.length - 1) go(cur + 1);
    else if (dy < -70 && atTop && cur > 3) go(cur - 1);
  }, { passive: true });

  $('#prevBtn').addEventListener('click', () => {
    stopAuto();
    if (cur === 3) { $('#replayBtn').click(); return; }
    if (cur > 3) show(cur - 1);
  });

  /* ── replay ── */
  $('#replayBtn').addEventListener('click', () => {
    stopAuto();
    music.currentTime = 0;
    playMusic(true);
    $('#scroll').classList.remove('open');
    $('#s1').classList.remove('unrolled');
    const t = $('#temple'); t.classList.remove('open', 'gone');
    $('#enterBtn').style.visibility = 'visible';
    const s0 = $('#s0'); s0.classList.remove('active'); void s0.offsetWidth;
    $$('.reveal,.ganesha,.glow,#openBtn,.draw path,.draw circle', s0).forEach(el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    busy = false; show(0);
  });

  /* ── share ── */
  $('#shareBtn').addEventListener('click', async () => {
    const data = { title: document.title, text: 'You are cordially invited to the wedding of Akansha Ramesh & Aditya Hegde — 10th February 2027, Bengaluru.', url: location.href };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(location.href);
      toast('Link copied');
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      const ta = document.createElement('textarea'); ta.value = location.href; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); toast('Link copied'); } catch { toast(location.href); }
      ta.remove();
    }
  });

  /* ── gold dust, petals, and the jasmine shower over Ganesha ── */
  $$('.dust').forEach(d => { for (let i = 0; i < 16; i++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.animationDuration = 7 + Math.random() * 8 + 's'; p.style.animationDelay = -Math.random() * 12 + 's'; d.appendChild(p); } });
  $$('.petals').forEach(d => { for (let i = 0; i < 8; i++) { const p = document.createElement('i'); p.style.left = Math.random() * 100 + '%'; p.style.animationDuration = 9 + Math.random() * 7 + 's'; p.style.animationDelay = -Math.random() * 14 + 's'; d.appendChild(p); } });
  $$('.jasmine').forEach(d => {
    for (let i = 0; i < 40; i++) {
      const left = 6 + Math.random() * 88, size = 14 + Math.random() * 12;
      d.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 20 20" aria-hidden="true" style="left:' + left.toFixed(1) + '%;--s:' + size.toFixed(0) + 'px;--d:' + (6 + Math.random() * 3).toFixed(1) + 's;--dl:' + (-3 + Math.random() * 5).toFixed(1) + 's;--dx:' + ((50 - left) * 0.4).toFixed(1) + 'vw;--r:' + (Math.random() > .5 ? '' : '-') + (200 + Math.random() * 260).toFixed(0) + 'deg"><use href="#jflower"/></svg>');
    }
  });

  /* ── photo slots: swap in real images from /assets if they exist ── */
  $$('[data-slot]').forEach(slot => {
    const img = new Image();
    img.alt = slot.querySelector('[aria-label]')?.getAttribute('aria-label') || '';
    img.decoding = 'async';
    img.onload = () => { slot.querySelector('.fb')?.remove(); slot.appendChild(img); };
    img.src = slot.dataset.src;
  });
})();
