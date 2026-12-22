/*! CriesArena2d v183 - Dedicated KO Cries for Arena 2D (iPad Pro M1 Safari WebKit / GitHub Pages / Gemini Canvas) */
(function (global) {
  'use strict';
  if (global.CriesArena2d && global.CriesArena2d.__isCriesArena2d) return;

  // Copied from index.html CRIES_BASE_URLS and extended with dedicated Arena 2D paths first
  var CRIES_ARENA_BASE_URLS = [
    './CriesArena2d/',
    'https://char1lesgit.github.io/work-gamePK/CriesArena2d/',
    'https://char1lesgit.github.io/work-gamePK/cries/',
    'https://char1lesgit.github.io/work-gamePK/cries2/'
  ];
  var _failedPads = new Set();

  // Dedicated KO faint cry tuning for every Pokemon in Arena 2D (_eaCatalog)
  var KO_CRY_PRESETS = {
    3:   { name: 'Venusaur',  file: '003.mp3', volume: 0.62, startRate: 0.80, endRate: 0.56, rampSec: 0.65 },
    6:   { name: 'Charizard', file: '006.mp3', volume: 0.68, startRate: 0.82, endRate: 0.55, rampSec: 0.72 },
    9:   { name: 'Blastoise', file: '009.mp3', volume: 0.64, startRate: 0.80, endRate: 0.56, rampSec: 0.65 },
    25:  { name: 'Pikachu',   file: '025.mp3', volume: 0.60, startRate: 0.90, endRate: 0.62, rampSec: 0.48 },
    59:  { name: 'Arcanine',  file: '059.mp3', volume: 0.62, startRate: 0.84, endRate: 0.58, rampSec: 0.60 },
    65:  { name: 'Alakazam',  file: '065.mp3', volume: 0.58, startRate: 0.86, endRate: 0.60, rampSec: 0.55 },
    94:  { name: 'Gengar',    file: '094.mp3', volume: 0.62, startRate: 0.86, endRate: 0.56, rampSec: 0.62 },
    112: { name: 'Rhydon',    file: '112.mp3', volume: 0.64, startRate: 0.78, endRate: 0.52, rampSec: 0.70 },
    130: { name: 'Gyarados',  file: '130.mp3', volume: 0.66, startRate: 0.80, endRate: 0.52, rampSec: 0.74 },
    131: { name: 'Lapras',    file: '131.mp3', volume: 0.60, startRate: 0.82, endRate: 0.56, rampSec: 0.66 },
    143: { name: 'Snorlax',   file: '143.mp3', volume: 0.64, startRate: 0.74, endRate: 0.48, rampSec: 0.78 },
    144: { name: 'Articuno',  file: '144.mp3', volume: 0.64, startRate: 0.85, endRate: 0.58, rampSec: 0.68 },
    145: { name: 'Zapdos',    file: '145.mp3', volume: 0.64, startRate: 0.86, endRate: 0.58, rampSec: 0.64 },
    146: { name: 'Moltres',   file: '146.mp3', volume: 0.64, startRate: 0.84, endRate: 0.56, rampSec: 0.68 },
    149: { name: 'Dragonite', file: '149.mp3', volume: 0.66, startRate: 0.80, endRate: 0.54, rampSec: 0.70 },
    150: { name: 'Mewtwo',    file: '150.mp3', volume: 0.68, startRate: 0.82, endRate: 0.52, rampSec: 0.75 }
  };

  var DEFAULT_KO_PRESET = { volume: 0.60, startRate: 0.82, endRate: 0.58, rampSec: 0.60 };
  var MUTE_KEY = 'pg1_cries_arena_muted';
  var COOLDOWN_MS = 120;

  var _ctx = null;
  var _muted = false;
  var _bufferCache = new Map();
  var _urlResolved = new Map();
  var _loading = new Map();
  var _lastPlayed = new Map();
  var _stats = { played: 0, missed: 0, cached: 0 };

  try { _muted = global.localStorage && global.localStorage.getItem(MUTE_KEY) === '1'; } catch (_) {}

  function clamp(v, min, max) {
    return v < min ? min : (v > max ? max : v);
  }

  function padId(pokeId) {
    var n = Math.floor(Number(pokeId) || 0);
    if (n <= 0) return '';
    return String(n).padStart(3, '0');
  }

  function isGloballyMuted() {
    if (_muted) return true;
    try {
      if (typeof global.muted !== 'undefined' && global.muted) return true;
      if (global.localStorage && global.localStorage.getItem('pg1_sfx_muted') === '1') return true;
    } catch (_) {}
    return false;
  }

  function getAudioContext() {
    if (_ctx && _ctx.state !== 'closed') return _ctx;
    try {
      var sharedCtx = (global.__pokeSfx && global.__pokeSfx.context) || global.audioCtx;
      if (sharedCtx && sharedCtx.state !== 'closed') {
        _ctx = sharedCtx;
        return _ctx;
      }
    } catch (_) {}
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try {
      _ctx = new AC();
      return _ctx;
    } catch (_) {
      return null;
    }
  }

  function unlock() {
    var c = getAudioContext();
    if (c && (c.state === 'suspended' || c.state === 'interrupted')) {
      try { c.resume().catch(function () {}); } catch (_) {}
    }
  }

  if (global.addEventListener) {
    ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
      global.addEventListener(ev, unlock, { passive: true, capture: true });
    });
  }

  function decodeBase64ToArrayBuffer(b64) {
    if (!b64 || typeof global.atob !== 'function') return null;
    var bin = global.atob(b64);
    var len = bin.length;
    var bytes = new Uint8Array(len);
    for (var i = 0; i < len; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }

  function playBuffer(decoded, opts) {
    var c = getAudioContext();
    if (!decoded || !c) return false;
    try {
      if (c.state === 'suspended' || c.state === 'interrupted') c.resume().catch(function () {});
      var src = c.createBufferSource();
      var gain = c.createGain();
      var now = c.currentTime;
      var vol = clamp(typeof opts.volume === 'number' ? opts.volume : 0.6, 0.02, 1.0);
      var startRate = clamp(typeof opts.startRate === 'number' ? opts.startRate : 1.0, 0.35, 2.0);
      var endRate = typeof opts.endRate === 'number' ? clamp(opts.endRate, 0.35, 2.0) : startRate;
      var rampSec = typeof opts.rampSec === 'number' ? clamp(opts.rampSec, 0.05, 1.5) : 0;

      src.buffer = decoded;
      src.playbackRate.setValueAtTime(startRate, now);
      if (rampSec > 0 && Math.abs(endRate - startRate) > 0.01) {
        src.playbackRate.linearRampToValueAtTime(endRate, now + rampSec);
      }

      gain.gain.setValueAtTime(vol, now);
      var dur = (typeof decoded.duration === 'number' && decoded.duration > 0) ? decoded.duration / Math.max(0.4, endRate) : 1.2;
      if (opts.fadeOut) {
        var fadeStart = now + Math.max(0.15, dur * 0.62);
        gain.gain.setValueAtTime(vol, fadeStart);
        gain.gain.linearRampToValueAtTime(0.001, fadeStart + Math.min(0.45, Math.max(0.18, dur * 0.38)));
      }

      src.connect(gain);
      gain.connect(c.destination);
      src.onended = function () {
        try { src.disconnect(); } catch (_) {}
        try { gain.disconnect(); } catch (_) {}
      };
      src.start(now);
      _stats.played++;
      return true;
    } catch (_) {
      return false;
    }
  }

  function playFallbackAudio(url, opts) {
    if (!url || typeof global.Audio !== 'function') return false;
    try {
      var a = new global.Audio(url);
      a.volume = clamp(typeof opts.volume === 'number' ? opts.volume : 0.6, 0.02, 1.0);
      a.playbackRate = clamp(typeof opts.startRate === 'number' ? opts.startRate : 1.0, 0.4, 2.0);
      var p = a.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
      _stats.played++;
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadCry(pokeId) {
    var pad = padId(pokeId);
    if (!pad) return Promise.resolve(null);
    if (_bufferCache.has(pad)) {
      return Promise.resolve({ decoded: _bufferCache.get(pad), url: _urlResolved.get(pad) || null });
    }
    if (_loading.has(pad)) return _loading.get(pad);

    var p = (async function () {
      var c = getAudioContext();
      // 1) Optional embedded base64 bank (Canvas / offline single-file mode)
      var b64Map = global.__PG1_CRIES_ARENA_B64__;
      if (b64Map && (b64Map[pad] || b64Map[String(Number(pokeId))])) {
        try {
          var ab0 = decodeBase64ToArrayBuffer(b64Map[pad] || b64Map[String(Number(pokeId))]);
          if (ab0 && c && typeof c.decodeAudioData === 'function') {
            var dec0 = await c.decodeAudioData(ab0);
            _bufferCache.set(pad, dec0);
            _stats.cached = _bufferCache.size;
            return { decoded: dec0, url: null };
          }
        } catch (_) {}
      }

      // 2) Try local CriesArena2d/ first, then original GitHub cries/ URLs
      if (_failedPads.has(pad)) return null;
      if (typeof global.fetch !== 'function') return null;
      var fileName = pad + '.mp3';
      for (var i = 0; i < CRIES_ARENA_BASE_URLS.length; i++) {
        var url = CRIES_ARENA_BASE_URLS[i] + fileName;
        try {
          var res = await global.fetch(url);
          if (!res || !res.ok) continue;
          _urlResolved.set(pad, url);
          var ab = await res.arrayBuffer();
          if (c && typeof c.decodeAudioData === 'function') {
            var decoded = await c.decodeAudioData(ab);
            _bufferCache.set(pad, decoded);
            _stats.cached = _bufferCache.size;
            return { decoded: decoded, url: url };
          }
          return { decoded: null, url: url };
        } catch (_) {}
      }
      _failedPads.add(pad);
      return null;
    })();

    _loading.set(pad, p);
    return p.then(function (result) {
      _loading.delete(pad);
      return result;
    }, function () {
      _loading.delete(pad);
      return null;
    });
  }

  async function play(pokeId, opts) {
    if (isGloballyMuted()) return false;
    var pad = padId(pokeId);
    if (!pad) return false;

    var now = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
    var last = _lastPlayed.get(pad) || 0;
    if (now - last < COOLDOWN_MS) return false;
    _lastPlayed.set(pad, now);

    unlock();
    var o = opts || {};
    var playOpts = {
      volume: typeof o.volume === 'number' ? o.volume : 0.55,
      startRate: typeof o.startRate === 'number' ? o.startRate : (typeof o.rate === 'number' ? o.rate : 1.0),
      endRate: typeof o.endRate === 'number' ? o.endRate : (typeof o.rate === 'number' ? o.rate : 1.0),
      rampSec: typeof o.rampSec === 'number' ? o.rampSec : 0,
      fadeOut: !!o.fadeOut
    };

    var cached = _bufferCache.get(pad);
    if (cached && playBuffer(cached, playOpts)) return true;

    var resolvedUrl = _urlResolved.get(pad);
    if (resolvedUrl && !getAudioContext()) {
      return playFallbackAudio(resolvedUrl, playOpts);
    }

    var result = await loadCry(pokeId);
    if (!result) {
      _stats.missed++;
      return false;
    }
    if (result.decoded && playBuffer(result.decoded, playOpts)) return true;
    if (result.url) return playFallbackAudio(result.url, playOpts);
    _stats.missed++;
    return false;
  }

  function playKO(pokeId, opts) {
    var idNum = Math.floor(Number(pokeId) || 0);
    if (idNum <= 0) return Promise.resolve(false);
    var preset = KO_CRY_PRESETS[idNum] || DEFAULT_KO_PRESET;
    var o = opts || {};
    var isBoss = !!o.isBoss;
    return play(idNum, {
      volume: typeof o.volume === 'number' ? o.volume : clamp(preset.volume + (isBoss ? 0.08 : 0), 0.1, 1.0),
      startRate: typeof o.startRate === 'number' ? o.startRate : preset.startRate,
      endRate: typeof o.endRate === 'number' ? o.endRate : (isBoss ? Math.max(0.45, preset.endRate - 0.05) : preset.endRate),
      rampSec: typeof o.rampSec === 'number' ? o.rampSec : (preset.rampSec + (isBoss ? 0.12 : 0)),
      fadeOut: true
    });
  }

  function preload(pokeIds) {
    if (!Array.isArray(pokeIds)) return Promise.resolve([]);
    var seen = new Set();
    var unique = [];
    for (var i = 0; i < pokeIds.length; i++) {
      var id = Math.floor(Number(pokeIds[i]) || 0);
      if (id > 0 && !seen.has(id)) {
        seen.add(id);
        unique.push(id);
      }
    }
    return Promise.all(unique.map(loadCry));
  }

  function setMuted(val) {
    _muted = !!val;
    try { if (global.localStorage) global.localStorage.setItem(MUTE_KEY, _muted ? '1' : '0'); } catch (_) {}
    return _muted;
  }

  global.CriesArena2d = {
    __isCriesArena2d: true,
    version: 'v183',
    baseUrls: CRIES_ARENA_BASE_URLS.slice(),
    presets: KO_CRY_PRESETS,
    play: play,
    playKO: playKO,
    preload: preload,
    setMuted: setMuted,
    isMuted: function () { return isGloballyMuted(); },
    unlock: unlock,
    getStats: function () {
      return {
        played: _stats.played,
        missed: _stats.missed,
        cached: _bufferCache.size,
        presets: Object.keys(KO_CRY_PRESETS).length
      };
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
