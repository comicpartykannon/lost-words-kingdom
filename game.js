import { PLACES, CONFUSE, LEVELS } from './content.js?v=20261226';
import { createEngine, Y } from './engine.js?v=20261226';
import { createStage } from './stage.js?v=20261226';
import { createMap } from './map.js?v=20261226';
import { createBook } from './book.js?v=20261226';
import * as L from './lexicon.js?v=20261226';
import * as A from './audio.js?v=20261226';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

const { save, store, know, pic, order } = L;
const G = { phase: 'title', world: 'stage', paused: false, lock: true, mode: matchMedia('(hover:none) and (pointer:coarse)').matches ? 'touch' : 'keys', place: 'tea', plan: [], step: 0, hearts: 3, charge: 0, combo: 0, best: 0, hints: 0, eaten: 0, ink: 0, idle: 0, hint: 0, asked: false, bad: 0, helped: false, gifted: 0, dodged: 0, set: null, main: null, clock: 0, firstRewardAt: null, firstRescueAt: null };
let E, S, M, book, manual = false, last = 0, size = { w: 0, h: 0, p: true, z: 1 };
const lv = () => LEVELS[save.level], P = () => L.place(G.place), done = () => L.rescued(), need = () => G.set?.slots[G.set.i]?.ch, say = (w, slow) => (G.heard = w, G.says = (G.says || 0) + 1, A.say(G.place, L.clip(G.place, w + (slow ? '~' : '')) || L.clip(G.place, w)));
const nextPlace = () => order().find(id => !done().includes(id));

// ---------- 介面
const VIEWS = ['title', 'place', 'atlas', 'talk', 'tiers', 'play', 'rest', 'lost', 'won'];
function view(id) { for (const v of VIEWS) $('#' + v).hidden = v !== id; $('#panel').classList.toggle('away', !id); document.body.classList.toggle('open', !!id); document.body.dataset.v = id || ''; if (id) $('#panel').dataset.v = id; fit(); }
const line = t => { const s = typeof t === 'string' ? t : t[G.mode]; $('#line').innerHTML = /^<(i|span class="t")/.test(s) ? `<span>${s}</span>` : `<span><span class="c">${s}</span></span>`; G.said = t; };
const sprite = ch => { const i = ch.charCodeAt(0) - 65; return `background-position:${(i % 7) / 6 * 100}% ${(i / 7 | 0) / 3 * 100}%`; };
const again = (el, c) => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
let toastT = 0; const toast = (t, s = 4.5) => { const e = $('#toast'); e.classList.toggle('on', !!t); if (t) { e.innerHTML = t; toastT = s; } };

function drawSlots() { $('#slots').innerHTML = G.set.slots.map((s, i) => `<div class="slot" style="--i:${i}"><i style="${sprite(s.ch)}"></i><s></s></div>`).join(''); fitSlots(); paintSlots(); }
function paintSlots() {
  $$('#slots .slot').forEach((el, i) => { const s = G.set.slots[i]; if (!s) return; el.classList.toggle('lit', s.lit); el.classList.toggle('show', s.show && !s.lit); const now = !G.lock && i === G.set.i; el.classList.toggle('now', now); el.classList.toggle('ghost', now && !s.show && G.hint >= 3); });
  $('#slots').setAttribute('aria-label', G.set.slots.map(s => s.lit || s.show ? s.ch : '空格').join(' '));
}
function drawCookies() {
  const s = G.set, box = $('#cookies'), home = G.mode === 'touch' || size.p ? $('#mid') : $('#clue'); let list = [];   // 用鍵盤玩的時候，提示的餅乾也放在格子下面
  if (box.parentElement !== home) { home.append(box); box.dataset.key = ''; }
  if (s && !G.lock) {
    if (G.mode === 'touch' || size.p) list = s.kind === 'recall' && G.hint >= 2 ? pick(need()) : s.kind === 'fill' ? pick(need()) : s.tiles;
    else if (G.hint >= 2) list = s.kind === 'dodge' ? s.tiles : pick(need());
  }
  const key = list.join('') + s?.kind + G.step;
  if (G.lock && box.childElementCount) { box.style.visibility = G.mode === 'touch' || size.p ? 'visible' : 'hidden'; }
  else if (box.dataset.key !== key) { box.dataset.key = key; box.style.visibility = 'visible'; box.innerHTML = list.map((c, n) => `<button class="ck" data-l="${c}" aria-label="${c}" style="--n:${n}"><i style="${sprite(c)}"></i></button>`).join(''); fitCookies(); }
  $$('.ck').forEach(b => b.classList.toggle('glow', !G.lock && G.hint >= 3 && b.dataset.l === need()));
}
// ---------- 線索：圖、聲音、中文都貼在格子正下方，眼睛不用上下跑。先聽，中文最後才出來
const EAR = '<svg viewBox="0 0 24 24"><path d="M3 9.500v5h3.500l5 4v-13l-5 4z"/><path d="M15 9a4.200 4.200 0 0 1 0 6M17.600 6.400a8 8 0 0 1 0 11.200" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>';
function clue() {
  const s = G.set, dodge = s.kind === 'dodge', art = dodge || s.hero && save.tier > 1 ? '' : pic(s.step); s.told = dodge;
  $('#ear').innerHTML = (art && `<span>${art}</span>`) + EAR; $('#clue').className = (s.hero ? 'who' : '') + (dodge ? ' told' : ''); $('#tag').textContent = dodge ? s.zh : s.hero ? save.tier === 1 ? '牠的名字' : '牠忘記的字' : '聽聽看';
}
function tell() { const s = G.set; if (!s || s.told) return; s.told = true; $('#tag').textContent = s.zh; $('#clue').classList.add('told'); again($('#tag'), 'pop'); }
function peek(s) {                                    // 要補字、要自己拼之前先看一眼，接著風把字母吹走。已經很熟的字和挑戰節奏不給看
  if (!['fill', 'recall'].includes(s.kind) || save.level === 'brave' || know(s.word).m >= 3) return; const open = $$('#slots .slot').filter((_, i) => !s.slots[i].show); open.forEach(e => e.classList.add('peek')); s.peek = open; G.idle = -1.6;
  S.after(1.6, () => blow(s));
}
function blow(s) { if (!s?.peek) return; const o = s.peek; s.peek = null; if (G.set !== s) return; A.sfx('gust'); o.forEach(e => { e.classList.remove('peek'); e.classList.add('blow'); }); S.after(.8, () => o.forEach(e => e.classList.remove('blow'))); }
const picks = new Map();
function pick(ch) {                                   // 三選一：正確答案加兩個長得像或聽起來像的字母
  const k = G.set.i; if (!picks.has(k)) picks.set(k, shuffle([ch, ...CONFUSE[ch].slice(0, 2)])); return picks.get(k);
}
const FLOWER = '<path d="M12 1.500c3.200 0 4.400 3 3.400 5.700 2.700-1 5.700.2 5.700 3.400s-3 4.400-5.700 3.400c1 2.700-.2 5.700-3.400 5.700s-4.400-3-3.400-5.700c-2.700 1-5.700-.2-5.700-3.400s3-4.400 5.700-3.400c-1-2.700.2-5.700 3.400-5.700z" transform="translate(0 1.400)"/>';
function hud(fresh) {
  const heart = '<svg viewBox="0 0 26 24"><path d="M13 22C4 15 2 11 2 7.6 2 4.300 4.500 2 7.500 2c2.300 0 4.300 1.300 5.500 3.500C14.200 3.300 16.200 2 18.500 2c3 0 5.500 2.300 5.500 5.600C24 11 22 15 13 22z"/></svg>';
  $('#hearts').innerHTML = lv().damage ? [0, 1, 2].map(i => i < G.hearts ? heart : heart.replace('<svg', '<svg class="off"')).join('') : '';
  $('#pips').innerHTML = G.plan.map((s, i) => `<i class="${s.hero ? '' : 'w'} ${i < G.done ? 'on' : ''}"></i>`).join(''); $$('#ink i').forEach((e, i) => e.classList.toggle('on', i < G.ink));
  $('#pill').innerHTML = `<em>${L.tier().name}</em>` + order().map(id => `<svg viewBox="0 0 24 24" class="${done().includes(id) ? 'on' : ''} ${id === fresh ? 'new' : ''}">${FLOWER}</svg>`).join(''); $('#pill').setAttribute('aria-label', `${L.tier().name}：找回 ${done().length} 處，共 ${order().length} 處`);
}
function combo() { const e = $('#combo'); e.textContent = G.combo + ' 連擊'; e.classList.toggle('on', G.combo >= 3); if (G.combo >= 3) again(e, 'bump'); }

