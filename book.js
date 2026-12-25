// 單字本與「餵墨墨吃字」複習。兩個都是蓋在地圖上的整頁介面，自己管自己的輸入。
import { PLACES, CONFUSE } from './content.js?v=20261226';
import * as L from './lexicon.js?v=20261226';
import * as A from './audio.js?v=20261226';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const sprite = ch => { const i = ch.charCodeAt(0) - 65; return `background-position:${(i % 7) / 6 * 100}% ${(i / 7 | 0) / 3 * 100}%`; };
const again = (el, c) => { if (!el) return; el.classList.remove(c); void el.offsetWidth; el.classList.add(c); };
const low = e => e.w.toLowerCase(), SAY = '<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18V6L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>', SLOW = '<svg viewBox="0 0 24 24"><path d="M3 18h13.500c3 0 4.500-2 4.500-4.500V8M21 8l1.500-3M21 8l-2-3M4 18a6.500 6.500 0 1 1 12.500 0M13 18a3 3 0 1 0-3-3"/></svg>';
const KNOW = ['還沒遇到', '看過了', '會補字了', '會自己拼了'];

export function createBook({ onClose, onExam }) {
  let on = null, timers = []; const later = (s, f) => { const t = setTimeout(() => { timers = timers.filter(x => x !== t); f(); }, s * 1000); timers.push(t); }, quiet = () => { timers.forEach(clearTimeout); timers = []; };
  const show = id => { quiet(); on = id; for (const s of ['book', 'feed']) $('#' + s).hidden = s !== id; fit(); };
  function close(why) { quiet(); const was = on; on = null; $('#book').hidden = $('#feed').hidden = true; $('#qa').innerHTML = $('#cells').innerHTML = $('#entry').innerHTML = ''; if (was) onClose(was, why); }

  // ================= 單字本
  const B = { id: 'tea', t: 1, w: null };
  const ord = () => L.order(B.t), page = () => L.place(B.id), list = () => { const p = page(); return [p.hero, ...p.bank, { w: p.dodge.word, zh: p.dodge.zh, pos: 'v.', act: true, id: p.id, tier: p.tier, cast: p.cast }]; }, real = () => list().filter(e => !e.act);
  const art = e => e.act ? '<i class="pic ball"></i>' : L.pic(e);
  function open(id, t) { B.t = t || L.save.tier; B.id = [id, L.save.at].find(x => ord().includes(x)) || ord()[0]; B.w = null; show('book'); A.sfx('page'); draw(); $('#entry').classList.remove('up'); }
  function draw(turn) {
    const p = page(), all = list(), seen = real().filter(e => L.level(e.w)).length, sum = L.met().length; if (!all.some(e => e.w === B.w)) B.w = (all.find(e => L.level(e.w)) || all[0]).w;
    $('#found').innerHTML = `收集到 <b>${sum}</b> / ${L.ENTRIES.length} 個字`;
    $('#btier').innerHTML = [1, 2, 3].map(t => `<button role="tab" data-t="${t}" aria-selected="${t === B.t}">${L.TIERS[t].name}</button>`).join('');
    $('#marks').innerHTML = ord().map(id => { const cast = PLACES[id].cast, known = L.rescued(B.t).includes(id); return `<button role="tab" data-id="${id}" class="${cast}" aria-selected="${id === B.id}" aria-label="${PLACES[id].name}">${known ? `<i style="background-image:url(art/${cast}/item.webp)"></i>` : '<em>?</em>'}</button>`; }).join('');
    $('#where').innerHTML = `${p.name}<small>${p.theme}・${seen} / ${all.length - 1}</small>`;
    $('#cells').innerHTML = all.map(e => { const m = L.level(e.w); return `<button class="cell ${m ? 'on' : ''} ${e.hero ? 'hero' : e.act ? 'act' : ''}" data-w="${e.w}" aria-label="${m ? low(e) + ' ' + e.zh : '還沒遇到的單字'}">${art(e)}<span lang="en" style="--n:${e.w.length}">${m ? low(e) : '?'}</span>${e.act ? '' : L.dots(m)}${m && !e.act && L.isDue(e.w) ? '<s></s>' : ''}</button>`; }).join('');
    const n = seen, go = $('#practice'); go.disabled = !n; go.textContent = n ? `用這 ${n} 個字餵墨墨` : '這一頁還是空的'; if (turn) again($('.cover'), 'turn'); entry();
  }
  function entry() {
    const e = list().find(e => e.w === B.w), m = L.level(e.w), box = $('#entry'); $$('.cell').forEach(c => c.classList.toggle('pick', c.dataset.w === B.w));
    if (!m) { box.innerHTML = `<div class="blank">${art(e)}<p>還沒遇到這個字。<br>它在「${PLACES[e.id].name}」的霧裡，${L.TIERS[e.tier].name}的地圖上。</p></div>`; return; }
    box.innerHTML = `<div class="top">${art(e)}<div class="wd"><h3 lang="en" style="--n:${e.w.length}">${low(e)}</h3><p><i lang="en">${e.pos}</i> ${e.zh}</p></div></div>
      <div class="hear"><button data-v="">${SAY}發音</button>${e.act ? '' : `<button data-v="~">${SLOW}慢慢說</button>`}</div>
      ${e.act ? `<p class="state">${page().dodge.way === 'under' ? '東西飛過來的時候，用它躲開。' : '東西滾過來的時候，用它閃開。'}</p>` : `<button class="ex" data-v="&gt;" aria-label="聽例句"><span lang="en">${L.mark(e)}</span><em>${e.exz}</em>${SAY}</button>
      <p class="state">${L.dots(m)}<span>${KNOW[m]}，${L.when(e.w)}</span></p>`}`;
  }
  function turn(d) { const i = ord().indexOf(B.id) + d; if (!ord()[i]) { const t = B.t + Math.sign(d); if (t < 1 || t > 3) return; B.t = t; B.id = ord()[d > 0 ? 0 : ord().length - 1]; } else B.id = ord()[i]; B.w = null; A.sfx('page'); draw(true); }
  function pickCell(w) { B.w = w; const e = list().find(e => e.w === w); entry(); again($('#entry'), 'up'); if (L.level(w)) L.speak(e); else A.sfx('tap'); }

  // ================= 餵墨墨：看圖義、聽音、補字、自己拼，題型跟著熟練度走
  const F = { q: [], n: 0, done: 0, right: 0, log: [], exam: 0, cur: null, back: null };
  const kindOf = e => { const { m, s = 0 } = L.know(e.w); return m >= 3 ? (s ? 'spell' : 'fill') : m === 2 || s >= 2 ? (s >= 3 ? 'spell' : 'fill') : s === 1 ? 'listen' : 'pick'; };
  function feed(words, { exam = 0, back = null } = {}) {
    const EX = ['listen', 'pick', 'fill', 'spell', 'listen', 'fill', 'pick', 'spell', 'listen', 'spell'];
    Object.assign(F, { q: words.map((e, i) => ({ e, kind: exam ? EX[i % 10] : kindOf(e) })), n: words.length, done: 0, right: 0, log: [], exam, back, cur: null, asked: L.recall().n }); show('feed'); $('#feed').classList.toggle('exam', !!exam); $('#feed').classList.remove('fin'); $('#mo').style.setProperty('--fat', 1); bar(); next();
  }
  const bar = () => { $('#fbar').innerHTML = Array.from({ length: F.n }, (_, i) => `<i class="${F.log[i] ? F.log[i].ok ? 'ok' : 'no' : i === F.log.length ? 'at' : ''}"></i>`).join(''); };
  const tell = t => { $('#bubble').innerHTML = t; again($('#bubble'), 'pop'); }, face = (f, s) => { const m = $('#mo'); m.dataset.f = f; clearTimeout(face.t); face.t = setTimeout(() => m.dataset.f = '', s * 1000); };
  function next() {
    quiet(); $('#qa').classList.remove('over'); const c = F.cur = F.q.shift(); if (!c) return end(); const { e, kind } = c; Object.assign(c, { miss: 0, over: false, i: 0 }); const ch = [...e.w], n = ch.length; $('#give').hidden = false; $('#give').style.visibility = ''; $('#give').textContent = '忘記了';
    const head = `<div class="ask">${L.pic(e)}<div><b class="zh">${e.zh}</b> <i lang="en">${e.pos}</i><p lang="en">${L.gap(e)}</p></div></div>`;
    if (kind === 'pick' || kind === 'listen') {
      const pool = shuffle(L.ENTRIES.filter(x => x.tier === e.tier && x !== e && !x.hero && x.zh !== e.zh && (F.exam || Math.abs(x.w.length - e.w.length) < 4))), near = pool.filter(x => x.id === e.id); c.opts = shuffle([e, ...[...near.slice(0, 2), ...pool.filter(x => !near.includes(x))].slice(0, 3)]);
      const top = kind === 'pick' ? `<h3 lang="en" style="--n:${n}">${low(e)}</h3><button class="ear" data-hear aria-label="再聽一次">${SAY}</button>` : `<button class="ear big" data-hear aria-label="再聽一次">${SAY}</button>`;
      $('#qa').innerHTML = `<div class="ask one">${top}</div><div class="opts">${c.opts.map((x, i) => `<button class="opt" data-i="${i}" data-w="${x.w}">${kind === 'pick' ? L.pic(x) + `<span>${x.zh}</span>` : `<span lang="en" style="--n:${x.w.length}">${low(x)}</span>`}</button>`).join('')}</div>`;
      tell(kind === 'pick' ? '這個字是什麼意思？' : '聽聽看，我說的是哪個字？'); later(.35, () => L.speak(e));
    } else {
      const mid = (n - 1) / 2, order = [...ch.keys()].sort((a, b) => (a === 0) - (b === 0) || !'AEIOU'.includes(ch[a]) - !'AEIOU'.includes(ch[b]) || Math.abs(a - mid) - Math.abs(b - mid)), k = kind === 'fill' ? Math.max(1, Math.round(n * .42)) : n, blank = new Set(order.slice(0, k));
      c.slots = ch.map((l, i) => ({ l, lit: !blank.has(i), given: !blank.has(i) })); const uniq = [...new Set(ch)]; c.tiles = kind === 'spell' ? shuffle([...uniq, ...shuffle([...'RLSOBNMDTAEI'].filter(l => !uniq.includes(l))).slice(0, Math.max(0, Math.min(2, 10 - uniq.length)))]) : null;
      $('#qa').innerHTML = head + '<div class="spell"></div><div class="tiles"></div>'; tell(kind === 'fill' ? '少了幾個字母，補給我吃。' : '整個字都給我！'); step();
    }
    bar(); fit();
  }
  function step() {                                   // 畫出單字格與可以選的餅乾
    const c = F.cur; while (c.slots[c.i]?.lit) c.i++; const now = c.slots[c.i]; $('#qa .spell').innerHTML = c.slots.map((s, i) => `<div class="slot ${s.lit ? s.given ? 'show' : 'lit' : ''} ${i === c.i && !c.over ? 'now' : ''}"><i style="${sprite(s.l)}"></i></div>`).join('');
    const t = !now ? [] : c.tiles || (c.trio?.i === c.i ? c.trio.t : (c.trio = { i: c.i, t: shuffle([now.l, ...CONFUSE[now.l].slice(0, 2)]) }).t), key = t.join(''), box = $('#qa .tiles');
    if (now && box.dataset.k !== key + (c.tiles ? '' : c.i)) { box.dataset.k = key + (c.tiles ? '' : c.i); box.innerHTML = t.map((l, i) => `<button class="ck" data-l="${l}" aria-label="${l}" style="--n:${i}"><i style="${sprite(l)}"></i></button>`).join(''); } $$('#qa .ck').forEach(b => b.classList.toggle('glow', c.miss >= 2 && b.dataset.l === now?.l)); fit();
  }
  function letter(l, el) {
    const c = F.cur; if (!c?.slots || c.over || on !== 'feed') return; const s = c.slots[c.i]; if (!s) return;
    if (l === s.l) { s.lit = true; A.sfx('cast', c.i); again(el, 'down'); if (el) setTimeout(() => el.classList.remove('down'), 110); step(); again($$('#qa .slot')[c.i ? c.slots.indexOf(s) : 0], 'pop'); if (c.slots.every(s => s.lit)) judge(c.miss <= (c.e.w.length > 5 ? 1 : 0)); return; }
    if (!el && c.slots.some(x => x.given && x.l === l)) return;                  // 從頭打整個字的人，已給的字母不算錯
    c.miss++; A.sfx('wrong'); again($$('#qa .slot')[c.i], 'nudge'); again(el, 'gone'); if (el) setTimeout(() => el.classList.remove('gone'), 480); if (c.miss === 1) L.speak(c.e, '~'); step();
  }
  function fill(c) {                                  // 拼好的字母飛進例句的空格，句子就完整了
    const g = $('#qa .gap'); $('#qa').classList.add('over'); if (!g) return; const to = g.getBoundingClientRect(), row = $$('#qa .slot'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (!calm) row.forEach((s, i) => { const r = s.getBoundingClientRect(), f = document.createElement('i'), n = row.length; f.className = 'crumb'; f.style.cssText = `width:${r.width}px;height:${r.height}px;${sprite(c.slots[i].l)}`; $('#feed').append(f);
      const x = to.left + to.width * (i + .5) / n - r.width / 2, y = to.top + to.height / 2 - r.height / 2; f.animate([{ transform: `translate(${r.left}px,${r.top}px)`, opacity: 0 }, { transform: `translate(${r.left}px,${r.top - r.height * .3}px) scale(1.08)`, opacity: 1, offset: .25 }, { transform: `translate(${x}px,${y}px) scale(.26)`, opacity: .9 }], { duration: 420, delay: i * 26, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' }).onfinish = () => f.remove(); setTimeout(() => f.remove(), 900); });
    later(calm ? 0 : .36 + row.length * .026, () => { g.classList.add('on'); A.sfx('layer'); });
  }
  function choose(i) { const c = F.cur; if (!c?.opts || c.over || !c.opts[i]) return; const b = $$('#qa .opt')[i], ok = c.opts[i] === c.e; b.classList.add(ok ? 'yes' : 'bad'); if (!ok) { A.sfx('wrong'); $$('#qa .opt').forEach((o, k) => c.opts[k] === c.e && o.classList.add('yes')); } judge(ok); }
  function giveUp() { const c = F.cur; if (!c || $('#feed').classList.contains('fin')) return; if (c.over) { A.sfx('tap'); return next(); } if (c.slots) { c.slots.forEach(s => s.lit = true); c.over = true; step(); } else $$('#qa .opt').forEach((o, k) => c.opts[k] === c.e && o.classList.add('yes')); A.sfx('hint'); judge(false); }
  function judge(ok) {
    const c = F.cur, { e, kind } = c; c.over = true; if (!c.again) { L.fed(e.w, ok, ok ? { pick: 1, listen: 1, fill: 2, spell: 3 }[kind] : 0); F.log.push({ e, ok }); if (ok) F.right++; if (!ok && !F.exam) F.q.push({ e, kind: kind === 'pick' || kind === 'listen' ? 'pick' : 'fill', again: true }); } bar(); L.speak(e);
    // 單字和中文卡片上都有了，墨墨不重複；只有聽音題的畫面上沒有中文，才由牠說
    if (ok) {                                         // 字飛進墨墨嘴裡
      $('#give').style.visibility = 'hidden'; tell(kind === 'listen' ? `<b>${e.zh}</b>，好吃！` : '好吃！'); const from = ($('#qa .opt.yes') || $('#qa .spell')).getBoundingClientRect(), to = $('#mo').getBoundingClientRect(), f = document.createElement('div'); f.className = 'fly'; f.innerHTML = L.pic(e); const wait = c.slots ? .75 : 0; if (wait) fill(c); later(wait, () => { $('#feed').append(f);
      const x0 = from.left + from.width / 2, y0 = from.top + from.height / 2, x1 = to.left + to.width * .70, y1 = to.top + to.height * .62; f.animate([{ transform: `translate(${x0}px,${y0}px) scale(1)` }, { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 60}px) scale(1.25) rotate(-12deg)`, offset: .5 }, { transform: `translate(${x1}px,${y1}px) scale(.25) rotate(20deg)` }], { duration: 520, easing: 'cubic-bezier(.4,0,.7,1)' }).onfinish = () => f.remove(); setTimeout(() => f.remove(), 700); });
      face('wow', .45 + wait); later(.5 + wait, () => { face('eat', .75); again($('#mo'), 'chomp'); A.sfx('munch', F.right); $('#mo').style.setProperty('--fat', Math.min(1.22, 1 + F.right * .022)); }); later(1.55 + wait, next);
    } else { face('wow', 1); again($('#mo'), 'no'); tell('沒關係，記住它就好。' + (kind === 'listen' ? `<br><b lang="en">${low(e)}</b>　${e.zh}` : '')); $('#give').hidden = false; $('#give').textContent = '記住了'; if (c.slots) { c.slots.forEach(s => s.lit = true); step(); fill(c); later(1.5, () => F.cur === c && L.speak(e, '>')); } }
  }
  function end() {
    const r = L.recall(), night = !F.exam && r.n > F.asked ? `嗝！隔天還記得 <b>${r.ok} / ${r.n}</b> 個字${r.own ? `，<br>其中 ${r.own} 個是自己拼的` : ''}。` : '', pass = F.exam && F.right >= 8, good = F.log.filter(x => x.ok).length, more = L.due().length; F.cur = null; $('#feed').classList.add('fin'); face(pass || !F.exam ? 'eat' : 'wow', 3); A.sfx(F.exam ? pass ? 'fanfare' : 'hint' : 'burp');
    if (pass) { L.save.open = Math.max(L.save.open, F.exam); L.store(); }
    tell(F.exam ? pass ? `答對 ${F.right} 題，<br><b>${L.TIERS[F.exam].name}</b>的門打開了！` : `答對 ${F.right} 題，還差一點點。<br>練習一下再來找我。` : night || (good === F.log.length ? '嗝！全部都好好吃。' : '嗝！吃飽了，謝謝你。'));
    $('#qa').innerHTML = `<div class="menu">${F.log.map(({ e, ok }) => `<button class="cell on ${ok ? 'ok' : 'no'}" data-w="${e.w}" aria-label="${low(e)} ${e.zh}">${L.pic(e)}<span lang="en" style="--n:${e.w.length}">${low(e)}</span><em>${ok ? L.when(e.w).replace('複習', '') : '等一下再問'}</em></button>`).join('')}</div>
      <div class="row">${!F.exam && more ? `<button class="go" data-go="more">再餵 ${Math.min(8, more)} 個</button>` : pass ? `<button class="go" data-go="up">去${L.TIERS[F.exam].name}</button>` : '<button class="go" data-go="ok">好</button>'}${!F.exam ? '<button class="alt" data-go="book">看單字本</button>' : pass ? '<button class="alt" data-go="ok">先留在這裡</button>' : '<button class="alt" data-go="retry">再考一次</button>'}</div>`; fit();
  }
  const exam = t => feed(shuffle(L.ENTRIES.filter(e => e.tier === t - 1 && !e.hero)).slice(0, 10), { exam: t }), review = () => { const d = L.due(); feed(shuffle((d.length ? d : L.weak()).slice(0, 8))); };

  // ================= 版面與事件
  function fit() {
    if (on !== 'feed') return;
    { const b = $('#belly'), z = parseFloat(getComputedStyle(b).zoom) || 1; if (document.body.classList.contains('p')) b.style.setProperty('--room', Math.max(78, (b.getBoundingClientRect().height / z - 116) * 345 / 417) + 'px'); else b.style.removeProperty('--room'); }   // 留位置給兩行的對話泡泡，剩下的才給墨墨
    const c = F.cur, box = $('#qa'); if (!c?.slots || !box.clientWidth) return; const w = box.clientWidth - 4, short = innerHeight < 480, n = c.slots.length, t = $$('#qa .ck').length || 3, cols = t > 6 || t > 5 && w < 420 ? Math.ceil(t / 2) : t, g = 8;
    box.style.setProperty('--s', Math.min(short ? 40 : 60, w / n / 1.08) + 'px'); box.style.setProperty('--k', Math.max(44, Math.min(short ? 50 : t < 4 ? 88 : 70, (w - g * (cols - 1)) / cols)) + 'px'); const tl = $('#qa .tiles'); tl.style.gridTemplateColumns = `repeat(${cols},auto)`; tl.style.gap = g + 'px';
  }
  function key(e) {                                   // 開著的時候，所有按鍵都由這裡處理
    if (!on) return false; const m = /^Key([A-Z])$/.exec(e.code) || /^([a-zA-Z])$/.exec(e.key), free = document.activeElement === document.body;
    if (e.code === 'Escape') { e.preventDefault(); leave(); return true; }
    if (on === 'book') { const all = list(), i = all.findIndex(x => x.w === B.w); if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') { const j = i + (e.code === 'ArrowRight' ? 1 : -1); if (all[j]) pickCell(all[j].w); else turn(Math.sign(j - i)); e.preventDefault(); } else if (e.code === 'Space' && free) { L.level(B.w) && L.speak(list().find(e => e.w === B.w)); e.preventDefault(); } return true; }
    if ($('#feed').classList.contains('fin')) { if (e.code === 'Enter' && free) $('#qa .go').click(); return true; }
    if (F.cur?.over) { if ((e.code === 'Enter' || e.code === 'Space') && !$('#give').hidden && free) { e.preventDefault(); giveUp(); } return true; }
    if (F.cur?.opts && /^[1-4]$/.test(e.key)) choose(+e.key - 1); else if (m && !e.repeat) letter(m[1].toUpperCase()); else if (e.code === 'Space' && free) { e.preventDefault(); F.cur && L.speak(F.cur.e); } return true;
  }
  const leave = () => { A.sfx('tap'); if (on === 'feed' && F.back) { const { id, t } = F.back; open(id, t); } else close(); };
  $('#book').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.close !== undefined) return leave(); if (b.dataset.t) { const i = ord().indexOf(B.id); B.t = +b.dataset.t; B.id = ord()[i]; B.w = null; A.sfx('page'); return draw(true); } if (b.dataset.id) { B.id = b.dataset.id; B.w = null; A.sfx('page'); return draw(true); }
    if (b.classList.contains('cell')) return pickCell(b.dataset.w); if (b.dataset.v !== undefined) { again(b, 'down'); return L.speak(list().find(e => e.w === B.w), b.dataset.v); } if (b.id === 'practice') { A.sfx('tap'); feed(shuffle(real().filter(e => L.level(e.w))), { back: { id: B.id, t: B.t } }); }
  });
  let sx = null; $('#book').addEventListener('pointerdown', e => { sx = [e.clientX, e.clientY]; }); $('#book').addEventListener('pointerup', e => { if (!sx) return; const dx = e.clientX - sx[0], dy = e.clientY - sx[1]; sx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.8) turn(dx < 0 ? 1 : -1); });
  $('#feed').addEventListener('pointerdown', e => { const b = e.target.closest('.ck'); if (b) { e.preventDefault(); letter(b.dataset.l, b); } });
  $('#feed').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('ck')) { if (e.detail === 0) letter(b.dataset.l, b); return; } if (b.dataset.close !== undefined) return leave(); if (b.dataset.hear !== undefined) { again(b, 'down'); return L.speak(F.cur.e); } if (b.classList.contains('opt')) return choose(+b.dataset.i); if (b.id === 'give') return giveUp(); if (b.classList.contains('cell')) return L.speak(L.entry(b.dataset.w));
    const go = b.dataset.go; if (go) A.sfx('tap'); if (go === 'more') review(); if (go === 'book') { const e0 = F.log[0]?.e; open(F.back?.id || e0?.id, F.back?.t || e0?.tier); } if (go === 'retry') exam(F.exam); if (go === 'ok') { if (F.back) open(F.back.id, F.back.t); else close(F.exam && F.right >= 8 ? 'stay' : 'fed'); } if (go === 'up') { const t = F.exam; close('up'); onExam(t); }
  });
  $('#mo').addEventListener('click', () => { if (on === 'feed' && F.cur) { again($('#mo'), 'chomp'); L.speak(F.cur.e); } });
  return { open, feed, review, exam, close, key, fit, get on() { return on; }, info: () => on && ({ on, page: B.id, word: B.w, kind: F.cur?.kind, ask: F.cur?.e.w, need: F.cur?.slots && !F.cur.over ? F.cur.slots[F.cur.i]?.l : null, over: !!F.cur?.over, left: F.q.length, right: F.right, log: F.log.map(x => x.e.w + (x.ok ? '+' : '-')).join(' '), end: $('#feed').classList.contains('fin') }) };
}
