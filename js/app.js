(function () {
  'use strict';
  const C = window.JOULU;
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const params = new URLSearchParams(location.search);
  const PREVIEW = params.has('esikatselu');
  const STORE = 'joululahja2026';
  if (params.has('nollaa')) localStorage.removeItem(STORE);

  // ---------------------------------------------------------------- progress
  // Progress is remembered only for the real thing. A test run (?esikatselu) always starts with
  // every door closed and saves nothing, so testing can never leave doors open.
  let opened = 0;                       // how many doors have been opened
  if (!PREVIEW) try { opened = Math.min(C.doors.length, parseInt(localStorage.getItem(STORE) || '0', 10) || 0); } catch (e) {}
  let stage = opened;                   // index of the door that is waiting to be opened
  const save = () => { if (!PREVIEW) try { localStorage.setItem(STORE, String(opened)); } catch (e) {} };
  try { localStorage.removeItem('joululahja2026-esikatselu'); } catch (e) {}
  if (PREVIEW) {
    // a test run shows which version is running, and never comes back from the phone's page memory
    const tag = document.createElement('div');
    tag.className = 'testtag';
    tag.textContent = 'testi · ' + (window.JOULU_VERSION || '?');
    document.getElementById('stage').appendChild(tag);
    window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });
  }

  // ---------------------------------------------------------------- garland
  (function () {
    const w = $('wire'), L = w.getTotalLength(), cols = ['#ff5a4d', '#ffd36b', '#5fd08a', '#fff1c9'];
    for (let i = 0; i < 11; i++) {
      const p = w.getPointAtLength(L * (i + .5) / 11), c = document.createElementNS(NS, 'circle');
      c.setAttribute('cx', p.x); c.setAttribute('cy', p.y + 5); c.setAttribute('r', 4.6);
      c.setAttribute('fill', cols[i % 4]); c.setAttribute('class', 'bulb');
      c.style.animationDelay = (-i * .37) + 's';
      c.style.filter = 'drop-shadow(0 0 6px ' + cols[i % 4] + ')';
      $('garland').appendChild(c);
    }
  })();

  // ---------------------------------------------------------------- doors
  function leafSVG(n) {
    let wreath = ''; const g = ['#2f7d4f', '#1f6a40', '#3c9461'];
    for (let i = 0; i < 20; i++) {
      const a = i * 18, r = a * Math.PI / 180, x = 45 + 17 * Math.cos(r), y = 58 + 17 * Math.sin(r);
      wreath += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="6.5" ry="3" fill="${g[i % 3]}" transform="rotate(${a + 65} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }
    [20, 95, 160, 235, 310].forEach(a => {
      const r = a * Math.PI / 180;
      wreath += `<circle cx="${(45 + 17 * Math.cos(r)).toFixed(1)}" cy="${(58 + 17 * Math.sin(r)).toFixed(1)}" r="2" fill="#ff4b4b"/>`;
    });
    return `<svg viewBox="0 0 90 178" preserveAspectRatio="none">
 <defs><linearGradient id="rg${n}" x1="0" x2="1"><stop offset="0" stop-color="#c9303a"/><stop offset=".55" stop-color="#a11c27"/><stop offset="1" stop-color="#6f0f19"/></linearGradient></defs>
 <path d="M0,178 V45 A45,45 0 0 1 90,45 V178Z" fill="url(#rg${n})"/>
 <path d="M30,6 V178 M60,6 V178" stroke="rgba(0,0,0,.16)" stroke-width="1"/>
 <path d="M8,171 V46 A37,37 0 0 1 82,46 V171Z" fill="none" stroke="rgba(255,222,150,.4)" stroke-width="1.2"/>
 <rect x="16" y="112" width="58" height="50" rx="3" fill="rgba(0,0,0,.16)" stroke="rgba(255,222,150,.3)"/>
 ${wreath}
 <path d="M45,76 l-9,-5 v10z M45,76 l9,-5 v10z M45,76 l-5,12 M45,76 l5,12" fill="#e9c46a" stroke="#e9c46a" stroke-width="2"/>
 <circle cx="79" cy="100" r="3.8" fill="#e9c46a"/><circle cx="78" cy="99" r="1.2" fill="#fff6d0"/>
 <text x="45" y="148" text-anchor="middle" font-family="Cormorant Garamond,Georgia,serif" font-weight="600" font-size="30" fill="#f1d078">${n}</text></svg>`;
  }

  const num = i => C.doors[i].number || i + 1;
  const doors = C.doors.map((d, i) => {
    const el = document.createElement('div');
    el.className = 'door ' + (i < opened ? 'open' : i === opened ? 'ready' : 'locked');
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', 'Luukku ' + num(i));
    el.innerHTML = `<div class="arch"></div><div class="inside">&#10022;</div><div class="leaf">${leafSVG(num(i))}</div><div class="drift"></div>`;
    el.addEventListener('click', () => tapDoor(el, i));
    $('row').appendChild(el);
    return el;
  });

  function tapDoor(el, i) {
    if (openIdx !== null) return;
    if (i < opened) { show(i, true); return; }          // already opened: straight back to its ticket
    if (i !== stage) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return; }
    el.classList.remove('ready'); el.classList.add('open');
    opened = Math.max(opened, i + 1); save();
    primeClip(C.doors[i].clip);
    creak();
    const sr = $('stage').getBoundingClientRect(), r = el.getBoundingClientRect();
    const x = r.left - sr.left + r.width / 2, y = r.top - sr.top + r.height * .55;
    setTimeout(() => burst(x, y), 450);
    const f = $('flash');
    f.style.setProperty('--x', (x / sr.width * 100) + '%');
    f.style.setProperty('--y', (y / sr.height * 100) + '%');
    setTimeout(() => { f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); chime(); }, 900);
    setTimeout(() => show(i, false), 1500);
  }

  // ---------------------------------------------------------------- reveal
  let openIdx = null, ticketTimer = null;
  // a made-up 100 € note (not a copy of a real banknote)
  function banknote(w) {
    return `<svg viewBox="0 0 120 62" width="${w}" aria-hidden="true">
 <defs><linearGradient id="bn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9ad7a8"/><stop offset=".5" stop-color="#58ab72"/><stop offset="1" stop-color="#2c774b"/></linearGradient></defs>
 <rect x="1" y="1" width="118" height="60" rx="5" fill="url(#bn)" stroke="#1d5534" stroke-width="1.5"/>
 <rect x="6" y="6" width="108" height="50" rx="3" fill="none" stroke="#eef8e2" stroke-opacity=".75" stroke-dasharray="2 2"/>
 <circle cx="87" cy="31" r="17" fill="#eef8e2" fill-opacity=".28" stroke="#eef8e2" stroke-opacity=".7"/>
 <text x="87" y="38.5" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="21" fill="#f6d77a">€</text>
 <text x="13" y="32" font-family="Cormorant Garamond,Georgia,serif" font-weight="600" font-size="25" fill="#fff">100</text>
 <text x="14" y="48" font-family="Cormorant Garamond,Georgia,serif" font-size="8.5" letter-spacing="2.4" fill="#eef8e2">JOULU 2026</text></svg>`;
  }
  const rv = $('reveal');

  function show(i, replay) {
    const d = C.doors[i];
    $('ck').textContent = 'Luukku ' + num(i);
    $('ct').textContent = d.title;
    $('rk').textContent = 'Luukku ' + num(i);
    $('rt').textContent = d.title;
    $('rl').textContent = d.ticket.text;
    $('rd').textContent = d.ticket.stub;

    let k = '';
    if (d.fx === 'pop') for (let n = 0; n < 7; n++) k += `<i class="kern" style="--dx:${(n - 3) * 22}px;animation-delay:${(n * .37).toFixed(2)}s"></i>`;
    if (d.fx === 'steam') for (let n = 0; n < 3; n++) k += `<i class="steam" style="--dx:${(n - 1) * 12}px;animation-delay:${(n * .9).toFixed(1)}s"></i>`;
    if (d.fx === 'waves') k += '<i class="wave w1"></i><i class="wave w2"></i>';
    let rain = '';
    if (d.fx === 'money') for (let n = 0; n < 14; n++) {
      const x = (n + .5) / 14 * 100 + (Math.random() - .5) * 6;
      rain += `<div class="note" style="--x:${x.toFixed(1)}%;--t:${(6 + Math.random() * 4).toFixed(1)}s;--d:${(n % 7 * .9 + Math.random() * .8).toFixed(1)}s;--s:${Math.round(14 + Math.random() * 22)}px;--f:${(.9 + Math.random() * .9).toFixed(1)}s"><i>${banknote(Math.round(42 + Math.random() * 22))}</i></div>`;
    }
    $('rain').innerHTML = rain;
    const icon = d.fx === 'money' ? banknote(124) : (d.icon || '');
    const l2 = d.line2 ? `<div class="line2${d.tip ? ' has-tip' : ''}">${d.line2}${d.tip ? `<span class="tip">${d.tip}</span>` : ''}</div>` : '';
    $('cb').innerHTML = `${k}<div class="pc">${icon}</div><div class="line">${d.line || ''}</div>${l2}`;

    rv.classList.remove('tk', 'ended');
    rv.classList.add('on');
    pauseSong();
    clearTimeout(ticketTimer);
    if (replay) rv.classList.add('tk');
    else ticketTimer = setTimeout(showTicket, (d.ticketAfter || 60) * 1000);
    clipPlay(d.clip);
    openIdx = i;
    history.pushState({ door: i }, '');
  }
  function showTicket() { rv.classList.add('tk'); }

  function closeReveal() {
    if (openIdx === null) return;
    const i = openIdx; openIdx = null;
    rv.classList.remove('on', 'tk', 'ended');
    clearTimeout(ticketTimer); clearTimeout(autoCloseTimer);
    clipStop();
    if (wantSong) resumeSong();
    if (i === stage) {
      stage++;
      const n = doors[stage];
      if (n) { n.classList.remove('locked'); n.classList.add('ready'); }
    }
    updateStop();
  }

  function updateStop() {
    const onDoors = $('intro').classList.contains('gone');
    // the close-all button: always in a test run, otherwise once every door has been opened
    $('replay').hidden = !onDoors || !(PREVIEW || stage >= C.doors.length);
  }
  $('replay').addEventListener('click', e => {
    e.stopPropagation();
    opened = 0; stage = 0; save();
    doors.forEach((el, i) => { el.classList.remove('open', 'ready', 'locked', 'shake'); el.classList.add(i === 0 ? 'ready' : 'locked'); });
    updateStop();
  });
  $('back').addEventListener('click', () => history.back());
  // Back steps: door view -> doors -> envelope -> leave the site.
  window.addEventListener('popstate', () => {
    if (openIdx !== null) { closeReveal(); return; }
    if (!(history.state && history.state.scene === 'doors') && $('intro').classList.contains('gone')) showIntro();
  });
  function showIntro() {
    wantSong = false;
    if (ytReady) { songAt = yt.getCurrentTime(); yt.pauseVideo(); }
    $('intro').classList.remove('gone');
    updateStop(); updateAmbience();
  }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && openIdx !== null) history.back(); });
  // swipe down closes
  let sy = null, sx = null;
  rv.addEventListener('touchstart', e => { sy = e.touches[0].clientY; sx = e.touches[0].clientX; }, { passive: true });
  rv.addEventListener('touchend', e => {
    if (sy === null) return;
    const dy = e.changedTouches[0].clientY - sy, dx = e.changedTouches[0].clientX - sx; sy = null;
    if (dy > 90 && Math.abs(dx) < 70 && openIdx !== null) history.back();
  });
  // tooltip on the second line
  rv.addEventListener('click', e => {
    const l = e.target.closest('.has-tip');
    document.querySelectorAll('.has-tip').forEach(x => { if (x !== l) x.classList.remove('show'); });
    if (l) l.classList.toggle('show');
  });

  // ---------------------------------------------------------------- YouTube: song + door clips
  // A song whose video is only a still album cover: show the whole cover sharp in the middle of the
  // screen, with a blurred copy filling the sides; the player keeps playing invisibly underneath.
  if (C.song.cover) {
    const tv = $('tv');
    tv.classList.add('cover');
    tv.style.setProperty('--cv', `url("https://i.ytimg.com/vi/${C.song.id}/maxresdefault.jpg")`);
    tv.insertAdjacentHTML('beforeend', '<div class="cv-blur"></div><div class="cv-art"></div>');
  }
  let yt = null, ytReady = false, wantSong = false, songAt = null;
  let lastSongT = C.song.start, stuck = 0, quietUntil = 0;
  let yt2 = null, yt2Ready = false, pendingClip = null, clipEndTimer = null, clipTapTimer = null;

  window.onYouTubeIframeAPIReady = function () {
    yt = new YT.Player('yt', {
      videoId: C.song.id, width: '100%', height: '100%',
      playerVars: { playsinline: 1, rel: 0, controls: 0, iv_load_policy: 3, start: C.song.start },
      events: {
        onReady: () => { ytReady = true; yt.setVolume(songVol); if (muted) yt.mute(); if (wantSong) yt.playVideo(); },
        onStateChange: e => {
          if (e.data === 1) { $('tv').classList.remove('tap'); if (yt.getVolume() !== songVol) yt.setVolume(songVol); }
          if (e.data === 0) { yt.seekTo(C.song.start, true); yt.playVideo(); }
        },
        onAutoplayBlocked: () => { $('tv').classList.add('tap'); }
      }
    });
    makeClipPlayer();
    makeEnvelopePlayer();
  };

  const songVol = C.song.volume == null ? 100 : C.song.volume;
  function startSong() { wantSong = true; if (ytReady) yt.playVideo(); }
  function songShouldPlay() { return ytReady && wantSong && openIdx === null; }
  function pauseSong() { if (ytReady) { songAt = yt.getCurrentTime(); yt.pauseVideo(); } }
  function resumeSong() {
    if (!ytReady) return;
    const st = yt.getPlayerState(), at = songAt == null ? C.song.start : songAt;
    if (st === -1 || st === 5) { quietUntil = Date.now() + 15000; yt.loadVideoById({ videoId: C.song.id, startSeconds: at }); }
    else { yt.seekTo(at, true); yt.playVideo(); }
  }
  // loop the song between start and end (or cutEnd seconds before the video ends); revive it if
  // YouTube drops the player
  setInterval(() => {
    if (!ytReady || !wantSong) return;
    const st = yt.getPlayerState(), t = yt.getCurrentTime(), end = C.song.end || yt.getDuration() - (C.song.cutEnd || 0);
    if (st === 1 && end > C.song.start && t >= end) { yt.seekTo(C.song.start, true); return; }
    if (!songShouldPlay()) return;
    if (st === 1) { stuck = 0; lastSongT = t; return; }
    if (Date.now() < quietUntil) return;
    if (st === -1 || st === 5) {
      if (++stuck >= 12) { stuck = 0; quietUntil = Date.now() + 15000; yt.loadVideoById({ videoId: C.song.id, startSeconds: lastSongT }); }
    } else stuck = 0;
  }, 500);

  function noCaps(p) { try { p.unloadModule('captions'); p.unloadModule('cc'); } catch (e) {} }
  // when a clip finishes: show the ticket, then return to the doors by itself after a moment
  // (any touch on the screen in the meantime keeps the door open)
  const AUTO_CLOSE_MS = 10000;
  let autoCloseTimer = null;
  function clipEnded() {
    clearInterval(clipEndTimer);
    rv.classList.add('ended');
    showTicket();
    clearTimeout(autoCloseTimer);
    autoCloseTimer = setTimeout(() => { if (openIdx !== null) history.back(); }, AUTO_CLOSE_MS);
  }
  rv.addEventListener('pointerdown', () => clearTimeout(autoCloseTimer));
  // Door clips share one player, created at page load so it is ready before the first door.
  // Phones allow sound only when playback starts right after a tap, so the clip is started in
  // the same tap that opens the door, held paused through the door animation, then released.
  let priming = false;
  function makeClipPlayer() {
    if (yt2 || !window.YT || !YT.Player) return;
    const first = C.doors[Math.min(stage, C.doors.length - 1)].clip;
    yt2 = new YT.Player('yt2', {
      videoId: first.id, width: '100%', height: '100%',
      playerVars: { playsinline: 1, rel: 0, controls: 0, cc_load_policy: 0, iv_load_policy: 3, hl: 'fi', start: first.start || 0 },
      events: {
        onReady: () => { yt2Ready = true; if (pendingClip) startClip(pendingClip); },
        onStateChange: e => {
          if (e.data === 1) {
            if (priming) { priming = false; if (openIdx === null) { yt2.pauseVideo(); return; } }
            $('clipyt').classList.remove('tap'); noCaps(yt2);
            clearInterval(clipEndTimer);
            if (pendingClip && pendingClip.end) clipEndTimer = setInterval(() => {
              if (yt2.getCurrentTime() >= pendingClip.end) { yt2.pauseVideo(); clipEnded(); }
            }, 250);
          }
          if (e.data === 0 && openIdx !== null) clipEnded();
        },
        onError: () => { if (openIdx !== null) clipEnded(); },
        onAutoplayBlocked: () => { $('clipyt').classList.add('tap'); }
      }
    });
  }
  function primeClip(clip) {
    if (!yt2Ready) return;
    priming = true;
    yt2.loadVideoById({ videoId: clip.id, startSeconds: clip.start || 0 });
  }
  function startClip(clip) {
    priming = false;
    const vd = yt2.getVideoData ? yt2.getVideoData() : null, st = yt2.getPlayerState();
    if (vd && vd.video_id === clip.id && st !== 0 && st !== -1) { yt2.seekTo(clip.start || 0, true); yt2.playVideo(); }
    else yt2.loadVideoById({ videoId: clip.id, startSeconds: clip.start || 0 });
  }
  function clipPlay(clip) {
    pendingClip = clip;
    $('clipyt').classList.remove('tap');
    clearTimeout(clipTapTimer);
    // if the phone still refuses to start the clip, let her tap the video itself
    clipTapTimer = setTimeout(() => {
      if (!yt2Ready || [1, 3].indexOf(yt2.getPlayerState()) < 0) $('clipyt').classList.add('tap');
    }, 3500);
    if (!yt2Ready) { makeClipPlayer(); return; }
    startClip(clip);
  }
  function clipStop() {
    pendingClip = null;
    clearInterval(clipEndTimer); clearTimeout(clipTapTimer);
    $('clipyt').classList.remove('tap');
    if (yt2Ready) yt2.stopVideo();
  }

  // ---------------------------------------------------------------- sound effects
  let AC = null, master = null, muted = false, creakBuf = null;
  function initAudio() {
    if (AC) { AC.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    AC = new A();
    master = AC.createGain(); master.gain.value = muted ? 0 : .9; master.connect(AC.destination);
    if (C.creakFile) fetch(C.creakFile).then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b)).then(b => { creakBuf = b; }).catch(() => {});
  }
  function tone(f, t, dur, vol) {
    const g = AC.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    g.connect(master);
    [[1, 1], [2, .35], [4.02, .12]].forEach(([m, a]) => {
      const o = AC.createOscillator(), og = AC.createGain();
      o.frequency.value = f * m; og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + .05);
    });
  }
  function creak() {
    if (!AC) return;
    const t = AC.currentTime;
    if (creakBuf) { const s = AC.createBufferSource(); s.buffer = creakBuf; s.connect(master); s.start(t); return; }
    const o = AC.createOscillator(), g = AC.createGain(), f = o.frequency; o.type = 'sawtooth';
    f.setValueAtTime(28, t); f.linearRampToValueAtTime(52, t + .25); f.linearRampToValueAtTime(38, t + .5);
    f.linearRampToValueAtTime(84, t + .9); f.linearRampToValueAtTime(60, t + 1.1); f.linearRampToValueAtTime(120, t + 1.35);
    const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = 11; lg.gain.value = 7; l.connect(lg); lg.connect(f);
    [[620, 7, 1], [1450, 9, .7], [2900, 10, .35]].forEach(([fr, q, a]) => {
      const b = AC.createBiquadFilter(), bg = AC.createGain(); b.type = 'bandpass'; b.frequency.value = fr; b.Q.value = q; bg.gain.value = a;
      o.connect(b); b.connect(bg); bg.connect(g);
    });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .08); g.gain.setValueAtTime(.5, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 1.4);
    g.connect(master); o.start(t); l.start(t); o.stop(t + 1.45); l.stop(t + 1.45);
  }
  function chime() { if (!AC) return; const t = AC.currentTime; [1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => tone(f, t + i * .09, 1.6, .11)); }
  // ---------------------------------------------------------------- envelope sound
  // A YouTube clip loops (envelopeSound.start .. end) while the envelope is showing and fades out
  // when it opens. It tries to start as soon as the page loads; phones (and most browsers) hold sound
  // back until the first touch, so then it starts with the first tap anywhere.
  const ES = C.envelopeSound;
  let yt3 = null, yt3Ready = false, ambVol = 0, ambOn = false;
  function makeEnvelopePlayer() {
    if (!ES || yt3) return;
    yt3 = new YT.Player('yt3', {
      videoId: ES.id, width: '200', height: '200',
      playerVars: { playsinline: 1, rel: 0, controls: 0, iv_load_policy: 3, start: ES.start },
      events: {
        onReady: () => { yt3Ready = true; yt3.setVolume(0); if (muted) yt3.mute(); updateAmbience(); },
        onStateChange: e => { if (e.data === 0) { yt3.seekTo(ES.start, true); yt3.playVideo(); } }
      }
    });
  }
  const envelopeShowing = () => !$('intro').classList.contains('gone') && !document.hidden;
  function updateAmbience() {
    if (!yt3Ready) return;
    ambOn = envelopeShowing();
    if (ambOn && yt3.getPlayerState() !== 1) yt3.playVideo();
  }
  // loop between start and end, with a short dip in volume over the seam and soft fades in and out
  setInterval(() => {
    if (!yt3Ready || yt3.getPlayerState() !== 1) return;
    ambVol = ambOn ? Math.min(1, ambVol + .08) : Math.max(0, ambVol - .15);
    if (!ambOn && ambVol === 0) { yt3.pauseVideo(); return; }
    const t = yt3.getCurrentTime();
    if (t >= ES.end || t < ES.start - 1) { yt3.seekTo(ES.start, true); return; }
    const seam = Math.max(.2, Math.min(1, (ES.end - t) / .6, .2 + (t - ES.start) / .5));
    yt3.setVolume(Math.round(100 * ambVol * seam));
  }, 100);
  // the first touch, click or key anywhere starts it if the browser held it back (a tap that opens
  // the envelope is left alone: the song takes over then)
  ['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, e => {
    if (!yt3Ready || !envelopeShowing() || yt3.getPlayerState() === 1) return;
    if (isOpen() && e.target.closest && e.target.closest('#intro')) return;
    ambOn = true; yt3.playVideo();
  }, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', updateAmbience);

  $('mute').addEventListener('click', e => {
    e.stopPropagation();
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : .9;
    if (ytReady) { muted ? yt.mute() : yt.unMute(); }
    if (yt3Ready) { muted ? yt3.mute() : yt3.unMute(); }
    $('mute').classList.toggle('off', muted);
  });

  // ---------------------------------------------------------------- envelope + countdown
  $('for').textContent = C.recipient;
  if (C.heading) $('heading').textContent = C.heading;
  $('greet').textContent = C.greeting || '';
  const unlockAt = new Date(C.unlockAt).getTime();
  const isOpen = () => PREVIEW || Date.now() >= unlockAt;
  function tick() {
    const cd = $('countdown');
    if (isOpen()) { cd.hidden = true; return; }
    cd.hidden = false;
    let s = Math.max(0, Math.floor((unlockAt - Date.now()) / 1000));
    const dd = Math.floor(s / 86400); s %= 86400;
    const hh = Math.floor(s / 3600); s %= 3600;
    const mm = Math.floor(s / 60), ss = s % 60;
    const p = n => String(n).padStart(2, '0');
    $('cdTime').textContent = (dd ? dd + ' pv  ' : '') + p(hh) + ' h  ' + p(mm) + ' min  ' + p(ss) + ' s';
  }
  tick(); setInterval(tick, 1000);
  $('intro').addEventListener('click', () => {
    if (!isOpen()) { const e = $('env'); e.classList.remove('shake'); e.getBoundingClientRect(); e.classList.add('shake'); return; }  // (an <svg> has no offsetWidth: getBoundingClientRect forces the restart)
    initAudio();
    startSong();
    $('intro').classList.add('gone');
    updateStop(); updateAmbience();
    if (!(history.state && history.state.scene === 'doors')) history.pushState({ scene: 'doors' }, '');
  });

  // ---------------------------------------------------------------- snow + sparks
  const cv = $('fx'), cx = cv.getContext('2d');
  let W = 0, H = 0, flakes = [], sparks = [];
  function size() {
    const r = $('stage').getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const want = Math.round(W * H / 1600);
    while (flakes.length < want) { const z = .25 + Math.random() * .75; flakes.push({ x: Math.random() * W, y: Math.random() * H, z, ph: Math.random() * 6.3 }); }
    flakes.length = Math.min(flakes.length, want);
  }
  size(); window.addEventListener('resize', size);
  function burst(x, y) {
    for (let i = 0; i < 90; i++) {
      const a = Math.random() * 6.283, s = 40 + Math.random() * 190;
      sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 70, life: 1, r: 1 + Math.random() * 2.4, c: Math.random() < .3 ? '#fff' : '#ffd36b' });
    }
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, .05); last = now;
    cx.clearRect(0, 0, W, H); cx.fillStyle = '#fff';
    for (const f of flakes) {
      f.y += (18 + f.z * 62) * dt; f.ph += dt * (.6 + f.z); f.x += Math.sin(f.ph) * 14 * f.z * dt + 6 * f.z * dt;
      if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
      if (f.x > W + 4) f.x = -4;
      cx.globalAlpha = .25 + f.z * .7; cx.beginPath(); cx.arc(f.x, f.y, .6 + f.z * 2.4, 0, 6.283); cx.fill();
    }
    sparks = sparks.filter(s => s.life > 0);
    for (const s of sparks) {
      s.vy += 210 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt * .75;
      cx.globalAlpha = Math.max(s.life, 0); cx.fillStyle = s.c; cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 6.283); cx.fill();
    }
    cx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---------------------------------------------------------------- always the newest version
  // Phones may reuse a saved copy of the page for 10 minutes. Ask the server for the page directly;
  // if it is newer than the one running and the envelope has not been opened yet, reload once.
  try {
    fetch(location.href, { cache: 'reload' }).then(r => r.text()).then(t => {
      const m = t.match(/JOULU_VERSION="(\d+)"/);
      if (!m || m[1] === window.JOULU_VERSION) return;
      if (sessionStorage.getItem('jl-reloaded') === m[1]) return;
      if ($('intro').classList.contains('gone')) return;
      sessionStorage.setItem('jl-reloaded', m[1]);
      location.reload();
    }).catch(() => {});
  } catch (e) {}
})();