// ---------- 版面
function fit() {
  const w = innerWidth, h = innerHeight, p = h > w * .92; size = { w, h, p }; document.body.classList.toggle('p', p); document.body.classList.toggle('l', !p); document.body.classList.toggle('map', G.world === 'map');
  const panel = $('#panel'), z = Math.min(1.5, Math.max(1, p ? Math.min(w / 390, h / 844) : h / 760)), ph = p ? Math.min(620, Math.max(292, h * .41)) : 0; size.z = z; document.body.style.setProperty('--z', z); panel.style.height = p ? ph / z + 'px' : ''; const notch = parseFloat(getComputedStyle($('#hud')).top) - 12 || 0, sh = p ? h - ph + 30 : h;
  size.top = sh; if (S) { const k = w + 'x' + h; if (fit.k !== k) { fit.k = k; E.size(w, h); S.layout(w, h, p, sh, p ? (h < 700 ? 186 : 214) * z + notch : (h < 480 ? 74 : 104) * z); M?.layout(w, h, p, ph); M?.settle(); } book?.fit(); }
  const lg = p ? Math.min(64 * z, w * .148, sh * .12) : Math.min(120, h * .125); $('#logo').style.cssText = `--l:${lg}px;top:${p ? notch + sh * .07 : h * (h < 480 ? .03 : .07)}px`;
  $('#word').style.top = p ? `calc(${66 * z}px + var(--st))` : Math.max(10, h * .055) + 'px'; fitSlots(); fitCookies();
}
function fitSlots() { const n = G.set?.slots.length || 6; $('#word').style.setProperty('--s', (size.p ? Math.min(62 * size.z, (size.w - 58) / n / 1.08) : Math.min(130, size.h * .145, (size.w - 440) / n / 1.08)) + 'px'); }
function fitCookies() {
  const box = $('#cookies'), n = box.childElementCount; if (!n) return; if (box.parentElement.id === 'clue') { box.style.cssText += `;--k:${n > 5 ? 46 : 56}px;--g:6px;grid-template-columns:repeat(${n},auto)`; return; } const p = size.p, rows = p && n > 4 ? 2 : 1, cols = Math.ceil(n / rows), g = p ? 10 : 8;
  const room = p ? parseFloat($('#panel').style.height) - 20 - 16 - 50 - 64 - 26 : size.h < 480 ? 54 : 78; const k = Math.min(p ? 108 : 78, (size.w / size.z - (p ? 48 : 330) - g * (cols - 1)) / cols, room / rows - (rows > 1 ? g / 2 : 0));
  box.style.cssText += `;--k:${Math.max(44, k)}px;--g:${g}px;grid-template-columns:repeat(${cols},auto)`;
}

