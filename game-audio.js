// 唐武僧 · music, battle cues and independent saved controls.
(function () {
  "use strict";
  let bank = window.TangAudioBank;
  const bankURL = document.currentScript?.dataset.bankSrc;
  const Audio = window.AudioContext || window.webkitAudioContext;
  const byId = id => document.getElementById(id);
  const settings = byId("audioSettings");
  const openers = [byId("soundBtn"), byId("pauseSound")];
  if (!Audio || (!bank && !bankURL)) {
    for (const button of openers) button.disabled = true;
    return;
  }
  function preference(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch (_) { return fallback; }
  }
  // 75% keeps the previous mix and leaves headroom to turn either channel up.
  const defaultVolume = 75;
  function channel(id, key, fallback) {
    const saved = Number(preference(key + "-volume", defaultVolume));
    return {
      key, enabled: preference(key, fallback) !== "off",
      volume: Number.isInteger(saved) && saved > 0 && saved <= 100 ? saved : defaultVolume,
      toggle: byId(id + "Toggle"), slider: byId(id + "Volume"), value: byId(id + "Value")
    };
  }
  const sfx = channel("effects", "tangquan-audio", "on");
  const music = channel("music", "tangquan-music", sfx.enabled ? "on" : "off");
  let context, score, effects, samples, playing, loading;
  let scene = { name: "road", chapter: 0 }, generation = 0;
  const voices = new Set(), last = new Map();

  // Keep the audio context tied to the user's gesture, even if the bank
  // arrives later. Only start the scene that is still active at that time.
  let pending = false;
  function prepare() {
    if (bank || pending || (!music.enabled && !sfx.enabled)) return;
    const script = document.createElement("script");
    pending = true;
    script.fetchPriority = "low";
    script.src = bankURL;
    script.onload = () => {
      bank = window.TangAudioBank;
      pending = false;
      if (context && bank) initSamples();
    };
    script.onerror = () => {
      pending = false;
      script.remove();
    };
    document.head.appendChild(script);
  }
  function initSamples() {
    samples = decode("effects").catch(() => { console.warn("音效解码失败"); });
    mix();
  }

  // Same sound at different intensities. Cooldowns keep volleys and chain kills
  // to one audible event per group without touching the game's random stream.
  // cue: [sample, gain, playback rate, minimum interval, pitch variation]
  const cues = {
    tap:     ["tap", .13, 1.14, .07],
    buy:     ["coin", .22, 1, .16],
    coin:    ["coin", .115, 1.24, .21, .04],
    xp:      ["tap", .055, 1.75, .15, .07],
    cast:    ["air", .083, 1.04, .22, .08],
    hit:     ["thud", .15, 1.14, .115, .09],
    crit:    ["whip", .19, 1.2, .2, .06],
    hurt:    ["punch", .45, .83, .35, .04],
    dash:    ["wind", .29, 1.65, .3],
    parry:   ["clang", .21, 1, .35],
    bead:    ["bolt", .10, 1.15, .28, .07],
    shot:    ["bolt", .14, .73, .38, .04],
    sweep:   ["wind", .165, 1.4, .38, .05],
    staff:   ["wood", .20, .92, .21, .06],
    seal:    ["crush", .23, 1.17, .28],
    blast:   ["crush", .15, .94, .22, .09],
    slam:    ["crush", .4, .74, .26],
    summon:  ["magic", .105, 1.33, .5],
    warning: ["bell", .29, .75, .5],
    elite:   ["bell", .18, 1.23, .5],
    boss:    ["gong", .33, .65, .8],
    lotus:   ["magic", .085, 1.05, .6],
    level:   ["rise", .22, 1.08, .4],
    unlock:  ["sparkle", .22, 1, .35],
    win:     ["win", .27, 1, 1],
    loss:    ["loss", .26, .85, 1]
  };

  // One small script per chapter works offline as well as on Pages. Keep only
  // the current chapter in memory and share its request across boss handoffs.
  let cachedChapter, chapterPromise;
  function chapterScore(chapter) {
    if (chapter === cachedChapter) return chapterPromise;
    cachedChapter = chapter;
    chapterPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = bank.chapters[chapter - 1];
      script.onload = script.onerror = () => {
        script.remove();
        if (script.score) resolve(script.score);
        else {
          if (cachedChapter === chapter) cachedChapter = null;
          reject(new Error("关卡配乐未加载"));
        }
      };
      document.head.appendChild(script);
    });
    return chapterPromise;
  }
  function decode(key, source = bank) {
    const raw = atob(source[key].audio || source[key]), data = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) data[i] = raw.charCodeAt(i);
    return context.decodeAudioData(data.buffer);
  }
  function fade(node, value, seconds) {
    const now = context.currentTime;
    const gain = node.gain;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(value, now, seconds / 4);
  }
  // Use complementary sine and cosine ramps so the beat stays audible at the handoff.
  function transition(next) {
    const now = context.currentTime;
    const duration = playing && next ? .55 : .25;
    // Keep the menu about 6 dB quieter, including during crossfades.
    const target = next?.scene.name === "road" ? .5 : 1;
    const outgoing = playing?.volume.gain;
    const from = outgoing?.value ?? 0;
    outgoing?.cancelScheduledValues(now);
    outgoing?.setValueAtTime(from, now);
    next?.volume.gain.setValueAtTime(0, now);
    const steps = 24;
    for (let step = 1; step <= steps; step++) {
      const fraction = step / steps, time = now + duration * fraction;
      const angle = fraction * Math.PI / 2;
      outgoing?.linearRampToValueAtTime(from * Math.cos(angle), time);
      next?.volume.gain.linearRampToValueAtTime(target * Math.sin(angle), time);
    }
    playing?.source.stop(now + duration);
    next?.source.start(now, next.source.loopStart);
    playing = next;
  }
  function mix() {
    if (!context || !bank) return;
    fade(score, music.enabled ? .47 * music.volume / defaultVolume : 0, .16);
    fade(effects, sfx.enabled ? sfx.volume / defaultVolume : 0, .03);
    if (playing && (!scene || (!music.enabled && playing.scene !== scene))) transition(null);
    if (!music.enabled || !scene || playing?.scene === scene || loading === scene) return;
    loading = scene;
    playLoop(scene);
  }
  async function playLoop(request) {
    const current = () => request === scene && music.enabled;
    try {
      const pack = request.chapter ? await chapterScore(request.chapter) : bank;
      if (!current()) return;
      const buffer = await decode(request.name, pack);
      if (!current()) return;
      const source = context.createBufferSource(), volume = context.createGain();
      source.buffer = buffer;
      source.loop = true;
      const track = pack[request.name];
      if (track.duration) {
        // The offline mini tool wraps each AAC loop with the adjacent audio
        // on both sides. Skip encoder delay and keep exactly the original bars.
        source.loopStart = track.start;
        source.loopEnd = track.start + track.duration;
        const trim = context.createGain();
        trim.gain.value = track.gain;
        source.connect(trim).connect(volume);
      } else source.connect(volume);
      volume.connect(score);
      transition({ scene: request, source, volume });
    } catch (error) {
      if (!current()) return;
      console.warn("配乐播放失败", request.chapter, request.name, error);
      if (request.chapter) setScene("road");
    } finally {
      if (loading === request) loading = null;
    }
  }
  function clearVoices() {
    generation++;
    last.clear();
    for (const voice of voices) voice.stop();
    voices.clear();
  }
  function setScene(name, chapter = 0) {
    if (name !== (scene?.name ?? null) || chapter !== (scene?.chapter ?? 0)) {
      if (name === null || name === "road" || name === "fight" || name === "boss") clearVoices();
      scene = name ? { name, chapter } : null;
    }
    mix();
  }
  function unlock() {
    if (document.hidden || (!music.enabled && !sfx.enabled)) return;
    if (!context) {
      try { context = new Audio({ latencyHint: "interactive" }); } catch (_) { return; }
      score = context.createGain();
      effects = context.createGain();
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -6;
      limiter.knee.value = 5;
      limiter.ratio.value = 12;
      // Loud impacts should only compress the effects bus.
      score.connect(context.destination);
      effects.connect(limiter);
      limiter.connect(context.destination);
      if (bank) initSamples();
      else prepare();
    }
    if (context.state !== "running") context.resume().catch(() => {});
  }

  function play(key) {
    if (!samples || !sfx.enabled || document.hidden) return;
    const [clip, gain, rate, gap, variation] = cues[key];
    const now = context.currentTime, session = generation;
    if (now - (last.get(key) ?? -Infinity) < gap) return;
    last.set(key, now);
    samples.then(buffer => {
      if (!buffer || session !== generation || !sfx.enabled || document.hidden) return;
      const source = context.createBufferSource(), volume = context.createGain();
      const [start, length] = bank.regions[clip];
      source.buffer = buffer;
      source.playbackRate.value = rate * (variation ? 1 + variation * Math.sin(now * 71) : 1);
      volume.gain.value = gain;
      source.connect(volume).connect(effects);
      source.onended = () => voices.delete(source);
      voices.add(source);
      source.start(0, start, length);
    });
  }
  function render(track) {
    const value = track.enabled ? track.volume : 0;
    track.toggle.setAttribute("aria-checked", String(track.enabled));
    track.toggle.textContent = track.enabled ? "开" : "关";
    track.slider.value = value;
    track.slider.setAttribute("aria-valuetext", value + "%");
    track.slider.style.setProperty("--fill", value + "%");
    track.value.value = value + "%";
  }
  function save() {
    // Save both flags together so an old single mute setting migrates correctly.
    try {
      for (const track of [music, sfx]) {
        localStorage.setItem(track.key, track.enabled ? "on" : "off");
        localStorage.setItem(track.key + "-volume", String(track.volume));
      }
    } catch (_) {}
  }
  function setVolume(track, value) {
    track.enabled = value > 0;
    if (track.enabled) track.volume = value;
    else if (track === sfx) clearVoices();
    render(track);
    prepare();
    unlock();
    mix();
  }
  for (const track of [music, sfx]) {
    render(track);
    track.toggle.addEventListener("click", () => {
      setVolume(track, track.enabled ? 0 : track.volume);
      save();
      if (track === sfx) play("tap");
    });
    track.slider.addEventListener("input", () => setVolume(track, track.slider.valueAsNumber));
    track.slider.addEventListener("change", () => {
      save();
      if (track === sfx) play("tap");
    });
  }
  for (const button of openers) {
    button.addEventListener("click", () => {
      settings.showModal();
      play("tap");
    });
  }
  byId("audioReset").addEventListener("click", () => {
    for (const track of [music, sfx]) setVolume(track, defaultVolume);
    save();
    play("tap");
  });
  byId("audioDone").addEventListener("click", () => settings.close());
  settings.addEventListener("close", save);
  for (const type of ["pointerdown", "touchend", "keydown", "click"]) {
    document.addEventListener(type, unlock, { capture: true, passive: true });
  }
  function visibility() {
    if (!context) return;
    if (document.hidden) {
      clearVoices();
      context.suspend().catch(() => {});
    } else unlock();
  }
  document.addEventListener("visibilitychange", visibility);
  window.addEventListener("pagehide", () => context?.suspend().catch(() => {}));
  window.addEventListener("pageshow", visibility);
  window.TangAudio = {
    prepare, play, setScene,
    // Existing chapter-specific pitch cues use the same effects bus.
    get chimeBus() { return sfx.enabled && !document.hidden ? effects : null; }
  };
})();
