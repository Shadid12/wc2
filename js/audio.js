// Both factions have recorded playlists and unit voices: Harvester, Warrior and Knight for Wicker Concord, Grubber and Duskmoth for Gloamroot. Other sounds are synthesised.
const Snd = (() => {
  let ac, out, mus, nb, on = true, musOn = true, last = {}, timer = 0, step = 0, next = 0, faction = null;
  const scale = [0, 1, 3, 5, 7, 8, 10], root = 130.8, R = Math.random;
  const musicTrack = document.getElementById('musicTrack');
  const songs = {
    wick: ['March_of_the_Wicker_Kin.mp3', 'Where_the_Willow_Bends.mp3'],
    gloam: ['The_Breathing_Gloam_Root.mp3', 'The_Mossy_Jig.mp3'],
  };
  const response = new Audio();
  response.volume = .83;
  // Takes recorded for each moment by scripts/wick-voices.mjs and scripts/gloam-voices.mjs.
  const troopLines = {
    warrior: { ready: 1, select: 3, move: 3, attack: 3, hold: 1 },
    knight: { ready: 1, select: 3, move: 3, attack: 3, hold: 1 },
    grubber: { ready: 1, select: 3, move: 3, build: 2, wood: 2, mine: 2, aether: 2, mend: 2, attack: 3 },
    moth: { ready: 1, select: 3, move: 3, attack: 3, hold: 1 },
  };
  const harvesterTasks = new Set(['wood', 'build', 'mine']);
  let lastLine = '', greeting = false;
  // One voice at a time, but an order may cut short a unit answering its selection.
  const busy = () => !response.paused && !greeting;
  function speak(clip, fallback, greets = false) {
    greeting = greets;
    response.src = `assets/voices/${clip}.mp3`;
    response.play().catch(err => {
      if (err.name !== 'AbortError' && faction) play(fallback);
    });
  }
  const hasVoice = (type, moment) => !!(troopLines[type] && (!moment || troopLines[type][moment]));
  function troop(type, moment) {
    const count = troopLines[type]?.[moment];
    if (!on || !faction || !count) return;
    const greets = moment === 'select', fallback = (greets ? 'sel_' : 'ack_') + faction;
    if (greets ? !response.paused : busy()) { if (greets) play(fallback); return; }
    const takes = Array.from({ length: count }, (_, i) => `${type}/${moment}-${i + 1}`);
    const fresh = takes.filter(line => line !== lastLine), pool = fresh.length ? fresh : takes;
    lastLine = pool[Math.floor(R() * pool.length)];
    speak(lastLine, fallback, greets);
  }
  function harvester(task, workers) {
    if (!on || faction !== 'wick' || busy()) return;
    // Prefer the job-specific line, varying repeated orders without a chorus of voices.
    const speaker = workers[Math.floor(R() * workers.length)];
    const job = harvesterTasks.has(task) ? task : null;
    const replies = ['ready', 'concord'].filter(line => line !== lastLine);
    const line = job && job !== lastLine ? job : replies[Math.floor(R() * replies.length)];
    lastLine = line;
    speak(`harvester/${speaker.female ? 'female' : 'male'}-${line}`, 'ack_wick');
  }
  let song = 0;
  musicTrack.volume = .35;
  musicTrack.addEventListener('ended', () => {
    if (!songs[faction]) return;
    song = (song + 1) % songs[faction].length;
    syncMusic();
  });
  // The synthesised Gloamroot tune only stands in when its recording cannot play.
  function setSynth(playing) {
    clearInterval(timer);
    if (mus) mus.gain.value = playing ? .16 : 0;
    if (playing) {
      next = ac.currentTime + .3;
      timer = setInterval(tune, 120);
    }
  }
  function syncMusic() {
    setSynth(false);
    const list = songs[faction];
    if (musOn && list) {
      const src = list[song];
      if (musicTrack.getAttribute('src') !== src) musicTrack.src = src;
      if (musicTrack.paused) musicTrack.play().catch(err => {
        if (err.name === 'AbortError') return;
        console.warn('Music unavailable', src, err);
        if (musOn && faction === 'gloam' && ac) setSynth(true);
      });
    } else {
      musicTrack.pause();
      if (!list && musicTrack.hasAttribute('src')) {
        song = 0;
        musicTrack.removeAttribute('src');
        musicTrack.load();
      }
    }
  }
  function stopMusic() {
    response.pause();
    faction = null;
    syncMusic();
  }
  function start(f) {
    response.pause();
    lastLine = '';
    if (f !== faction) song = 0;
    faction = f;
    try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); mus = ac.createGain(); const d = ac.createDelay(1), fb = ac.createGain(); d.delayTime.value = .42; fb.gain.value = .36; mus.connect(out); mus.connect(d); d.connect(fb); fb.connect(d); fb.connect(out); nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = R() * 2 - 1; } ac.resume(); } catch (e) { ac = null; }
    syncMusic();
  }
  const tone = (f0, f1, d, type, v, t = 0, dst) => { const o = ac.createOscillator(), g = ac.createGain(), T = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + d); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .006); g.gain.exponentialRampToValueAtTime(.0008, T + d); o.connect(g); g.connect(dst || out); o.start(T); o.stop(T + d + .02); };
  const noise = (d, fr, q, v, t = 0, type = 'bandpass') => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), T = ac.currentTime + t; s.buffer = nb; f.type = type; f.frequency.value = fr; f.Q.value = q; g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(.0008, T + d); s.connect(f); f.connect(g); g.connect(out); s.start(T, R() * .5); s.stop(T + d); };
  function tune() { if (!ac || !musOn) { if (ac) next = ac.currentTime + .2; return; } while (next < ac.currentTime + .4) { const t = Math.max(0, next - ac.currentTime), b = step % 32, bar = (step >> 5) % 4, base = [0, 5, 3, 4][bar]; const n = i => root * Math.pow(2, (scale[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7)) / 12); if (b % 16 === 0) { tone(n(base) / 2, n(base) / 2, 4.2, 'triangle', .5, t, mus); tone(n(base + 4) / 2, n(base + 4) / 2, 4, 'sine', .32, t, mus); } if (R() < (b % 4 === 0 ? .8 : .28)) tone(n(base + [0, 2, 4, 7, 9][R() * 5 | 0]), n(base) * .5, .9, 'triangle', .3 + R() * .2, t, mus); if (b % 8 === 0 && R() < .7) tone(90, 50, .3, 'sine', .6, t, mus); step++; next += .2; } }
  const F = {
    hit: v => { noise(.09, 2600, 3, .3 * v); tone(900 + R() * 500, 400, .1, 'square', .05 * v); }, chop: v => { noise(.07, 900, 2, .3 * v); tone(220, 90, .07, 'triangle', .2 * v); }, fell: v => noise(.6, 500, .7, .25 * v), shot: v => noise(.1, 1800, 1.4, .16 * v), cannon: v => { tone(150, 40, .3, 'sine', .5 * v); noise(.2, 400, .6, .4 * v); }, arc: v => { tone(1800, 300, .16, 'sawtooth', .07 * v); },
    boom: v => { tone(110, 28, .55, 'sine', .7 * v); noise(.5, 300, .5, .6 * v, 0, 'lowpass'); }, splat: v => { noise(.3, 600, 1, .4 * v); tone(260, 70, .25, 'sine', .3 * v); }, die: v => { tone(300 + R() * 80, 90, .3, 'sawtooth', .07 * v); noise(.2, 500, 1, .15 * v); }, collapse: v => { noise(1.2, 240, .5, .8 * v, 0, 'lowpass'); tone(80, 25, .9, 'sine', .5 * v); },
    swing: v => { noise(.16, 700 + R() * 300, 1.2, .1 * v, .12); noise(.1, 1500, 1.4, .09 * v, .2); },
    crackle: v => { for (let i = 0; i < 3; i++) noise(.03 + R() * .04, 1400 + R() * 2600, 2, (.05 + R() * .1) * v, i * .07 * R()); },
    spell: v => { tone(520, 1040, .4, 'sine', .16 * v); tone(780, 1560, .5, 'sine', .1 * v, .06); }, place: v => { noise(.2, 300, .8, .4 * v); tone(140, 80, .2, 'triangle', .3 * v); }, built: () => { tone(392, 392, .25, 'triangle', .22); tone(587, 587, .4, 'triangle', .22, .13); }, ready: () => tone(494, 494, .22, 'triangle', .16), research: () => [392, 494, 587, 784].forEach((f, i) => tone(f, f, .3, 'triangle', .18, i * .09)),
    alarm: () => { for (let i = 0; i < 2; i++) { tone(330, 330, .22, 'sawtooth', .1, i * .26); tone(247, 247, .22, 'sawtooth', .1, i * .26 + .11); } }, error: () => tone(170, 130, .16, 'square', .08), click: () => tone(700, 500, .05, 'triangle', .12), drop: v => tone(1200, 1500, .07, 'sine', .04 * v),
    sel_wick: () => { tone(420 + R() * 60, 520, .09, 'triangle', .18); tone(560, 640, .1, 'triangle', .12, .08); }, ack_wick: () => { tone(520, 400, .09, 'triangle', .18); tone(400, 600, .12, 'triangle', .14, .08); }, sel_gloam: () => { tone(150 + R() * 40, 210, .13, 'sawtooth', .09); tone(230, 160, .1, 'triangle', .16, .07); }, ack_gloam: () => { tone(220, 140, .12, 'sawtooth', .09); tone(140, 190, .14, 'triangle', .18, .09); },
    win: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, f, .9, 'triangle', .22, i * .16)), lose: () => [330, 311, 262, 196].forEach((f, i) => tone(f, f, 1, 'triangle', .22, i * .28)),
  };
  const play = (n, v = 1) => { if (!ac || !on || !F[n] || v < .03) return; const t = ac.currentTime, gap = { hit: .05, shot: .05, chop: .07, die: .06, drop: .1, boom: .06 }[n] || .03; if (t - (last[n] || -1) < gap) return; last[n] = t; F[n](v); };
  return {
    stopMusic, start, play, harvester, hasVoice, troop,
    get on() { return on; }, set on(v) { on = v; if (!v) response.pause(); },
    get music() { return musOn; },
    set music(v) { musOn = v; syncMusic(); }
  };
})();
