(() => {
  const body = document.body, gate = document.querySelector('.gate'), sound = document.querySelector('.sound');

  /* ---- music: replace assets/song.mp3 to change it ---- */
  const LEVEL = .6, song = new Audio();
  song.loop = true; song.preload = 'none'; song.src = sound.dataset.src;
  // plays from the start and carries on across both pages, until the guest taps mute
  const store = { get: k => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, v); } catch {} } };
  let resume = +store.get('at') || 0;
  song.addEventListener('loadedmetadata', () => { if (resume) { song.currentTime = resume; resume = 0; } });
  const TAPS = ['click', 'touchend', 'pointerup', 'keydown'];
  let muted = store.get('muted') === '1', fading;
  const label = on => sound.setAttribute('aria-pressed', on);
  const fadeIn = () => {
    clearInterval(fading); const t0 = performance.now();
    fading = setInterval(() => {
      const k = Math.min(1, (performance.now() - t0) / 1500); song.volume = LEVEL * k;
      if (k === 1) clearInterval(fading);
    }, 50);
  };
  const play = () => {
    if (muted || document.hidden || !song.paused) return;
    song.volume = 0;
    song.play().then(() => { if (muted) return song.pause(); label(true); listen(false); fadeIn(); })
      .catch(() => { if (!muted && song.paused) { label(false); listen(true); } });
  };
  // browsers may refuse sound before the first tap: then the first tap anywhere starts it
  const firstTap = e => { if (!(e.target.closest && e.target.closest('.sound'))) play(); };
  const listen = on => TAPS.forEach(n => on ? addEventListener(n, firstTap) : removeEventListener(n, firstTap));
  const mute = () => { muted = true; store.set('muted', '1'); clearInterval(fading); song.pause(); label(false); listen(false); };
  sound.addEventListener('click', () => {
    if (!song.paused) return mute();
    muted = false; store.set('muted', '0'); play();
  });
  document.addEventListener('visibilitychange', () => document.hidden ? song.pause() : play());
  addEventListener('pagehide', () => { store.set('at', resume || song.currentTime); song.pause(); });
  addEventListener('pageshow', e => { if (e.persisted) { muted = store.get('muted') === '1'; song.currentTime = +store.get('at') || 0; label(false); play(); } });
  play();

  /* ---- calendar: Apple devices take the .ics file, others open Google Calendar ---- */
  if (/iPhone|iPad|Macintosh/.test(navigator.userAgent)) document.querySelectorAll('[data-ics]').forEach(a => { a.href = a.dataset.ics; a.removeAttribute('target'); });

  addEventListener('load', () => setTimeout(() => {
    if (!(navigator.connection && navigator.connection.saveData)) { song.preload = 'auto'; }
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
    play();
    const court = document.querySelector('.court img');
    Promise.race([court.decode().catch(() => {}), new Promise(r => setTimeout(r, 4000))]).then(() => {
      scrollTo(0, 0);
      body.classList.replace('waiting', 'opening');
      setTimeout(() => { ready(); document.querySelector('h1').focus({ preventScroll: true }); }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 60 : 2350);
    });
  });
})();
