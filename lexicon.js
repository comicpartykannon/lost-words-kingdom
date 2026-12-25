// 單字與記憶：存檔、每個字學到哪裡、什麼時候該複習。
import { PLACES, ORDERS } from './content.js?v=20261226';
import { WORDS, TIERS } from './words.js?v=20261226';
import * as A from './audio.js?v=20261226';

const KEY = 'lostwords.v1', MIN = 6e4, DAY = 864e5;
export const GAP = [10 * MIN, DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY];   // 每答對一次，隔更久才再問
export const clock = { skew: 0 }, now = () => Date.now() + clock.skew;

// 每個地點的完整內容，與攤平後的所有單字
const packs = {}; export const ENTRIES = [];
for (const t of [1, 2, 3]) for (const id of ORDERS[t]) {
  const c = WORDS[id], P = PLACES[id], mk = ([w, pos, zh, ex, exz], i) => { const e = { w, word: w, pos, zh, ex, exz, id, tier: t, cast: P.cast, i, icon: i, hero: i < 0 }; ENTRIES.push(e); return e; };
  const hero = Object.assign(mk(c.hero, -1), P.blanks ? { blanks: P.blanks } : {}), bank = c.bank.map(mk);
  packs[id] = { ...P, id, theme: c.theme, meet: c.meet, story: c.story, hero, bank, dodge: { word: c.dodge[0], zh: c.dodge[1], way: P.way } };
}
const byWord = new Map(ENTRIES.map(e => [e.w, e])); export const entry = w => byWord.get(w);

// ---------- 存檔（只在這台裝置）
// words[字] = { m: 0 沒看過 1 看過 2 會補字 3 會自己拼, s: 複習階段, t: 上次遇到的時間 }
export const save = { level: 'auto', tier: 1, open: 1, music: true, sfx: true, words: {}, rescued: {}, at: null, finale: {}, recall: { n: 0, ok: 0, own: 0 }, ...(() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } })() };
if (Array.isArray(save.rescued)) {                    // 舊版進度：單一難度，全部算初階
  if (save.rescued.includes('teacup')) { save.rescued = ['tea']; save.words = { TEACUP: { m: 3 }, HOP: { m: 1 } }; }
  save.finale = save.finale === true ? { 1: true } : {}; save.rescued = { 1: save.rescued };
}
const MOVED = [null, {}, { tea: 'amber', fruit: 'market', umbrella: 'brook', book: 'tree', lamp: 'ruins' }, { tea: 'moon', fruit: 'orrery', umbrella: 'lotus', book: 'dome', lamp: 'cave' }];   // 三級共用一張地圖時的進度，接到新地圖同一隻怪物的地方
for (const t of [1, 2, 3]) { save.rescued[t] = [...new Set((save.rescued[t] || []).map(id => MOVED[t][id] || id))].filter(id => ORDERS[t].includes(id)); if (t < 3 && save.rescued[t].length === ORDERS[t].length) save.open = Math.max(save.open, t + 1); }
save.tier = Math.min(save.tier, save.open); if (!ORDERS[save.tier].includes(save.at)) save.at = null;
export const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* 無法儲存時照常遊玩 */ } };

export const place = id => packs[id], order = (t = save.tier) => ORDERS[t], tier = () => TIERS[save.tier], rescued = (t = save.tier) => save.rescued[t];
export const know = w => { const k = save.words[w] ??= { m: 0 }; k.m ??= 0; return k; }, level = w => save.words[w]?.m || 0;
export const met = f => ENTRIES.filter(e => level(e.w) > 0 && (!f || f(e)));

// ---------- 該複習了嗎
const dueAt = w => { const k = save.words[w]; return (k.t || 0) + GAP[Math.min(k.s || 0, GAP.length - 1)]; };
export const isDue = w => level(w) > 0 && now() >= dueAt(w);
export const due = () => met(e => isDue(e.w)).sort((a, b) => dueAt(a.w) - dueAt(b.w));
export const weak = () => met().sort((a, b) => (save.words[a.w].s || 0) - (save.words[b.w].s || 0) || level(a.w) - level(b.w) || dueAt(a.w) - dueAt(b.w));
export function when(w) { const d = dueAt(w) - now(); return d <= 0 ? '現在就可以複習' : d < 60 * MIN ? `${Math.ceil(d / MIN)} 分鐘後複習` : d < DAY ? '今天晚一點複習' : `${Math.round(d / DAY)} 天後複習`; }
// 戰鬥中拼完一個字
export function learned(w, m, clean) { const k = know(w), first = !k.m; if (first) { k.s = 0; k.t = now(); } else if (m >= 3 && isDue(w)) { k.s = clean ? Math.min((k.s || 0) + 1, GAP.length - 1) : k.s || 0; k.t = now(); } k.m = Math.max(k.m, m); store(); }
// 好玩 KPI「隔天還記得」：離上次遇到至少睡過一晚的字，只算第一次作答。n 問了幾個、ok 答對幾個、own 整個字自己拼對幾個
const NIGHT = 16 * 60 * MIN; export const recall = () => save.recall;
function remember(w, ok, m) { const k = save.words[w]; if (!k?.t || !isDue(w) || now() - k.t < NIGHT) return; const r = save.recall; r.n++; if (ok) { r.ok++; if (m >= 3) r.own++; } }
// 餵墨墨：答對往後延，答錯退一步，十分鐘後再問。還沒到時間的練習不會把間隔拉長
export function fed(w, ok, m) { remember(w, ok, m); const k = know(w), was = isDue(w) || !k.m; if (ok) { if (was) { k.s = Math.min((k.s || 0) + 1, GAP.length - 1); k.t = now(); } k.m = Math.max(k.m, m); } else { k.s = Math.max(0, Math.min(k.s || 0, 3) - 2); k.t = now(); k.m = Math.max(1, k.m); } store(); }

// ---------- 圖與聲音
export const pic = e => e.hero ? `<i class="pic item" style="background-image:url(art/${e.cast}/item.webp)"></i>` : `<i class="pic" style="background-image:url(art/${e.id}/icons.webp);background-position:${e.i % 5 * 25}% ${(e.i / 5 | 0) * 100}%"></i>`;
export const dots = m => `<u>${[1, 2, 3].map(k => `<i class="${m >= k ? 'on' : ''}"></i>`).join('')}</u>`;
export const voice = id => A.loadVoice(id, `art/${id}/voice.mp3`);
export const clip = (id, key) => WORDS[id].voice[key];
export const speak = (e, v = '') => { voice(e.id); return A.say(e.id, clip(e.id, e.w + v) || clip(e.id, e.w)); };   // v：空白＝正常、~＝慢速、>＝例句
const hit = e => new RegExp('\\b' + e.w + '\\b', 'i');
export const gap = e => e.ex.replace(hit(e), '<u class="gap"><b>$&</b></u>'), mark = e => e.ex.replace(hit(e), '<b>$&</b>');
export { TIERS };
