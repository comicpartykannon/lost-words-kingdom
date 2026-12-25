// 全部音效與音樂都在瀏覽器裡即時合成；只有英文單字是語音檔。
let ac, master, musicBus, sfxBus, voiceBus, verb, noiseBuf;
const voices = {}, raw = {}, recent = [];          // 每個地點、每個字級一個語音檔，裡面依序放著所有單字與例句
export const settings = { music: true, sfx: true };
const hz = m => 440 * 2 ** ((m - 69) / 12);

export function loadVoice(id, url) { raw[id] ??= fetch(url).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); if (ac) decode(id); }
function decode(id) {                                // 解開的聲音很占記憶體，只留最近用到的四份
  const i = recent.indexOf(id); if (i >= 0) recent.splice(i, 1); recent.push(id); while (recent.length > 4) delete voices[recent.shift()];
  if (voices[id] === undefined) { voices[id] = null; raw[id].then(b => b && ac.decodeAudioData(b.slice(0), a => { if (!recent.includes(id)) return; voices[id] = a; if (want?.id === id && performance.now() - want.t < 4000) say(id, want.clip); }, () => {})); }
}

export function unlock() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = .9;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp).connect(ac.destination);
  verb = ac.createConvolver();
  const n = ac.sampleRate * 1.9 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3.2; }
  verb.buffer = ir;
  const wet = ac.createGain(); wet.gain.value = .28; verb.connect(wet).connect(master);
  const bus = v => { const g = ac.createGain(); g.gain.value = v; g.connect(master); g.connect(verb); return g; };
  musicBus = bus(settings.music ? .3 : 0); sfxBus = bus(settings.sfx ? .75 : 0);
  voiceBus = ac.createGain(); voiceBus.gain.value = 1.15; voiceBus.connect(master);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  Object.keys(raw).slice(-4).forEach(decode);
  ac.resume();
}
export function apply() {
  if (!ac) return;
  musicBus.gain.setTargetAtTime(settings.music ? .3 : 0, ac.currentTime, .1);
  sfxBus.gain.setTargetAtTime(settings.sfx ? .75 : 0, ac.currentTime, .05);
}
export function hush(on) { if (ac) on ? ac.suspend() : ac.resume(); }

let saying = null, want = null;                    // want：聲音還沒準備好時，等它好了再播
export function say(id, clip) {
  if (!ac || !clip) return 0; if (!voices[id]) { want = { id, clip, t: performance.now() }; if (raw[id]) decode(id); return clip[1]; } want = null; try { saying && saying.stop(); } catch { /* 已經播完 */ }
  const s = saying = ac.createBufferSource(), g = ac.createGain(), end = ac.currentTime + clip[1]; s.buffer = voices[id]; s.connect(g).connect(voiceBus); g.gain.setValueAtTime(1, Math.max(ac.currentTime, end - .05)); g.gain.linearRampToValueAtTime(0, end); s.start(0, clip[0], clip[1]);
  if (settings.music) { const t = ac.currentTime; musicBus.gain.cancelScheduledValues(t); musicBus.gain.setTargetAtTime(.1, t, .05); musicBus.gain.setTargetAtTime(.3, t + clip[1], .4); }
  return clip[1];
}

