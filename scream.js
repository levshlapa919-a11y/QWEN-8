/* YZITK ban screen: plays ban-video.mp4 with bass-enhanced audio.
   If the video file is missing or playback fails, falls back to the existing scream effect. */
(function () {
  'use strict';
  const Q = s => document.querySelector(s);
  const REPEATS = 3, GAP = 0.6;
  let ctx = null, started = false, timers = [], srcs = [], fallback = null;
  let videoSource = null, videoFilterConnected = false;

  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

  function vibrate() {
    try { navigator.vibrate && navigator.vibrate([500, 120, 500, 120, 900]); } catch (e) {}
  }

  function pop() {
    const sc = Q('#banScreen'), target = Q('#banVideo') && !Q('#banVideo').classList.contains('hidden') ? Q('#banVideo') : Q('#screamImgEl');
    if (!sc || !target) return;
    let fl = Q('#bsFlash');
    if (!fl) {
      fl = document.createElement('div'); fl.id = 'bsFlash'; fl.className = 'bs-flash'; sc.appendChild(fl);
      const v = document.createElement('div'); v.className = 'bs-vig'; sc.appendChild(v);
    }
    fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
    target.classList.remove('pop'); void target.offsetWidth; target.classList.add('pop');
    sc.classList.add('shown'); vibrate();
  }

  function connectBassBoost(video) {
    if (!ctx || videoFilterConnected) return;
    try {
      videoSource = ctx.createMediaElementSource(video);
      const bass = ctx.createBiquadFilter();
      bass.type = 'lowshelf'; bass.frequency.value = 150; bass.gain.value = 11;
      const subBass = ctx.createBiquadFilter();
      subBass.type = 'peaking'; subBass.frequency.value = 75; subBass.Q.value = 0.9; subBass.gain.value = 5;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15; comp.knee.value = 8; comp.ratio.value = 8;
      comp.attack.value = 0.004; comp.release.value = 0.18;
      const gain = ctx.createGain(); gain.gain.value = 1.7;
      videoSource.connect(bass); bass.connect(subBass); subBass.connect(comp); comp.connect(gain); gain.connect(ctx.destination);
      videoFilterConnected = true;
    } catch (e) {
      // If Web Audio is unavailable, the video still plays at its native volume.
    }
  }

  async function start() {
    if (started) return;
    started = true;
    const sc = Q('#banScreen'), video = Q('#banVideo'), img = Q('#screamImgEl');
    if (!sc) return;

    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) { ctx = new AC(); ctx.resume().catch(() => {}); }
    } catch (e) { ctx = null; }

    if (video) {
      try {
        video.pause(); video.currentTime = 0; video.muted = false; video.volume = 1;
        video.classList.remove('hidden');
        if (img) img.classList.add('hidden');
        connectBassBoost(video);
        const playPromise = video.play();
        if (playPromise && playPromise.then) {
          playPromise.then(() => {
            if (sc.classList.contains('hidden')) return;
            pop();
          }).catch(() => {
            video.classList.add('hidden');
            if (img) img.classList.remove('hidden');
            startFallbackSound();
          });
        }
        video.onended = () => { video.currentTime = 0; video.play().catch(() => {}); };
        timers.push(setTimeout(() => { if (!sc.classList.contains('hidden')) pop(); }, 80));
        return;
      } catch (e) {
        video.classList.add('hidden');
        if (img) img.classList.remove('hidden');
      }
    }
    startFallbackSound();
  }

  async function startFallbackSound() {
    let buf = null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      }
      if (ctx) {
        await ctx.resume();
        const r = await fetch('scream.mp3'); const ab = await r.arrayBuffer();
        buf = await new Promise((ok, no) => ctx.decodeAudioData(ab, ok, no));
      }
    } catch (e) { buf = null; }

    const dur = buf ? buf.duration : 2.7;
    for (let i = 0; i < REPEATS; i++) {
      const at = i * (dur + GAP);
      timers.push(setTimeout(() => {
        const sc = Q('#banScreen'); if (sc && !sc.classList.contains('hidden')) pop();
      }, at * 1000));
    }
    if (buf && ctx) {
      const bass = ctx.createBiquadFilter();
      bass.type = 'lowshelf'; bass.frequency.value = 150; bass.gain.value = 11;
      const subBass = ctx.createBiquadFilter();
      subBass.type = 'peaking'; subBass.frequency.value = 75; subBass.Q.value = 0.9; subBass.gain.value = 5;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15; comp.knee.value = 8; comp.ratio.value = 8;
      comp.attack.value = 0.004; comp.release.value = 0.18;
      const g = ctx.createGain(); g.gain.value = 1.7;
      bass.connect(subBass); subBass.connect(comp); comp.connect(g); g.connect(ctx.destination);
      const t0 = ctx.currentTime + 0.05;
      for (let i = 0; i < REPEATS; i++) {
        const s = ctx.createBufferSource(); s.buffer = buf; s.connect(bass);
        s.start(t0 + i * (dur + GAP)); srcs.push(s);
      }
    } else {
      let n = 0; fallback = new Audio('scream.mp3'); fallback.volume = 1;
      fallback.onended = () => {
        if (++n < REPEATS) setTimeout(() => fallback && fallback.play().catch(() => {}), GAP * 1000);
      };
      fallback.play().catch(() => {});
    }
  }

  function stop() {
    clearTimers(); started = false;
    srcs.forEach(s => { try { s.stop(); } catch (e) {} }); srcs = [];
    const video = Q('#banVideo');
    if (video) { try { video.pause(); video.currentTime = 0; } catch (e) {} }
    try { fallback && fallback.pause(); } catch (e) {}
    fallback = null;
    try { ctx && ctx.close(); } catch (e) {}
    ctx = null; videoSource = null; videoFilterConnected = false;
    try { navigator.vibrate && navigator.vibrate(0); } catch (e) {}
  }

  function arm() {
    const sc = Q('#banScreen'); if (!sc) return;
    sc.classList.add('live');
    const once = () => {
      ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(e => document.removeEventListener(e, once, true));
      start();
    };
    ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(e => document.addEventListener(e, once, true));
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const probe = new AC();
      probe.resume().then(() => {
        const ok = probe.state === 'running'; probe.close();
        if (ok) once();
      }).catch(() => { try { probe.close(); } catch (e) {} });
    } catch (e) {}
  }

  window.showBanScreen = function () {
    const sc = Q('#banScreen'), video = Q('#banVideo'), img = Q('#screamImgEl');
    if (!sc) return;
    if (video) { video.pause(); video.currentTime = 0; video.classList.add('hidden'); }
    if (img) { img.src = 'scream.jpg'; img.classList.remove('hidden'); }
    sc.classList.remove('hidden', 'shown'); started = false; arm();
  };

  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('#bsLogoutReal')) stop();
  }, true);
  new MutationObserver(() => {
    const sc = Q('#banScreen');
    if (sc && sc.classList.contains('hidden')) stop();
  }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
})();