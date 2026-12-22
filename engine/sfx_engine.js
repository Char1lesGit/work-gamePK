/*! PokeSfxEngine v178 - Web Audio API (iPad Pro M1 Safari WebKit / GitHub Pages / Gemini Canvas) */
(function (global) {
  'use strict';
  if (global.__pokeSfx && global.__pokeSfx.__isPokeSfx) return;

  var REMOTE_BASE_PATH = 'https://char1lesgit.github.io/work-gamePK/assets/sfx/';
  var _isLocalOrPages = (typeof location !== 'undefined') && /(?:^|\.)github\.io$|^localhost$|^127\.0\.0\.1$/i.test(location.hostname || '');
  var BASE_PATH = _isLocalOrPages ? './assets/sfx/' : REMOTE_BASE_PATH;
  var MUTE_KEY = 'pg1_sfx_muted';
  var MAX_VOICES = 10;
  var COOLDOWN_MS = 50;

  // 28 ready (in assets/sfx/*.mp3) + 15 missing (silent 404 no-op until added)
  var SFX_FILES = {
    // --- 28 READY ---
    thunder_shock: 'sfx_thunder_shock.mp3',
    thunderbolt: 'sfx_thunderbolt.mp3',
    flamethrower: 'sfx_flamethrower.mp3',
    fire_blast: 'sfx_fire_blast.mp3',
    blast_burn: 'sfx_blast_burn.mp3',
    hydro_pump: 'sfx_hydro_pump.mp3',
    ice_beam: 'sfx_ice_beam.mp3',
    blizzard: 'sfx_blizzard.mp3',
    solar_beam: 'sfx_solar_beam.mp3',
    earthquake: 'sfx_earthquake.mp3',
    drill_run: 'sfx_drill_run.mp3',
    draco_meteor: 'sfx_draco_meteor.mp3',
    dragon_ascent: 'sfx_dragon_ascent.mp3',
    hyper_beam: 'sfx_hyper_beam.mp3',
    giga_impact: 'sfx_giga_impact.mp3',
    shadow_ball: 'sfx_shadow_ball.mp3',
    psychic: 'sfx_psychic.mp3',
    moonblast: 'sfx_moonblast.mp3',
    aura_sphere: 'sfx_aura_sphere.mp3',
    parry_perfect_alt: 'sfx_parry_perfect_alt.mp3',
    beam_clash_loop: 'sfx_beam_clash_loop.mp3',
    beam_break: 'sfx_beam_break.mp3',
    parry_lightning_rod: 'sfx_parry_lightning_rod.mp3',
    parry_blade_clash: 'sfx_parry_blade_clash.mp3',
    counter_steam: 'sfx_counter_steam.mp3',
    counter_faraday: 'sfx_counter_faraday.mp3',
    counter_root_anchor: 'sfx_counter_root_anchor.mp3',
    counter_frost_mirror: 'sfx_counter_frost_mirror.mp3',
    // --- 3 MISSING on disk: ember, water_gun, parry_v_cut (40/43 ready) ---
    ember: 'sfx_ember.mp3',
    water_gun: 'sfx_water_gun.mp3',
    surf: 'sfx_surf.mp3',
    leaf_storm: 'sfx_leaf_storm.mp3',
    dragon_pulse: 'sfx_dragon_pulse.mp3',
    extreme_speed: 'sfx_extreme_speed.mp3',
    crunch: 'sfx_crunch.mp3',
    tackle_heavy: 'sfx_tackle_heavy.mp3',
    parry_perfect: 'sfx_parry_perfect.mp3',
    hit_super: 'sfx_hit_super.mp3',
    hit_neutral: 'sfx_hit_neutral.mp3',
    hit_not_very: 'sfx_hit_not_very.mp3',
    hit_immune: 'sfx_hit_immune.mp3',
    ko_faint: 'sfx_ko_faint.mp3',
    parry_v_cut: 'sfx_parry_v_cut.mp3'
  };

  function readMuted() {
    try { return global.localStorage.getItem(MUTE_KEY) === '1'; } catch (_) { return false; }
  }
  function saveMuted(val) {
    try { global.localStorage.setItem(MUTE_KEY, val ? '1' : '0'); } catch (_) {}
  }
  function nowMs() {
    return (global.performance && performance.now) ? performance.now() : Date.now();
  }
  function clamp(v, min, max) { return v < min ? min : (v > max ? max : v); }

  var ctx = null, compressor = null, masterGain = null;
  var muted = readMuted();
  var masterVol = 1.0;
  var activeVoices = 0;
  var unlocked = false;
  var buffers = new Map();
  var inflight = new Map();
  var lastPlayed = new Map();
  var loops = new Map();
  var wantLoop = new Set();

  function ensureContext() {
    if (ctx) return ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC({ latencyHint: 'interactive' });
      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.15;
      compressor.knee.value = 12;

      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : masterVol;
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);
    } catch (_) {
      ctx = null;
    }
    return ctx;
  }

  function unlock() {
    if (global.navigator && global.navigator.audioSession) {
      try { global.navigator.audioSession.type = 'playback'; } catch (_) {}
    }
    var c = ensureContext();
    if (!c) return;
    if (!unlocked) {
      unlocked = true;
      try {
        var b = c.createBuffer(1, 1, 22050);
        var s = c.createBufferSource();
        s.buffer = b;
        s.connect(c.destination);
        s.start(0);
      } catch (_) {}
    }
    if (c.state === 'suspended' || c.state === 'interrupted') {
      try { c.resume().catch(function () {}); } catch (_) {}
    }
    // v216: keep unlock listeners attached so iPad Safari always recovers from 'interrupted'/'suspended'
  }

  var unlockEvents = ['pointerdown', 'touchend', 'click'];
  function detachUnlock() {
    for (var i = 0; i < unlockEvents.length; i++) {
      global.removeEventListener(unlockEvents[i], unlock, true);
    }
  }
  for (var i = 0; i < unlockEvents.length; i++) {
    global.addEventListener(unlockEvents[i], unlock, { capture: true, passive: true });
  }
  if (global.document && global.document.addEventListener) {
    global.document.addEventListener('visibilitychange', function () {
      if (!global.document.hidden && ctx && (ctx.state === 'suspended' || ctx.state === 'interrupted')) {
        try { ctx.resume().catch(function () {}); } catch (_) {}
      }
    });
  }

  function load(id) {
    if (buffers.has(id)) {
      var cached = buffers.get(id);
      return Promise.resolve(cached === 'missing' ? null : cached);
    }
    if (inflight.has(id)) return inflight.get(id);
    var file = SFX_FILES[id];
    var c = ensureContext();
    if (!file || !c || !global.fetch) {
      buffers.set(id, 'missing');
      return Promise.resolve(null);
    }
    var urls = [BASE_PATH + file];
    if (BASE_PATH !== REMOTE_BASE_PATH) urls.push(REMOTE_BASE_PATH + file);
    if (BASE_PATH !== './assets/sfx/') urls.push('./assets/sfx/' + file);
    function tryFetch(idx) {
      if (idx >= urls.length) return Promise.reject(new Error('all failed'));
      var u = urls[idx];
      var fOpts = u.indexOf('http') === 0 ? { mode: 'cors' } : { credentials: 'same-origin' };
      return global.fetch(u, fOpts).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.arrayBuffer();
      }).then(function (ab) {
        return c.decodeAudioData(ab);
      }).catch(function () {
        return tryFetch(idx + 1);
      });
    }
    var p = tryFetch(0)
      .then(function (buf) {
        buffers.set(id, buf);
        inflight.delete(id);
        return buf;
      })
      .catch(function () {
        inflight.delete(id);
        return null;
      });
    inflight.set(id, p);
    return p;
  }

  function connectOut(source, gainVal, panVal) {
    var g = ctx.createGain();
    g.gain.value = gainVal;
    var panner = null;
    if (panVal && ctx.createStereoPanner) {
      panner = ctx.createStereoPanner();
      panner.pan.value = clamp(panVal, -1, 1);
      source.connect(panner);
      panner.connect(g);
    } else {
      source.connect(g);
    }
    g.connect(compressor);
    return { gain: g, panner: panner };
  }

  function disconnectNode(n) { try { if (n) n.disconnect(); } catch (_) {} }

  function play(id, opts) {
    if (muted || !SFX_FILES[id]) return false;
    var c = ensureContext();
    if (!c || activeVoices >= MAX_VOICES) return false;
    if (c.state === 'suspended' || c.state === 'interrupted') {
      try { c.resume().catch(function () {}); } catch (_) {}
      if (c.state !== 'running') { load(id); return false; }
    }
    if (c.state !== 'running') return false;
    var t = nowMs();
    if (t - (lastPlayed.get(id) || 0) < COOLDOWN_MS) return false;
    var buf = buffers.get(id);
    if (buf === 'missing') return false;
    if (!buf) {
      var reqAt = t;
      load(id).then(function (loaded) {
        if (loaded && !muted && nowMs() - reqAt < 2500 && ctx && ctx.state === 'running' && activeVoices < MAX_VOICES) {
          play(id, opts);
        }
      });
      return false;
    }

    opts = opts || {};
    var src = c.createBufferSource();
    src.buffer = buf;
    if (opts.rate != null) src.playbackRate.value = opts.rate;
    if (opts.detune != null && src.detune) src.detune.value = opts.detune;
    var chain = connectOut(src, opts.gain != null ? opts.gain : 0.85, opts.pan || 0);

    lastPlayed.set(id, t);
    activeVoices++;
    src.onended = function () {
      activeVoices = Math.max(0, activeVoices - 1);
      disconnectNode(src);
      disconnectNode(chain.panner);
      disconnectNode(chain.gain);
    };
    try { src.start(0); return true; } catch (_) {
      activeVoices = Math.max(0, activeVoices - 1);
      return false;
    }
  }

  function startLoop(id, opts) {
    opts = opts || {};
    if (!SFX_FILES[id]) return false;
    var c = ensureContext();
    if (!c) return false;
    wantLoop.add(id);
    var target = muted ? 0.0001 : (opts.gain != null ? opts.gain : 0.65);
    var fadeSec = Math.max(0.01, (opts.fadeInMs != null ? opts.fadeInMs : 150) / 1000);
    var existing = loops.get(id);
    if (existing) {
      var now0 = c.currentTime;
      existing.gain.gain.cancelScheduledValues(now0);
      existing.gain.gain.setValueAtTime(Math.max(0.0001, existing.gain.gain.value), now0);
      existing.gain.gain.linearRampToValueAtTime(Math.max(0.0001, target), now0 + fadeSec);
      return true;
    }
    var buf = buffers.get(id);
    if (buf === 'missing') return false;
    if (!buf) {
      load(id).then(function (loaded) {
        if (loaded && wantLoop.has(id) && !loops.has(id) && c.state === 'running') startLoop(id, opts);
      });
      return false;
    }
    if (c.state !== 'running') return false;
    var src = c.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    if (opts.rate != null) src.playbackRate.value = opts.rate;
    var chain = connectOut(src, 0.0001, opts.pan || 0);
    var now = c.currentTime;
    chain.gain.gain.setValueAtTime(0.0001, now);
    chain.gain.gain.linearRampToValueAtTime(Math.max(0.0001, target), now + fadeSec);
    src.onended = function () {
      disconnectNode(src);
      disconnectNode(chain.panner);
      disconnectNode(chain.gain);
    };
    loops.set(id, { source: src, gain: chain.gain, panner: chain.panner });
    try { src.start(0); return true; } catch (_) { loops.delete(id); return false; }
  }

  function stopLoop(id, fadeOutMs) {
    wantLoop.delete(id);
    var entry = loops.get(id);
    if (!entry || !ctx) return false;
    loops.delete(id);
    var now = ctx.currentTime;
    var fadeSec = Math.max(0.01, (fadeOutMs != null ? fadeOutMs : 150) / 1000);
    var g = entry.gain.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(Math.max(0.0001, g.value), now);
    g.linearRampToValueAtTime(0.0001, now + fadeSec);
    try { entry.source.stop(now + fadeSec + 0.02); } catch (_) {}
    return true;
  }

  function setMuted(flag) {
    muted = !!flag;
    saveMuted(muted);
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : masterVol, ctx.currentTime, 0.015);
    }
    return muted;
  }

  function preload(ids) {
    var list = ids || Object.keys(SFX_FILES);
    for (var j = 0; j < list.length; j++) load(list[j]);
  }

  global.__pokeSfx = {
    __isPokeSfx: true,
    SFX_FILES: SFX_FILES,
    unlock: unlock,
    load: load,
    preload: preload,
    play: play,
    startLoop: startLoop,
    stopLoop: stopLoop,
    setMuted: setMuted,
    isMuted: function () { return muted; },
    setVolume: function (v) {
      masterVol = clamp(v, 0, 1);
      if (masterGain && ctx && !muted) masterGain.gain.setTargetAtTime(masterVol, ctx.currentTime, 0.015);
    },
    setBasePath: function (path) { BASE_PATH = path.replace(/\/?$/, '/'); },
    getStatus: function (id) {
      var v = buffers.get(id);
      return v === 'missing' ? 'missing' : (v ? 'ready' : (inflight.has(id) ? 'loading' : 'idle'));
    },
    get context() { return ctx; },
    get activeVoices() { return activeVoices; }
  };
})(window);
