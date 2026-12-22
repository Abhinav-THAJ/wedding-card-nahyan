(() => {
  const body = document.body, gate = document.querySelector('.gate'), sound = document.querySelector('.sound');

  /* ---- music: replace assets/song.mp3 to change it ---- */
  const LEVEL = .6, song = new Audio();
  song.loop = true; song.preload = 'none'; song.src = sound.dataset.src;
  let wanted = false, fading;
  const label = on => sound.setAttribute('aria-pressed', on);
  const fade = (to, ms, then) => {
    clearInterval(fading); const from = song.volume, t0 = performance.now();
    fading = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / ms); song.volume = from + (to - from) * k;
      if (k === 1) { clearInterval(fading); if (then) then(); }
    }, 50);
  };
  const start = () => {
    wanted = true; label(true); song.volume = 0;
    song.play().then(() => fade(LEVEL, 1500)).catch(() => { wanted = false; label(false); });
  };
  const stop = () => { wanted = false; label(false); fade(0, 300, () => song.pause()); };
  sound.addEventListener('click', () => wanted ? stop() : start());
  document.addEventListener('visibilitychange', () => { if (wanted) document.hidden ? song.pause() : song.play().catch(() => {}); });

  /* ---- calendar: Apple devices take the .ics file, others open Google Calendar ---- */
  if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) document.querySelectorAll('[data-ics]').forEach(a => { a.href = a.dataset.ics; a.removeAttribute('target'); });

  addEventListener('load', () => setTimeout(() => {
    if (!(navigator.connection && navigator.connection.saveData)) { song.preload = 'auto'; if (!wanted) song.load(); }
    if (gate) document.querySelector('.court img').decode().catch(() => {});
  }, 300));

  /* ---- auto scroll: starts once the details have been read, stops for good when the guest scrolls or touches ---- */
  const WAIT = 6000, SPEED = 60; // milliseconds before it starts, pixels per second
  const autoScroll = () => {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    let off = false, y, last, began;
    const quit = e => {
      if (e.type !== 'wheel' && e.target.closest && e.target.closest('.sound')) return;
      off = true; events.forEach(n => removeEventListener(n, quit));
    };
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    events.forEach(n => addEventListener(n, quit, { passive: true }));
    const step = t => {
      if (off) return;
      if (last === undefined) { last = began = t; y = scrollY; }
      const dt = Math.min(t - last, 50); last = t;
      y += SPEED * Math.min(1, (t - began) / 1200) * dt / 1000;
      const end = document.documentElement.scrollHeight - innerHeight;
      scrollTo({ top: Math.min(y, end), behavior: 'instant' });
      if (y < end) requestAnimationFrame(step);
    };
    setTimeout(() => { if (!off && scrollY < 10) requestAnimationFrame(step); }, WAIT);
  };

  /* ---- the doors ---- */
  const ready = () => { body.classList.remove('waiting', 'opening'); body.classList.add('ready'); if (gate) gate.remove(); autoScroll(); };
  if (!gate) {
    const imgs = [...document.querySelectorAll('.court .stage img')];
    Promise.race([Promise.all(imgs.map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 2500))]).then(ready);
    return;
  }
  if (location.hash === '#open') { ready(); history.replaceState(null, '', location.pathname); return; }
  gate.addEventListener('click', () => {
    if (body.classList.contains('opening')) return;
    start();
    const court = document.querySelector('.court img');
    Promise.race([court.decode().catch(() => {}), new Promise(r => setTimeout(r, 4000))]).then(() => {
      scrollTo(0, 0);
      body.classList.replace('waiting', 'opening');
      setTimeout(() => { ready(); document.querySelector('h1').focus({ preventScroll: true }); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 60 : 2350);
    });
  });
})();