function tone(bus, f, t, d, v, type = 'sine', f2) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  o.connect(g).connect(bus); o.start(t); o.stop(t + d + .03);
}
const box = (bus, m, t, v, d = 1.1) => { tone(bus, hz(m), t, d, v); tone(bus, hz(m) * 3.01, t, d * .35, v * .22); tone(bus, hz(m) * 5.4, t, .07, v * .18); };
function noise(t, d, v, f, q = 1, f2, type = 'bandpass') {
  const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0008, t + d);
  s.connect(b).connect(g).connect(sfxBus); s.start(t, Math.random() * .5); s.stop(t + d + .03);
}
// 打對的字母會依序奏出這段旋律，拼完一個字就彈完一小句。
const TUNE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
const FX = {
  cast(t, i) { box(sfxBus, TUNE[i % TUNE.length], t, .34, .8); noise(t, .16, .1, 2400, .8, 6000); },
  hit(t, i) { tone(sfxBus, 190 + i * 9, t, .16, .42, 'sine', 70); noise(t, .1, .24, 900, .7, 380); box(sfxBus, TUNE[i % TUNE.length] + 12, t + .015, .11, .4); },
  wrong(t) { tone(sfxBus, 260, t, .13, .26, 'triangle', 170); tone(sfxBus, 196, t + .09, .16, .2, 'triangle', 130); },
  gulp(t) { tone(sfxBus, 180, t, .1, .34, 'sine', 420); tone(sfxBus, 420, t + .1, .13, .28, 'sine', 150); },
  burp(t) { for (let i = 0; i < 6; i++) tone(sfxBus, 260 + i * 95, t + i * .055, .16, .17, 'sine', 420 + i * 130); },
  hint(t) { box(sfxBus, 84, t, .18, .6); box(sfxBus, 88, t + .08, .16, .6); },
  tap(t) { tone(sfxBus, 520, t, .06, .2, 'sine', 380); noise(t, .04, .1, 1800); },
  layer(t) { [72, 76, 79, 84].forEach((m, i) => box(sfxBus, m, t + i * .07, .24, 1.2)); noise(t, .5, .13, 700, .5, 3200); },
  scare(t) { tone(sfxBus, 300, t, .2, .22, 'triangle', 620); tone(sfxBus, 620, t + .2, .22, .18, 'triangle', 440); },
  roll(t) { for (let i = 0; i < 5; i++) tone(sfxBus, 105 - i * 5, t + i * .13, .12, .2, 'sine', 70); },
  jump(t) { tone(sfxBus, 260, t, .3, .26, 'sine', 780); noise(t, .22, .08, 900, .7, 2600); },
  land(t) { tone(sfxBus, 130, t, .14, .32, 'sine', 60); noise(t, .1, .13, 420); },
  hurt(t) { tone(sfxBus, 420, t, .28, .24, 'triangle', 190); noise(t, .12, .2, 500); },
  gather(t) { for (let i = 0; i < 22; i++) box(sfxBus, [60, 64, 67, 71, 74, 76, 79][i % 7] + 12 * (i / 7 | 0), t + i * .085 * (1 - i * .012), .07 + i * .006, .9); noise(t, 2.1, .11, 300, .6, 5200); },
  bloom(t) { [60, 67, 72, 76, 79, 84, 88, 91].forEach((m, i) => box(sfxBus, m, t + i * .035, .3, 2.6)); noise(t, 1.3, .2, 5200, .4, 700); tone(sfxBus, 90, t, .5, .5, 'sine', 45); },
  clink(t) { [[2090, .2], [3140, .12], [4710, .07]].forEach(([f, v]) => tone(sfxBus, f, t, .5, v)); tone(sfxBus, 170, t, .1, .24, 'sine', 90); },
  step(t) { noise(t, .07, .07, 520, .8, 260); tone(sfxBus, 120, t, .05, .06, 'sine', 80); },
  gust(t) { noise(t, .75, .2, 420, .6, 2600); noise(t + .1, .5, .07, 3200, .5, 6000); [88, 84, 81].forEach((m, i) => box(sfxBus, m, t + .05 + i * .07, .07, .7)); },
  veil(t) { noise(t, 1.3, .12, 260, .5, 1500); [67, 71, 74, 79].forEach((m, i) => box(sfxBus, m, t + .12 + i * .09, .1, 1.2)); },
  petal(t) { [76, 79, 83, 86, 88, 91].forEach((m, i) => box(sfxBus, m, t + i * .11, .2, 1.8)); noise(t, 1.6, .09, 900, .5, 4200); },
  page(t) { noise(t, .22, .22, 1500, .6, 4200); noise(t + .1, .16, .12, 700, .7, 300); },
  munch(t, i) { [0, .11, .22].forEach((d, k) => { noise(t + d, .07, .26, 1500 - k * 260, 1.1, 700); tone(sfxBus, 210 - k * 18, t + d, .06, .2, 'sine', 120); }); box(sfxBus, TUNE[Math.min(i, 10)], t + .05, .24, 1); box(sfxBus, TUNE[Math.min(i, 10)] + 7, t + .16, .16, 1); },
  pin(t) { box(sfxBus, 79, t, .2, .5); },
  gift(t) { [79, 84, 88].forEach((m, i) => box(sfxBus, m, t + i * .06, .24, 1)); noise(t + .35, .4, .07, 1200, .6, 3800); },
  fanfare(t) { [[72, 0], [76, .14], [79, .28], [84, .46], [83, .74], [84, .92]].forEach(([m, d]) => { box(sfxBus, m, t + d, .26, 1.3); box(sfxBus, m - 12, t + d, .13, 1.1); }); },
};
export function sfx(name, i = 0) { if (ac && settings.sfx && ac.state === 'running') FX[name](ac.currentTime + .002, i); }

// 音樂盒：八小節循環。warm 由 0 到 1，顏色越回來，和聲越滿。
const CH = [[48, 55, 64, 67, 71], [45, 52, 60, 64, 67], [41, 48, 57, 60, 64], [43, 50, 59, 62, 67], [48, 55, 64, 67, 71], [40, 47, 55, 59, 64], [41, 48, 57, 60, 64], [43, 50, 55, 60, 62]];
const MEL = '4..5..7.|9..7..5.|4...2...|5..4..2.|4..5..7.|11..9..7.|9..7..4.|5.....2.'.split('|').map(b => b.match(/\d+|\./g));
const SC = [60, 62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81];
let next = 0, step = 0; export const mood = { warm: 0, on: false };
export function tick() {
  if (!ac || ac.state !== 'running' || !mood.on) return;
  if (next < ac.currentTime) next = ac.currentTime + .06;
  while (next < ac.currentTime + .22) {
    const bar = (step >> 3) % 8, k = step % 8, c = CH[bar], d = 60 / 88 / 2;
    if (settings.music) {
      const order = [0, 2, 3, 4, 1, 3, 4, 2][k];
      box(musicBus, c[order] + 12, next, .16 + (k === 0) * .08, 1.5);
      if (k === 0) { tone(musicBus, hz(c[0]), next, d * 8.4, .2 + mood.warm * .1, 'triangle'); if (mood.warm > .3) { tone(musicBus, hz(c[2]), next, d * 8, .07 * mood.warm, 'triangle'); tone(musicBus, hz(c[3]), next, d * 8, .06 * mood.warm, 'triangle'); } }
      const n = MEL[bar][k]; if (n !== '.' && (step >> 6) % 2 | mood.warm > .2) box(musicBus, SC[+n] + 12, next + (Math.random() * .012), .2, 1.8);
    }
    next += d * (k % 2 ? .94 : 1.06); step++;
  }
}