// ---------- 大地圖
function pins() {
  $('#pins').innerHTML = order().map(id => `<div class="pin" data-id="${id}"><button><span class="bite"></span><b>${PLACES[id].name}</b></button></div>`).join(''); paintPins();
}
function paintPins() {
  const n = L.due().length, b = $('#owed'); b.textContent = n > 99 ? '99' : n; b.hidden = !n; $('#momobtn').setAttribute('aria-label', n ? `和墨墨說話，有 ${n} 個字該複習了` : '和墨墨說話'); G.owed = n;
  const next = nextPlace(); $$('.pin').forEach(e => { const id = e.dataset.id, on = done().includes(id) && G.fresh !== id; e.className = 'pin ' + (on ? 'done' : 'todo') + (id === next && G.fresh === undefined ? ' next' : ''); e.querySelector('.bite').innerHTML = on ? `<i style="${sprite(L.place(id).hero.word[0])}"></i>` : '?'; e.querySelector('button').setAttribute('aria-label', `${PLACES[id].name}，${on ? '已找回' + L.place(id).hero.zh : '還蓋著霧'}`); });
}
function movePins() {
  const v = M.view, next = nextPlace(); { const [x, y] = M.momoTop(), on = G.owed > 0 && v.mode === 'follow' && G.phase === 'map' && !M.walking() && !G.paused; $('#ping').classList.toggle('on', on); $('#ping').style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  $$('.pin').forEach(e => {
    const id = e.dataset.id, [px, py] = PLACES[id].map.pin; let [x, y] = M.toScreen(px, Y(py)); const z = size.z, off = x < 30 || x > size.w - 30 || y < 12; let edge = false; if (!off) y = Math.max(y, 94 * z);
    if (id === next && v.mode === 'follow' && G.phase === 'map') { const X = Math.min(size.w - 58 * z, Math.max(58 * z, x)), Yy = Math.min(size.h - 70, Math.max(150 * z, y)); edge = Math.abs(X - x) + Math.abs(Yy - y) > 24; x = X; y = Yy; }
    e.classList.toggle('edge', edge); e.classList.toggle('pick', v.mode === 'card' && v.target === id && G.phase === 'map'); e.style.visibility = off && !edge ? 'hidden' : 'visible'; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  });
}
function openMap(id, fresh) {                         // 霧湧上來，換到大地圖
  G.phase = 'moving'; G.lock = true; G.fresh = fresh; $('#word').classList.add('off-stage'); $('#hud').classList.add('off-stage'); $('#logo').classList.add('off'); view(null); A.sfx('veil'); A.mood.on = false;
  E.veil.go(async () => {
    await M.setMap(save.tier, L.tier()); E.veil.tint(...L.tier().veil); pins();
    G.world = 'map'; G.set = null; S.dim(0); M.dim(0); fit(); M.setProgress(done().filter(r => r !== fresh)); M.standAt(id); M.view.mode = fresh ? 'card' : 'follow'; M.view.target = fresh || null; M.settle(); hud(); paintPins(); A.mood.warm = .3 + done().length * .14; A.mood.on = true;
  }, () => {
    if (!fresh) { G.phase = 'map'; $('#hud').classList.remove('off-stage'); if (G.hello) { toast(G.hello, 5); G.hello = null; } else if (!done().length && !L.met().length) toast(size.p ? '點一個地方，走過去看看。<br>滑動可以看四周。' : '點一個地方，走過去看看。', 7); return; }
    G.phase = 'reveal'; $('#hud').classList.remove('off-stage'); A.sfx('petal'); M.reveal(fresh, () => {
      G.fresh = undefined; paintPins(); hud(fresh); A.sfx('pin'); A.mood.warm = .3 + done().length * .14; toast(P().story, 4);
      if (done().length === order().length && !save.finale[save.tier]) {
        const up = save.tier < 3 && save.open <= save.tier; save.finale[save.tier] = true; save.open = Math.max(save.open, Math.min(3, save.tier + 1)); store();
        M.after(1.6, () => { M.finale(); A.sfx('fanfare'); toast(L.tier().end, 6); }); M.after(7.6, () => { G.phase = 'map'; M.view.mode = 'follow'; if (up) talk('up'); });
      }
      else M.after(1.4, () => { G.phase = 'map'; M.view.mode = 'follow'; });
    });
  });
}
function visit(id) {                                  // 走到地點，打開卡片
  if (G.phase !== 'map' || G.paused) return; if (M.walking() && G.going === id) { M.dash(); return; } closeCard(); G.going = id; toast(''); A.sfx('pin'); L.voice(id); S.loadPlace(id);
  M.goPlace(id, () => { G.going = null; G.place = id; save.at = id; store(); card(id); });
}
function card(id) {
  const p = L.place(id), n = p.bank.filter(e => L.level(e.w)).length, on = done().includes(id); $('#place h2').textContent = p.name;
  $('#about').innerHTML = on ? `「${p.hero.zh}」已經回來了。<br>${p.theme}：遇過 ${n} / ${p.bank.length} 個字` : n ? `${p.theme}：遇過 ${n} / ${p.bank.length} 個字` : `這裡的霧好濃……好像有誰在裡面。<br>主題：${p.theme}，${p.bank.length} 個單字`;
  $('#bank').innerHTML = p.bank.map(e => { const m = L.level(e.w); return `<button class="w-card ${m ? 'on' : ''}" data-w="${e.w}" aria-label="${m ? e.w + ' ' + e.zh : '還沒遇到的單字'}">${pic(e)}${L.dots(m)}</button>`; }).join('');
  $('#fight').textContent = on ? '再練一場' : '走進霧裡'; M.view.mode = 'card'; M.view.target = id; view('place');
}
function closeCard() { if (['place', 'atlas', 'talk', 'tiers'].some(v => !$('#' + v).hidden)) view(null); if (M.view.mode !== 'follow') { M.view.mode = 'follow'; M.view.target = null; } }
function atlas() {                                    // 電腦：鏡頭拉遠看全景；手機：攤開小地圖
  if (G.phase !== 'map') return; A.sfx('tap'); if (!size.p) { const o = M.view.mode === 'over'; closeCard(); M.view.mode = o ? 'follow' : 'over'; return; } if (!$('#atlas').hidden) return closeCard(); closeCard();
  const [hx, hy] = M.at(); $('#atlasmap').style.backgroundImage = `url(art/map/world${save.tier}.webp)`; $('#atlasmap').innerHTML = order().map(id => { const [x, y] = PLACES[id].map.zone, on = done().includes(id); return `<button class="${on ? '' : 'todo'}" data-id="${id}" aria-label="${PLACES[id].name}" style="left:${x / 16.72}%;top:${y / 9.41}%">${on ? L.place(id).hero.word[0] : '?'}</button>`; }).join('') + `<em style="left:${hx / 16.72}%;top:${hy / 9.41}%"></em>`; view('atlas');
}

// ---------- 墨墨：點牠會說話，單字本、複習和字級都從這裡進去
let chatN = 0;
function talk(kind) {
  if (G.phase !== 'map' || G.paused) return; if (M.walking()) M.stop(); G.going = null; toast(''); const n = L.due().length, met = L.met(), t = save.tier, all = done().length === order().length, pickOne = a => a[chatN++ % a.length], e = met.length ? met[Math.random() * met.length | 0] : null;
  const O = { book: ['單字本', () => book.open()], feed: [n ? `餵我吃字<s>${n}</s>` : '練習幾個字', () => book.review()], tier: ['換字級', tiers], how: ['要怎麼玩？', () => talk('how')], bye: ['沒事', closeCard], up: [`去${L.TIERS[Math.min(3, t + 1)].name}`, () => switchTier(t + 1)], stay: ['先留在這裡', closeCard], ok: ['知道了', closeCard] };
  let line, opts = met.length ? ['feed', 'book', 'tier', 'bye'] : ['how', 'book', 'tier', 'bye'];
  if (kind === 'up') { line = t === 1 ? '風把大家<b>會做的事</b>吹到楓紅山谷了。<br>朋友們都追過去了，我們也走吧！' : '風把大家的<b>心意</b>吹到星星旁邊了。<br>去星夜高原找找看吧！'; opts = ['up', 'stay']; }
  else if (kind === 'how') { line = '走進有霧的地方，把字母還給牠們。<br>打錯了會被我吃掉，別擔心。'; opts = ['ok']; }
  else if (kind === 'fed') { line = '吃得好飽！<br>這些字你記得更牢了。'; opts = ['book', 'bye']; }
  else if (!met.length) line = '我肚子好空……<br>去霧裡找幾個字回來，好不好？';
  else if (n && chatN % 3 !== 2) { chatN++; line = n > 3 ? `有 <b>${n} 個字</b>快要忘記了。<br>趁還記得，餵我吃掉吧！` : `<b>${n} 個字</b>快要忘記了，陪我複習一下？`; }
  else if (all && t < 3 && chatN % 2) { chatN++; line = `這裡的霧都散了。<br>要不要去<b>${L.TIERS[t + 1].land}</b>看看？`; }
  else line = pickOne([`<span lang="en">${e.ex}</span><br>嘿嘿，我也會說！`, `我最喜歡吃 <b lang="en">${e.w.toLowerCase()}</b> 了，<br>就是「${e.zh}」！`, `你已經找到 <b>${met.length} 個字</b>了，<br>單字本越來越厚了呢。`, ...(L.recall().n >= 5 ? [`隔天再問，你還記得<br><b>${L.recall().ok} / ${L.recall().n}</b> 個字呢。`] : [])]);
  $('#say p').innerHTML = line; $('#opts').innerHTML = opts.map((k, i) => `<button class="${i ? 'alt' : 'alt main'}" data-o="${k}">${O[k][0]}</button>`).join(''); $('#opts').dataset.n = opts.length; talk.O = O;
  const m = $('#bust .momo'); m.dataset.f = kind === 'fed' ? 'eat' : 'wow'; clearTimeout(talk.t); talk.t = setTimeout(() => m.dataset.f = '', 1100); again(m, 'chomp'); A.sfx('hint'); M.greet(); M.view.mode = 'talk'; view('talk');
}
function tiers() {                                    // 三個字級；還沒開的可以走完前一級，或找墨墨跳級考
  $('#tlist').innerHTML = [1, 2, 3].map(t => { const T = L.TIERS[t], ok = t <= save.open, n = L.rescued(t).length; return `<button data-t="${t}" class="t${t} ${ok ? '' : 'shut'}" aria-pressed="${t === save.tier}"><i style="background-image:url(art/map/land${t}.webp)"></i><strong>${T.name}</strong><small>${T.land}</small><span>${ok ? `${n} / ${order().length}` : LOCK}</span></button>`; }).join(''); const up = save.open + 1;
  $('#exam').hidden = up > 3; if (up <= 3) { $('#exam').textContent = `跳級考：直接去${L.TIERS[up].name}`; $('#exam').dataset.t = up; } $('#thint').textContent = up > 3 ? '三個字級都打開了，隨時可以換。' : `${L.TIERS[save.open].name}五個地方都找回來，${L.TIERS[up].name}就會打開。也可以考 10 題，答對 8 題直接過去。`; M.view.mode = 'talk'; view('tiers');
}
const LOCK = '<svg viewBox="0 0 24 24" aria-label="還沒打開"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="2.600"/><rect x="4.500" y="10.500" width="15" height="10.500" rx="3"/></svg>';
function switchTier(t) { if (t > save.open) return; save.tier = t; save.at = null; store(); note(); G.hello = `${L.TIERS[t].land}<br>${L.TIERS[t].name}，${L.TIERS[t].exam}程度的字`; closeCard(); openMap(null); }

// ---------- 排出一場戰鬥：三個主題單字，中間穿插三次喚名
function makePlan(id, keep) {
  const p = L.place(id), top = save.level === 'easy' ? 2 : 3, all = p.bank.map(e => ({ ...e, m: L.level(e.w) })), fresh = all.filter(w => !w.m), grow = shuffle(all.filter(w => w.m && w.m < 3)), old = shuffle(all.filter(w => w.m >= 3));
  let three = keep ? keep.map(w => all.find(a => a.word === w)).filter(Boolean) : grow.length || old.length ? [...grow.slice(0, fresh.length ? 2 : 3), ...fresh, ...grow.slice(fresh.length ? 2 : 3), ...old].slice(0, 3) : fresh.slice(0, 3);
  three = [...three].sort((a, b) => a.word.length - b.word.length); const hm = know(p.hero.word).m, hero = hm >= 3 ? ['fill', 'recall', 'recall'] : hm ? ['fill', 'fill', 'recall'] : ['learn', 'fill', 'recall'];
  return three.flatMap((w, i) => [{ ...w, kind: ['learn', 'fill', 'recall', 'recall'][Math.min(w.m, top - 1)] }, { ...p.hero, hero: true, kind: hero[i], third: i + 1 }]);
}
function makeSet(step) {                              // 先缺最容易拼錯的母音；字越長缺越多
  const { word, zh, kind, hero } = step, ch = [...word], n = ch.length, mid = (n - 1) / 2, order = step.blanks || [...ch.keys()].sort((a, b) => (a === 0) - (b === 0) || !'AEIOU'.includes(ch[a]) - !'AEIOU'.includes(ch[b]) || Math.abs(a - mid) - Math.abs(b - mid)), more = Math.max(0, Math.floor((n - 5) / 2)); let blank = ch.map(() => true); const full = kind === 'learn' || kind === 'dodge', hard = G.helped || G.bad >= 3;
  if (kind === 'fill') { const k = save.level === 'auto' ? (hard ? 1 : hero && n > 4 ? 3 : n > 4 ? 2 : 1) + more : Math.min(lv().blanks + (save.level === 'brave' ? more : more >> 1), n - 1); blank = ch.map((_, i) => order.indexOf(i) < k); }
  if (kind === 'recall') { if (save.level === 'easy') blank[0] = blank[n - 1] = false; else if (save.level === 'auto' && (G.helped || G.bad >= 2)) blank[0] = false; }
  const slots = ch.map((c, i) => ({ ch: c, given: !blank[i], show: full || !blank[i], lit: false })), uniq = [...new Set(ch)], tiles = shuffle(kind === 'recall' ? [...uniq, ...shuffle([...'RLSOBNMDTA'].filter(c => !uniq.includes(c))).slice(0, uniq.length > 8 ? 0 : uniq.length > 7 ? Math.min(1, lv().extra) : lv().extra)] : uniq);
  return { kind, word, zh, hero, slots, tiles, i: -1, step };
}
const TEXT = {
  learn: { touch: '聽聽看，再<b>照著上面點餅乾</b>。', keys: '聽聽看，再<b>照著上面打鍵盤</b>。' }, fill: { touch: '風吹走了字母，<b>把缺的補回去</b>。', keys: '風吹走了字母，<b>把缺的打回去</b>。' }, peek: '記得剛剛的樣子嗎？<br><b>把它拼回來</b>。', recall: '這次<b>你來想</b>。<br>忘記了就點我。',
};
const words = s => TEXT[s.kind === 'recall' && s.peek ? 'peek' : s.kind];
function begin(step) {                                // 換上新的一題
  G.set = makeSet(step); if (step.kind !== 'dodge') { G.main = G.set; G.bad = 0; G.helped = false; G.gifted = 0; } picks.clear(); G.hint = 0; G.asked = false; G.idle = 0; G.miss = 0; G.lock = false; drawSlots(); clue(); $('#word').classList.remove('off-stage'); advance(true); if (step.kind !== 'dodge') peek(G.set);
}
function advance(first) {                             // 移到下一個空格；已給的字母自動連發
  const s = G.set; let n = 0; s.i++;
  while (s.slots[s.i]?.given) { const i = s.i++; n++; S.after(.09 * n, () => { if (G.set !== s) return; s.slots[i].lit = true; paintSlots(); spark(i); A.sfx('cast', i); S.cast(s.slots[i].ch, 2, () => A.sfx('hit', i)); }); }
  G.idle = 0; G.miss = 0; G.asked = false; G.hint = first ? 0 : Math.min(G.hint, 1);
  if (s.i >= s.slots.length) { G.lock = true; S.after(.42 + .09 * n, () => G.set === s && finish()); }
  paintSlots(); drawCookies();
}

// ---------- 輸入：鍵盤與餅乾走同一條路
function press(ch, el) {
  if (G.phase !== 'play' || G.paused || G.lock) return; const s = G.set, want = need(); G.idle = 0; blow(s);
  if (ch === want) return good(el);
  if (!el && s.slots.some(x => x.given && x.ch === ch)) { s.slots.forEach((x, i) => x.given && x.ch === ch && again($$('.slot')[i], 'nudge')); return; } // 打字的人習慣從頭打整個字，已給的字母不算錯
  G.bad++; G.combo = 0; combo(); again($$('.slot')[s.i], 'nudge'); A.sfx('wrong');
  let at; if (el) { const r = el.getBoundingClientRect(); at = [r.left + r.width / 2, Math.min(r.top, size.top)]; el.classList.add('gone'); setTimeout(() => el.classList.remove('gone'), 520); }
  if (s.kind !== 'dodge') { const i = s.i, m = ++G.miss; S.after(.55, () => { if (G.set !== s || s.i !== i || G.lock || G.phase !== 'play') return; if (m === 1) say(s.word, true); else if (G.hint < 3) { G.hint = 2; hint(true); } }); }   // 錯一次再唸一遍，同一格錯兩次就讓字母浮出來
  S.bounce(ch, ...(at || [])); S.after(.4, () => { A.sfx('gulp'); G.eaten++; if (G.ink < 4) G.ink++; hud(); if (G.ink >= 4 && G.set?.kind !== 'dodge' && G.phase === 'play') S.after(.5, burp); });
}
function good(el, gift) {
  const s = G.set, i = s.i, x = s.slots[i]; x.lit = x.show = true; if (!gift) { G.combo++; G.best = Math.max(G.best, G.combo); } combo(); spark(i); if (el) again(el, 'down'), setTimeout(() => el.classList.remove('down'), 110);
  A.sfx('cast', i); G.charge = Math.max(0, G.charge - .035);
  if (s.kind === 'dodge') S.witch.kick(-2.4); else S.cast(x.ch, G.combo, () => A.sfx('hit', i));
  if (G.said !== s.text && s.text && s.kind !== 'dodge') line(s.text); advance();
}
function spark(i) { const e = $$('#slots .slot'); again(e[i], 'pop'); for (const k of [i - 1, i - 2]) if (e[k]?.classList.contains('lit')) again(e[k], k === i - 1 ? 'tick' : 'tock'); $('#slots').classList.toggle('hot', G.combo >= 5); }
function burp() { if (G.ink < 4 || G.phase !== 'play') return; G.ink = 0; G.charge = 0; hud(); A.sfx('burp'); S.burp(); line('嗝！<br>墨水泡泡幫你擋一下。'); }

// ---------- 四層提示：發音與中文 → 三選一 → 字母浮出來 → 直接補上。前三層放著不動也會自己來。開著提示時蓄力暫停
function hint(auto) {
  if (G.phase !== 'play' || G.paused || G.lock) return; const s = G.set, easy = s.kind === 'learn' || s.kind === 'dodge'; let to = G.hint + 1;
  if (easy) to = G.hint < 3 ? 3 : 4; else if (to === 2 && (G.mode === 'touch' || size.p) && s.kind === 'fill') to = 3;
  if (auto && to > 3) return; G.hint = to; G.asked = true; G.idle = 0; if (!auto) { G.hints++; G.combo = to === 4 ? 0 : G.combo; combo(); } if (!easy && to > 1) G.helped = true;
  S.momo.show(S.OF.wow, .5); S.momo.kick(5); A.sfx('hint');
  const k = need(); blow(s); if (to === 1) { S.after(.2, () => say(s.word, true)); tell(); line(s.text = s.ex = `<span class="t">這樣用：<br><q lang="en">${L.gap(s.step)}</q></span>`); }
  else if (to === 2) line(G.mode === 'touch' || size.p ? '是這三塊其中一塊。' : '是上面這三塊其中一塊。'); else if (to === 3) { if (!auto || s.kind !== 'learn') say(s.word); line(G.mode === 'touch' ? '發光的那一塊！' : `下一個按 <b lang="en">${k}</b>。`); }
  else { G.gifted++; line('交給我，啵！'); S.momo.show(S.OF.eat, .6); drawCookies(); return good(null, true); }
  paintSlots(); drawCookies();
}

// ---------- 戰鬥流程
function battle(id, keep) {
  A.unlock(); G.phase = 'moving'; G.lock = true; G.place = id; A.sfx('veil'); $('#hud').classList.add('off-stage'); view(null); toast(''); L.voice(id);
  E.veil.go(async () => { await S.setPlace(id, L.tier()); G.world = 'stage'; fit(); intro(keep); }, () => {});
}
function intro(keep) {
  A.mood.on = true; A.mood.warm = 0; const plan = makePlan(G.place, keep); Object.assign(G, { phase: 'intro', paused: false, lock: true, plan, step: -1, hearts: 3, charge: 0, combo: 0, best: 0, hints: 0, eaten: 0, ink: 0, bad: 0, helped: false, gifted: 0, dodged: 0, done: 0, set: null, main: null });
  { const [u0, v0, u1, v1] = P().art.face, [w, h] = P().art.size, k = 44 / (u1 - u0), e = $('#mug').style; e.backgroundImage = `url(art/${P().cast}/monster${P().tier > 1 ? P().tier : ''}.webp)`; e.backgroundSize = k + 'px auto'; e.backgroundPosition = `${24 - (u0 + u1) / 2 * k}px ${25 - (1 - (v0 + v1) / 2) * k * h / w}px`; }
  S.dim(0); S.reset(0, .72); S.settle(); S.monster.visible = false; $('#logo').classList.add('off'); $('#hud').classList.remove('off-stage'); $('#hud').style.opacity = ''; $('#word').classList.add('off-stage'); $('#cookies').innerHTML = ''; $('#cookies').dataset.key = ''; combo(); hud(); view('play'); line(P().meet);
  S.after(.6, () => { S.enter(); }); S.after(1.02, () => A.sfx('land')); S.after(3.1, next);
}
function next() {                                     // 下一題
  G.step++; const st = G.plan[G.step]; G.phase = 'play'; begin(st); G.set.text = words(G.set); line(G.set.text); S.after(.35, () => say(st.word));
}
function finish() {
  const s = G.set; if (s.kind === 'dodge') return dodged(); G.done = G.step + 1; hud(); G.charge = 0; say(s.word); tell(); $$('#slots .slot').forEach(e => again(e, 'wave')); L.learned(s.word, G.gifted ? 1 : { learn: 1, fill: 2, recall: 3 }[s.kind], !G.helped && G.bad < 2);
  const last = G.step === G.plan.length - 1, forced = G.step === G.plan.length - 2 && !G.dodged; G.phase = 'turn';
  if (last) return S.after(1, transform);
  if (s.hero) { A.sfx('layer'); S.layer(s.step.third / 3); A.mood.warm = s.step.third * .3; line(s.step.third === 1 ? '牠好像想起一點了！' : '再一次，牠就能想起來了。'); }
  else { G.firstRewardAt ??= G.clock; A.sfx('gift'); S.giveWord(s.step.icon); line('送給你！'); }
  if (s.ex) { line(s.ex); $('#line .gap')?.classList.add('on'); }   // 看過例句的話，把拼好的字放回句子裡
  S.after(1.55, () => $('#word').classList.add('off-stage')); S.after(2.2, () => forced ? attack(next) : next());
}
let resumeTo = null; const pace = w => 1 + (w.length - 3) * .18;
function attack(then) {                               // 蓄力完成：球過來了
  const p = P(), d = p.dodge; G.phase = 'turn'; G.lock = true; G.charge = 1; paintSlots(); drawCookies(); resumeTo = then; line(d.way === 'under' ? `牠嚇到了，${p.art.ballName}飛過來！` : `牠嚇到了，${p.art.ballName}滾過來！`); A.sfx('scare'); S.throwYarn(d.way); $('#word').classList.add('off-stage');
  S.after(1.0, () => { G.phase = 'play'; begin({ word: d.word, zh: d.zh, kind: 'dodge' }); const s = G.set; s.t = 0; s.total = lv().dodge[G.mode] * pace(d.word); s.teach = !know(d.word).m; line({ touch: `點 <b lang="en">${d.word}</b>，${d.zh}！`, keys: `打 <b lang="en">${d.word}</b>，${d.zh}！` }); say(d.word); A.sfx('roll'); });
}
function dodged() { const d = P().dodge; Object.assign(know(d.word), { m: 3 }); store(); G.phase = 'turn'; G.dodged++; G.charge = 0; line(d.way === 'under' ? '躲得好！' : '跳得好！'); A.sfx(d.way === 'under' ? 'gulp' : 'jump'); S.hop(() => A.sfx('land')); after(d.way === 'under' ? 1.75 : 1.35); }
function caught() {
  G.phase = 'turn'; G.lock = true; G.dodged++; G.charge = 0; G.combo = 0; combo(); A.sfx('hurt'); S.bonk(lv().damage); if (lv().damage) G.hearts--; hud(); paintSlots(); drawCookies();
  if (G.hearts <= 0) { S.after(1.2, () => { G.phase = 'lost'; A.mood.on = false; S.dim(.45); $('#word').classList.add('off-stage'); $('#soften').hidden = save.level === 'easy'; view('lost'); }); return; }
  line(lv().damage ? '好痛！不過沒關係。' : `只是${P().art.ballName}，不痛。`); after(1.3);
}
function after(t) {
  S.after(t - .35, () => $('#word').classList.add('off-stage'));
  S.after(t, () => { const go = resumeTo; resumeTo = null; if (go) return go(); G.phase = 'play'; G.set = G.main; G.hint = 0; G.asked = false; G.idle = 0; G.miss = 0; G.lock = false; drawSlots(); clue(); $('#word').classList.remove('off-stage'); line(G.set.text); drawCookies(); say(G.set.word); });
}
function transform() {
  G.phase = 'transform'; const w = P().hero.word, at = $$('.slot').map(e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); $('#word').classList.add('off-stage'); $('#hud').classList.add('off-stage'); $('#cookies').innerHTML = ''; $('#cookies').dataset.key = ''; line('牠想起來了！'); $('#panel').classList.add('away'); A.mood.on = false;
  S.transform(w, { gather: () => A.sfx('gather'), bloom: () => A.sfx('bloom'), land: () => A.sfx('clink'), done: () => { A.sfx('fanfare'); S.after(.5, () => say(w)); S.after(1.1, won); } }, at);
}
function won() {
  const p = P(), id = G.place; $('#name strong').style.setProperty('--n', p.hero.word.length); G.phase = 'won'; G.firstRescueAt ??= G.clock; G.gain = !done().includes(id); if (G.gain) done().push(id); store(); A.mood.on = true; A.mood.warm = 1; S.showcase();
  $('#name').classList.toggle('long', p.hero.word.length > 6); $('#name strong').textContent = p.hero.word; $('#name em').textContent = p.hero.zh; $('#story').textContent = `最高 ${G.best} 連擊，請墨墨幫忙 ${G.hints} 次`;
  $('#got').innerHTML = G.plan.filter(s => !s.hero).map(s => `<button class="w-card on" data-w="${s.word}" aria-label="${s.word} ${s.zh}">${pic(s)}<strong lang="en">${s.word}</strong>${L.dots(L.level(s.word))}</button>`).join(''); view('won');
}
function home() { G.phase = 'title'; G.world = 'stage'; G.lock = true; G.paused = false; G.place = L.tier().title; A.mood.on = true; A.mood.warm = 0; S.dim(0); S.reset(done().length / order().length * .8, done().length ? .2 : .72); $('#logo').classList.remove('off'); $('#hud').classList.add('off-stage'); $('#word').classList.add('off-stage'); note(); view('title'); }
const inBattle = () => ['play', 'intro', 'turn'].includes(G.phase);
function pause(on) {
  if (on && !inBattle() && G.phase !== 'map' || on === G.paused) return; const map = G.world === 'map'; if (on && map) closeCard(); G.paused = on; (map ? M : S).dim(on ? .4 : 0); A.hush(on); $('#again').hidden = map; $('#exit').textContent = map ? '回標題' : '回地圖'; view(on ? 'rest' : map ? null : 'play'); $('#hud').style.opacity = on ? 0 : ''; $('#pins').style.opacity = on ? 0 : ''; toast(''); if (!on) { hud(); drawCookies(); }
}

// ---------- 每一幀
function update(dt) {
  if (book.on) return; G.clock += dt;
  E.veil.update(dt); if (toastT > 0 && (toastT -= dt) <= 0) toast('');
  if (G.world === 'map') { M.update(dt); return; }
  S.mode.charge = G.charge; S.update(dt); if (G.phase !== 'play' || G.lock) return; const s = G.set; G.idle += dt;
  if (s.kind === 'dodge') {
    const stop = G.hint >= 3 || s.teach && s.t / s.total > .55; if (stop && s.teach && G.hint < 3 && G.idle > 1.2) { G.hint = 3; drawCookies(); line(G.mode === 'touch' ? '別急，球會等你。<br>點 <b>發光的那一塊</b>。' : `別急，球會等你。<br>下一個按 <b lang="en">${need()}</b>。`); }
    if (!stop) s.t += dt; S.rollYarn(Math.min(1, s.t / s.total)); if (s.t >= s.total) caught(); return;
  }
  const wait = save.level === 'brave' ? 2 : 1;          // 小朋友不會去按提示，所以放著不動就自己給
  if (s.kind === 'learn') { if (G.idle > 3.2 && !s.told) { tell(); say(s.word, true); } if (G.idle > 6 && G.hint < 3) hint(true); }
  else {
    if (G.idle > (G.hint ? 5 : 3.2) * wait && G.hint < 3) hint(true);
    if (G.step > 0 && !G.asked && S.mode.bubble <= 0) G.charge += dt / (lv().charge[G.mode] * Math.max(1, s.word.length / 6)) * (G.idle > 4 ? .3 : 1); if (G.charge >= 1) attack(null);
  }
  $('#hint').classList.toggle('call', G.idle > 4 && G.hint < 3);
}
function paint() {
  if (G.world === 'map') { movePins(); return; } const c = $('#charge'); c.classList.toggle('hot', G.charge > .75 && G.phase === 'play' && !G.paused); c.classList.toggle('calm', G.asked || S.mode.bubble > 0); $$('#charge i').forEach((e, i) => e.style.setProperty('--f', Math.min(1, Math.max(0, G.charge * 5 - i)).toFixed(2)));
}
function render() { (G.world === 'map' ? M : S).render(); E.veil.draw(size.w, size.h); paint(); }
function frame(t) { if (!manual) { const dt = Math.min(.05, (t - last) / 1000 || 0); last = t; if (!book.on) { if (!G.paused) update(dt); render(); } A.tick(); } requestAnimationFrame(frame); }

// ---------- 事件
function setMode(m) { if (G.mode === m) return; G.mode = m; note(); if (G.set && G.world === 'stage') { if (G.set.kind === 'dodge') { const k = G.set.t / G.set.total; G.set.total = lv().dodge[m] * pace(G.set.word); G.set.t = k * G.set.total; } if (G.said && typeof G.said === 'object') line(G.said); drawCookies(); } }
function note(shut) {                                 // 標題的字級與暫停選單的節奏
  $$('.pace').forEach(e => e.innerHTML = Object.entries(LEVELS).map(([k, v]) => `<button role="radio" data-k="${k}" aria-checked="${k === save.level}">${v.name}</button>`).join(''));
  $$('.tier').forEach(e => e.innerHTML = [1, 2, 3].map(t => `<button role="radio" data-t="${t}" class="${t > save.open ? 'shut' : ''}" aria-checked="${t === save.tier}">${L.TIERS[t].name}${t > save.open ? LOCK : ''}</button>`).join(''));
  $('#pnote').textContent = `${lv().note}。`; $('[data-note]').innerHTML = shut ? `先把${L.TIERS[shut - 1].name}的五個地方都找回來。<br>已經會了的話，進地圖找墨墨跳級考。` : `${L.tier().land}：${L.tier().exam}單字。<br>${G.mode === 'touch' ? '點餅乾施放魔法，忘記了就找墨墨。' : '打字母施放魔法，空白鍵找墨墨幫忙。'}`;
}
function sayCard(b, out) { const on = b.classList.contains('on'); $$('.w-card').forEach(x => x.classList.toggle('say', x === b)); if (!on) { if (out) out.textContent = '還沒遇到這個字，走進霧裡找找看。'; A.sfx('tap'); return; } A.unlock(); const e = L.entry(b.dataset.w); L.speak(e); if (out) out.innerHTML = `<b lang="en">${e.w}</b>　${e.zh}<br><span lang="en" class="exs">${L.mark(e)}</span>`; }
function wire() {
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || book.key(e)) return; const m = /^Key([A-Z])$/.exec(e.code) || /^([a-zA-Z])$/.exec(e.key), free = document.activeElement === document.body;
    if (m) { setMode('keys'); if (e.repeat) return; const c = m[1].toUpperCase(); if (c === 'M' && G.phase === 'map') talk(); else press(c); return; }
    if (e.code === 'Escape') { if (G.phase === 'map' && !G.paused && M.view.mode !== 'follow') closeCard(); else pause(!G.paused); e.preventDefault(); }
    if (e.code === 'Space' && G.phase === 'play' && !G.paused) { e.preventDefault(); if (!e.repeat) hint(); }
    if (G.phase === 'map' && !G.paused && /^Arrow(Left|Right)$/.test(e.code)) { const west = [...order()].sort((a, b) => PLACES[a].map.pin[0] - PLACES[b].map.pin[0]), i = west.indexOf(G.going || (M.view.target ?? save.at)), n = i < 0 ? (e.code === 'ArrowLeft' ? 1 : 2) : Math.min(4, Math.max(0, i + (e.code === 'ArrowLeft' ? -1 : 1))); e.preventDefault(); visit(west[n]); }
    if (e.code === 'Enter' && free) { const b = G.paused ? '#resume' : { play: '#ear', title: '#start', lost: '#retry', won: '#home', map: !$('#place').hidden ? '#fight' : !$('#talk').hidden ? '#opts button' : null }[G.phase]; if (b) $(b).click(); }
  });
  addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setMode('touch'); });
  $('#cookies').addEventListener('pointerdown', e => { const b = e.target.closest('.ck'); if (b) { e.preventDefault(); press(b.dataset.l, b); } });
  $('#cookies').addEventListener('click', e => { const b = e.target.closest('.ck'); if (b && e.detail === 0) press(b.dataset.l, b); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { const x = e.clientX / innerWidth * 2 - 1, y = 1 - e.clientY / innerHeight * 2; S.look(x, y); M.look(x, y); } });
  // 地圖：點路走過去、拖曳看四周
  let d = null; const st = $('#stage'); st.addEventListener('pointerdown', e => { if (G.phase === 'map' && !G.paused) { d = { x: e.clientX, y: e.clientY, m: 0 }; st.setPointerCapture?.(e.pointerId); } });
  st.addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.m += Math.abs(dx) + Math.abs(dy); d.x = e.clientX; d.y = e.clientY; if (d.m > 9) M.drag(dx, dy); });
  st.addEventListener('pointercancel', () => d = null); st.addEventListener('pointerup', e => {
    if (!d) return; const tap = d.m <= 9; d = null; if (!tap || G.phase !== 'map') return; { const [mx, my] = M.momoAt(); if (Math.hypot(mx - e.clientX, my - e.clientY) < Math.max(36, 30 * size.z) && M.view.mode !== 'over') return talk(); } if (['card', 'talk'].includes(M.view.mode) || !$('#atlas').hidden) { closeCard(); return; } const q = M.nearest(...(([x, y]) => [x, Y(y)])(M.toWorld(e.clientX, e.clientY))); if (q.d > 95) return; if (M.walking() && !G.going) M.dash(); G.going = null; closeCard(); A.sfx('tap'); M.walkTo(q, null);
  });
  $('#pins').addEventListener('click', e => { const b = e.target.closest('.pin'); if (b) visit(b.dataset.id); }); $('#atlasmap').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { closeCard(); visit(b.dataset.id); } });
  $('#momobtn').onclick = $('#ping').onclick = () => talk(); $('#bust').onclick = () => talk(); $('#opts').onclick = e => { const b = e.target.closest('button'); if (b) { A.sfx('tap'); talk.O[b.dataset.o][1](); } };
  $('#tlist').onclick = e => { const b = e.target.closest('button'); if (!b) return; const t = +b.dataset.t; if (t > save.open) { again(b, 'nudge'); A.sfx('wrong'); return; } A.sfx('tap'); if (t === save.tier) closeCard(); else switchTier(t); }; $('#exam').onclick = () => { A.sfx('tap'); book.exam(+$('#exam').dataset.t); }; $('#tback').onclick = () => { A.sfx('tap'); talk(); };
  $('#mapbtn').onclick = atlas; $('#fold').onclick = closeCard; $('#leave').onclick = () => { A.sfx('tap'); closeCard(); }; $('#fight').onclick = () => { A.unlock(); battle(G.place); };
  $('#bank').onclick = e => { const b = e.target.closest('.w-card'); if (b) sayCard(b, $('#about')); }; $('#got').onclick = e => { const b = e.target.closest('.w-card'); if (b) sayCard(b, $('#story')); };
  addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail) b.blur(); });
  document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
  $('#start').onclick = () => { G.clock = 0; G.firstRewardAt = G.firstRescueAt = null; A.unlock(); A.sfx('tap'); openMap(save.at); }; $('#hint').onclick = () => hint(false); $('#ear').onclick = () => { if (G.set && G.phase === 'play' && !G.paused) { A.unlock(); say(G.set.word); again($('#ear'), 'ping'); } }; $('#pause').onclick = () => pause(true); $('#resume').onclick = () => pause(false);
  const unpause = () => { G.paused = false; A.hush(false); $('#hud').style.opacity = ''; $('#pins').style.opacity = ''; S.dim(0); M.dim(0); };
  $('#again').onclick = () => { unpause(); intro(G.plan.filter(s => !s.hero).map(s => s.word)); }; $('#exit').onclick = () => { const map = G.world === 'map'; unpause(); if (map) { G.phase = 'moving'; $('#hud').classList.add('off-stage'); view(null); A.sfx('veil'); E.veil.go(async () => { await S.setPlace(L.tier().title, L.tier()); home(); S.settle(); }); } else openMap(G.place); };
  const retry = () => { A.sfx('tap'); intro(G.plan.filter(s => !s.hero).map(s => s.word)); }; $('#retry').onclick = retry; $('#soften').onclick = () => { save.level = 'easy'; store(); note(); retry(); };
  $('#replay').onclick = () => { A.sfx('tap'); if (G.gain) G.later = G.place; battle(G.place); }; $('#home').onclick = () => { A.sfx('tap'); const f = G.gain ? G.place : G.later; G.later = undefined; openMap(G.place, f || undefined); }; $('#speak').onclick = () => { A.unlock(); say(P().hero.word); S.cup.kick(-4); };
  document.addEventListener('click', e => { const b = e.target.closest('.pace button, .tier button'); if (!b) return; if (b.dataset.k) { save.level = b.dataset.k; store(); note(); hud(); return; } const t = +b.dataset.t; if (t > save.open) return note(t); save.tier = t; save.at = null; store(); note(); E.veil.tint(...L.tier().veil); E.veil.go(async () => { await S.setPlace(L.tier().title, L.tier()); G.place = L.tier().title; S.reset(done().length / order().length * .8, done().length ? .2 : .72); }); });
  for (const k of ['music', 'sfx']) { const b = $('#' + k); b.setAttribute('aria-pressed', A.settings[k] = save[k]); b.onclick = () => { A.settings[k] = save[k] = !save[k]; b.setAttribute('aria-pressed', save[k]); store(); A.apply(); }; }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (inBattle()) pause(true); else A.hush(true); } else if (!G.paused) A.hush(false); });
  addEventListener('resize', fit); S.gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); location.reload(); }); M.onStep(() => A.sfx('step'));
}
async function boot() {
  document.body.className = innerHeight > innerWidth * .92 ? 'p' : 'l'; note(); L.voice(L.tier().title);
  try { E = createEngine($('#c'), 'art/', k => { const b = $('#bar'); if (b) b.value = k; }); [S, M] = await Promise.all([createStage(E), createMap(E)]); await S.setPlace(L.tier().title, L.tier()); E.veil.tint(...L.tier().veil); } catch (e) { $('#msg').textContent = '這個瀏覽器無法開啟遊戲畫面，請更新或換一個瀏覽器再試。'; $('#bar').hidden = true; console.error(e); return; }
  book = createBook({ onClose: (was, why) => { paintPins(); if (why === 'up' || G.phase !== 'map') return; if (was === 'feed' && why === 'fed') talk('fed'); else closeCard(); }, onExam: t => { closeCard(); switchTier(t); } });
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches; S.setCalm(calm); M.setCalm(calm); wire(); await M.setMap(save.tier, L.tier()); pins(); M.setProgress(done()); fit(); home(); await document.fonts.ready; $('#load').style.opacity = 0; setTimeout(() => $('#load').remove(), 650); requestAnimationFrame(frame);
  // 測試入口：只讀取狀態、推進真正的遊戲邏輯
  window.__game = {
    manual: v => { manual = v; }, step: sec => { for (let i = 0, n = Math.round(sec * 60); i < n; i++) if (!G.paused) update(1 / 60); render(); },
    maps: () => ({ name: L.tier().land, nodes: order().map(id => PLACES[id].map.node) }),
    state: () => ({ phase: G.paused ? 'paused' : G.phase, world: G.world, place: G.place, step: G.step, plan: G.plan.map(s => s.word + ':' + s.kind).join(' '), kind: G.set?.kind, hero: !!G.set?.hero, need: G.phase === 'play' && !G.lock ? need() : null, slots: G.set?.slots.map(s => s.lit ? s.ch : s.show ? s.ch.toLowerCase() : '_').join(''), firstRewardAt: G.firstRewardAt, firstRescueAt: G.firstRescueAt, recall: { ...L.recall() }, told: !!G.set?.told, peek: !!G.set?.peek, heard: G.heard, says: G.says, hearts: G.hearts, charge: +G.charge.toFixed(3), score: G.best, combo: G.combo, hint: G.hint, hints: G.hints, eaten: G.eaten, ink: G.ink, mode: G.mode, cookies: $$('.ck').map(b => b.dataset.l).join(''), hopT: G.set?.t, dawn: +S.mode.dawn.toFixed(2), level: save.level, tier: save.tier, unlocked: save.open, due: L.due().length, met: L.met().length, book: book.info(), rescued: done().join(' '), at: M.at(), walking: M.walking(), cam: M.view.mode, open: M.open().join(''), veil: E.veil.k, ...(G.world === 'map' ? M : S).info() }),
    later: ms => { L.clock.skew += ms; if (G.world === 'map') paintPins(); }, momo: () => M.momoAt(),
    warp: n => { const [a, b] = n.split(':'); if (a === 'battle') { G.place = b; battle(b); } if (a === 'step') { G.set = null; S.reset(.2, .5); G.step = +b - 1; next(); } if (a === 'attack') G.charge = 1; if (a === 'map') openMap(b || null); },
  };
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ map: G.world === 'map' || inBattle() })); const back = s => s?.map && openMap(save.at); hot?.ready ? hot.ready(back) : back(hot?.data);
  for (const id of order()) await S.loadPlace(id).catch(() => {});     // 玩家在看地圖時，先把其他地點準備好
}
boot();
