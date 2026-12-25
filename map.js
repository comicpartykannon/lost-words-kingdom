// 大地圖：沿著小路走、鏡頭跟隨、樹會擋住人、名字沒回來的地方蓋著霧。
import { T, PW, PH, Y, lerp, clamp, R, MIST, NOISE, timeline, createWorld, DOT, STAR, LEAF, STEAM, RING, PAGE, PETAL, GOLD, CREAM } from './engine.js?v=20261225';
import { PLACES, ORDERS } from './content.js?v=20261225';
import { MAPS } from './maps.js?v=20261225';
import { heroCell } from './stage.js?v=20261225';

const smooth = pts => {                              // 折線變成圓滑、等距的點
  const o = [], n = pts.length; for (let i = 0; i < n - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(n - 1, i + 2)], m = Math.max(2, Math.hypot(c[0] - b[0], c[1] - b[1]) / 5 | 0); for (let k = 0; k < m; k++) { const t = k / m, f = q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3); o.push([f(0), f(1)]); } } o.push(pts[n - 1]); return o;
};

export async function createMap(eng) {
  const { gl, load, quad, mat } = eng, W = createWorld(eng), { scene, cam, add, puppet, spring } = W;
  const [millT, poses, poseF, momoT, momoF] = await Promise.all([load('map/mill.webp'), load('hero/poses.webp'), load('hero/faces.webp'), load('momo.webp'), load('momo_faces.webp')]);

  let tier = 0, ORDER = ORDERS[1], conf = MAPS[1];       // 目前攤開的是哪一張地圖
  const depthScale = y => { const k = conf.scale; let i = 0; while (i < k.length - 2 && y > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], clamp((y - k[i][0]) / (k[i + 1][0] - k[i][0]))); };

  // ---- 地面與霧區
  const U = { uMap: { value: momoT }, uLay: { value: momoT }, uSky: { value: new T.Vector4() }, uCloud: { value: new T.Vector3(.86, .93, .92) }, uWater: { value: new T.Vector3() }, uTime: { value: 0 }, uDim: { value: 0 }, uZone: { value: ORDER.map(id => new T.Vector4(...PLACES[id].map.zone)) }, uOpen: { value: ORDER.map(() => 0) }, uWave: { value: ORDER.map(() => -1) }, uGold: { value: 0 }, uFogC: { value: new T.Vector3(.80, .91, .86) }, uHue: { value: new T.Vector3(1, 1, 1) } };
  const ground = {}, groundMat = t => ground[t] ??= mat({
    uniforms: U, transparent: false, blending: T.NoBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(uv*vec2(${PW}.,${PH}.),0.,1.); }`,
    fragmentShader: `
    uniform sampler2D uMap,uLay; uniform float uTime,uDim,uGold,uOpen[5],uWave[5]; uniform vec4 uZone[5]; uniform vec3 uFogC,uHue,uCloud,uWater; uniform vec4 uSky; varying vec2 vUv;
    ${MIST}${NOISE}
    void main(){
      vec2 uv=vUv, m=vec2(uv.x*${PW}.,(1.-uv.y)*${PH}.); vec3 L=texture2D(uLay,uv).rgb;
      ${MAPS[t].sway}
      float water=L.g; uv+=water*vec2(sin(m.y*.16+uTime*1.7),cos(m.x*.12+uTime*1.3))*.0009; uv.y+=L.b*(n(vec2(m.x*.16,m.y*.05+uTime*4.))-.5)*.006;
      vec3 c=texture2D(uMap,uv).rgb;
      float spark=smoothstep(.70,.86,n(vec2(m.x*.09-uTime*.7,m.y*.20+uTime*.25))); c+=water*spark*uWater; c+=L.b*smoothstep(.6,.95,n(vec2(m.x*.22,m.y*.07+uTime*5.)))*.22;
      float sky=smoothstep(uSky.x,uSky.y,m.y)*smoothstep(uSky.z,uSky.w,m.x), drift=fbm(vec2(m.x*.004-uTime*.03,m.y*.012)); c=mix(c,uCloud,sky*smoothstep(.45,.8,drift)*.42);
      float shade=fbm(vec2(m.x*.0022+uTime*.018,m.y*.004)); c*=1.-.13*smoothstep(.5,.75,shade);
      float f1=fbm(vec2(m.x*.0085-uTime*.055,m.y*.013+uTime*.02)), f2=fbm(vec2(m.x*.016+uTime*.07,m.y*.022)); float lost=0.; float ring=0.;
      for(int i=0;i<5;i++){ vec4 z=uZone[i]; vec2 q=(m-z.xy)/z.zw; float d=length(q)+(f2-.5)*.38, k=smoothstep(1.10,.66,d); float o=uOpen[i]; if(uWave[i]>=0.){ float r=length(q); o=max(o,smoothstep(uWave[i],uWave[i]-.3,r)); ring+=exp(-pow((r-uWave[i]+.06)/.07,2.))*smoothstep(1.7,.8,uWave[i]); } lost=max(lost,k*(1.-o)); }
      vec3 cold=mix(mist(c)*uHue,uFogC,.16+.50*smoothstep(.28,.74,f1)); c=mix(c,cold,lost);
      c=mix(c,vec3(1.,.90,.62),clamp(ring,0.,1.)*.6);
      c=mix(c,c*vec3(1.08,1.02,.90)+vec3(.02,.01,0.),uGold);
      vec2 v=vUv-.5; c*=1.-dot(v,v)*.22; c=mix(c,vec3(.20,.15,.25),uDim); gl_FragColor=vec4(c,1.);
    }`,
  }), floor = add(quad, groundMat(1), 0);
  const mU = { uMap: { value: millT }, uRot: { value: 0 } };
  const mill = add(quad, mat({ uniforms: mU, vertexShader: `uniform float uRot; varying vec2 vUv; void main(){ vUv=uv; float c=cos(uRot),s=sin(uRot); vec2 p=position.xy*106.; gl_Position=projectionMatrix*viewMatrix*vec4(vec2(p.x*c-p.y*s,p.x*s+p.y*c)+vec2(1019.,${Y(151)}.),0.,1.); }`, fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; void main(){ gl_FragColor=texture2D(uMap,vUv); }` }), 1);

  // ---- 救回的物品，放回它們的地方
  const things = {}; Object.keys(PLACES).forEach(id => { const [x, y, w] = PLACES[id].map.item, a = PLACES[id].art.item, o = puppet(poses, 0, a[0], a[1], 4, { occ: momoT }); Object.assign(o, { x, y: Y(y), s: w / a[0], visible: false, shW: a[0] * .4, shA: .45 }); o.u.uFoot.value = 9999; things[id] = o; });
  const showThing = async (id, pop) => { const o = things[id]; o.want = true; const t = await load(PLACES[id].cast + '/item.webp'); if (!o.want) return; o.u.uMap.value = t; o.visible = true; if (pop) { const s = o.s; tween(.5, k => { o.s = s * k; o.z = Math.sin(k * 3.14) * 30; }, () => { o.s = s; o.z = 0; o.kick(-6); }, 'back'); } };

  // ---- 主角與墨墨
  const hero = puppet(poses, 2, 352, 361.6, 9, { face: poseF, rows: 6, grid: [3, 2], occ: momoT }), momo = puppet(momoT, 3, 172, 208, 7, { face: momoF, rect: new T.Vector4(177 / 345, 1 - 303 / 417, 317 / 345, 1 - 193 / 417), rows: 3, occ: momoT });
  Object.assign(hero, { pose: 0, hurt: false, dir: 1, face1: 1, shW: 105 }); momo.shA = .3; momo.shW = 60;
  const P0 = W.particles(14, 360), puff = P0.puff;

  // ---- 路網
  let edges = [], all = [];
  const len = pts => pts.reduce((s, p, i) => i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0, 0); function graph() { edges = conf.roads.map(([a, b, ...pts]) => ({ a, b, pts: smooth(pts) })); all = []; edges.forEach((e, ei) => { e.len = len(e.pts); e.pts.forEach((p, i) => all.push({ p, ei, i })); }); } graph();
  const nearest = (x, y) => { let b = null, d = 1e9; for (const q of all) { const t = Math.hypot(q.p[0] - x, (q.p[1] - y) * 1.3); if (t < d) { d = t; b = q; } } return { ...b, d }; };
  const nodeAt = id => { for (const [ei, e] of edges.entries()) { if (e.a === id) return { ei, i: 0, p: e.pts[0] }; if (e.b === id) return { ei, i: e.pts.length - 1, p: e.pts[e.pts.length - 1] }; } };
  function route(from, to) {                         // 兩點之間沿著路走的最短走法
    const ef = edges[from.ei], et = edges[to.ei], cut = (e, i, j) => i <= j ? e.pts.slice(i, j + 1) : e.pts.slice(j, i + 1).reverse(); if (from.ei === to.ei) return cut(ef, from.i, to.i);
    const dist = {}, prev = {}, todo = new Set(); edges.forEach(e => { todo.add(e.a); todo.add(e.b); }); todo.forEach(n => dist[n] = 1e9); dist[ef.a] = len(cut(ef, from.i, 0)); dist[ef.b] = len(cut(ef, from.i, ef.pts.length - 1));
    while (todo.size) { let u = null; todo.forEach(n => { if (u === null || dist[n] < dist[u]) u = n; }); todo.delete(u); edges.forEach(e => { const v = e.a === u ? e.b : e.b === u ? e.a : null; if (v && dist[u] + e.len < dist[v]) { dist[v] = dist[u] + e.len; prev[v] = { u, e }; } }); }
    const da = dist[et.a] + len(cut(et, 0, to.i)), db = dist[et.b] + len(cut(et, et.pts.length - 1, to.i)), end = da <= db ? et.a : et.b, mid = []; let n = end; while (prev[n]) { const { u, e } = prev[n]; mid.unshift(...(e.a === u ? e.pts : [...e.pts].reverse())); n = u; }
    return [...cut(ef, from.i, n === ef.a ? 0 : ef.pts.length - 1), ...mid, ...cut(et, end === et.a ? 0 : et.pts.length - 1, to.i)];
  }
  let here = nodeAt('start'), path = null, pd = 0, done = null, run = false, phase = 0, time = 0, calm = false, steps = 0;
  const place = (x, y) => { hero.mx = x; hero.my = y; hero.x = x; hero.y = Y(y); hero.s = depthScale(y); hero.u.uFoot.value = y + 3; };
  const TL = timeline(), { tween, after } = TL; place(...here.p); const trail = Array.from({ length: 60 }, () => [hero.mx - 60, hero.my]); momo.x = hero.x - 60; momo.y = hero.y;
  function walkTo(q, cb) { if (path) here = nearest(hero.mx, hero.my); const pts = route(here, q); done = cb; dest = q; if (pts.length < 3 || len(pts) < 6) { path = null; here = q; place(...q.p); const f = done; done = null; f && f(); return; } path = pts; pd = 0; run = false; steps = 0; view.free = 0; view.mode = 'follow'; }
  let dest = null;
  const goPlace = (id, cb) => walkTo(nodeAt(PLACES[id].map.node), cb), standAt = id => { here = nodeAt(id && ORDER.includes(id) ? PLACES[id].map.node : 'start'); path = null; place(...here.p); trail.forEach(t => { t[0] = hero.mx - 50 * hero.s * 1.8; t[1] = hero.my; }); momo.x = hero.x - 90 * hero.s; momo.y = hero.y; };

  // ---- 鏡頭：follow 跟著主角、card 看著某個地點、over 看全景；拖曳可以暫時看四周
  const view = { w: 1, h: 1, vw: PW, vh: PH, seen: 1, x: PW / 2, y: PH / 2, zoom: 1, mode: 'follow', target: null, free: 0, ox: 0, oy: 0, px: 0, py: 0, tx: 0, ty: 0, portrait: false, panel: 0 };
  function layout(w, h, portrait, panel = 0) { Object.assign(view, { w, h, portrait, panel }); const s = Math.max(w / (PW - 30), h / (PH - 26)); view.vw = w / s; view.vh = h / s; }
  function aim() {
    const P = view.portrait, big = P ? 1 : 1.24; let x, y, z;
    if (view.mode === 'card' && view.target) { const [px, py] = PLACES[view.target].map.pin, n = nodeAt(PLACES[view.target].map.node).p; const q = PLACES[view.target].map.zone; z = P ? 1.32 : 1.42; x = (Math.min(Math.max(q[0], 230), 1440) + n[0]) / 2; y = (Math.min(q[1], n[1]) + n[1]) / 2; const cover = P ? view.panel / view.h : Math.min(.26, 150 / view.h); return [x, Y(y) - view.vh / z * (cover / 2 - (P ? .03 : 0)), z]; }
    if (view.mode === 'talk') { z = P ? 1.75 : 1.95; const cover = P ? view.panel / view.h : Math.min(.3, 170 / view.h); return [(hero.x + momo.x) / 2, hero.y + 70 * hero.s - view.vh / z * cover / 2, z]; }
    if (view.mode === 'over') return [PW / 2, PH / 2, 1]; z = big; x = hero.x + hero.dir * (P ? 40 : 90); y = hero.y + 70; return [x + view.ox, y + view.oy, z];
  }
  function track(k) { let [x, y, z] = aim(); view.zoom = lerp(view.zoom, z, k); const hw = view.vw / 2 / view.zoom, hh = view.vh / 2 / view.zoom, m = 6; x = clamp(x, Math.min(hw + m, PW / 2), Math.max(PW - hw - m, PW / 2)); y = clamp(y, (view.mode === 'card' || view.mode === 'talk') && view.portrait ? -view.vh : Math.min(hh + m, PH / 2), Math.max(PH - hh - m, PH / 2)); view.x = lerp(view.x, x, k); view.y = lerp(view.y, y, k); }
  const settle = () => { track(1); };
  const toScreen = (x, y) => [((x - cam.position.x) * cam.zoom / view.vw + .5) * view.w, (.5 - (y - cam.position.y) * cam.zoom / view.vh) * view.h], toWorld = (sx, sy) => [(sx / view.w - .5) * view.vw / cam.zoom + cam.position.x, (.5 - sy / view.h) * view.vh / cam.zoom + cam.position.y];
  function drag(dx, dy) { if (view.mode !== 'follow') { if (view.mode === 'over') return; } const k = view.vw / view.w / view.zoom, [ax, ay] = [hero.x + hero.dir * (view.portrait ? 40 : 90), hero.y + 70], hw = view.vw / 2 / view.zoom, hh = view.vh / 2 / view.zoom; view.free = 6; view.ox = clamp(ax + view.ox - dx * k, hw, PW - hw) - ax; view.oy = clamp(ay + view.oy + dy * k, hh, PH - hh) - ay; }

  // ---- 進度
  // 攤開另一張地圖：換底圖、遮擋、道路與霧色；用不到的底圖先從顯示卡拿掉
  async function setMap(t, look) {
    if (t !== tier) {
      const old = tier; const [w, l] = await Promise.all([load(`map/world${t}.webp`, false), load(`map/layers${t}.png`, false, false)]); l.magFilter = T.LinearFilter; tier = t; ORDER = ORDERS[t]; conf = MAPS[t]; if (old) U.uMap.value.dispose();
      U.uMap.value = w; U.uLay.value = l; [hero, momo, ...Object.values(things)].forEach(o => o.u.uOcc.value = l); floor.material = groundMat(t); mill.visible = t === 1; U.uSky.value.set(...conf.sky); U.uCloud.value.set(...(conf.cloud || [.86, .93, .92])); U.uWater.value.set(...conf.water); U.uZone.value.forEach((z, i) => z.set(...PLACES[ORDER[i]].map.zone));
      Object.values(things).forEach(o => { o.visible = o.want = false; }); graph(); P0.list.length = 0; view.free = view.ox = view.oy = 0; standAt(null);
    }
    U.uFogC.value.set(...look.fog); U.uHue.value.set(...look.hue);
  }
  const state = {}; function setProgress(rescued) { ORDER.forEach((id, i) => { const on = rescued.includes(id); state[id] = on; if (!on) { things[id].visible = false; things[id].want = false; } U.uOpen.value[i] = on ? 1 : 0; U.uWave.value[i] = -1; if (on) showThing(id); }); U.uGold.value = rescued.length === ORDER.length ? 1 : 0; }
  function reveal(id, cb) {                          // 名字帶回來了：霧從這裡散開
    const i = ORDER.indexOf(id), [x, y] = PLACES[id].map.pin, Z = PLACES[id].map.zone; state[id] = true; view.mode = 'card'; view.target = id; showThing(id, true); hero.pose = 4; cheerT = 2.2;
    U.uWave.value[i] = 0; tween(2.2, k => { U.uWave.value[i] = k * 1.9; }, () => { U.uOpen.value[i] = 1; U.uWave.value[i] = -1; cb && cb(); }, 'io');
    for (let k = 0; k < 46; k++) puff(k % 3 ? PETAL : STAR, Z[0] + R(-1, 1) * Z[2] * .8, Y(Z[1]) + R(-1, 1) * Z[3] * .8, { vx: R(-40, 40), vy: R(20, 120), g: -60, size: R(8, 20), rot: R(6), vr: R(-3, 3), life: R(1.2, 3), c: k % 3 ? [1, .80, .84] : CREAM, add: k % 3 ? 0 : 1, wob: 20 });
  }
  function finale() { tween(2.5, k => { U.uGold.value = k; }); view.mode = view.portrait ? 'follow' : 'over'; hero.pose = 4; cheerT = 6; party = 7; }
  const dark = (x, y) => ORDER.some(id => { const [zx, zy, rx, ry] = PLACES[id].map.zone; return !state[id] && Math.hypot((x - zx) / rx, (y - zy) / ry) < 1; });   // 還蓋著霧的地方，燈不會亮
  const greet = () => { momo.show ? momo.show(2, .9) : 0; momo.kick(7); hero.dir = momo.x < hero.x ? -1 : 1; for (let k = 0; k < 8; k++) puff(STAR, momo.x + R(-30, 30) * momo.s, momo.y + momo.z + R(40, 160) * momo.s, { size: R(6, 14), life: R(.4, .8), c: CREAM, add: 1, vy: R(10, 40), vr: 2 }); }, momoAt = () => toScreen(momo.x, momo.y + momo.z + 100 * momo.s);
  let cheerT = 0, party = 0, onStep = () => {}; const clocks = {};

  function update(dt) {
    time += dt; TL.run(dt); [hero, momo, ...Object.values(things)].forEach(o => spring(o, dt)); mU.uRot.value -= dt * .55;
    if (path) {
      const sp = (run ? 580 : 300) * (.35 + hero.s * 1.15) * dt; let left = sp; while (left > 0 && pd < path.length - 1) { const [x, y] = [hero.mx, hero.my], n = path[pd + 1], d = Math.hypot(n[0] - x, n[1] - y); if (d <= left) { place(...n); pd++; left -= d; } else { place(x + (n[0] - x) / d * left, y + (n[1] - y) / d * left); left = 0; } }
      const ahead = path[Math.min(path.length - 1, pd + 5)], ddx = ahead[0] - hero.mx; if (Math.abs(ddx) > 2.5) hero.dir = Math.sign(ddx);
      phase += sp / (hero.s * (run ? 88 : 62)) * Math.PI; const k = Math.floor(phase / Math.PI) % 2; hero.pose = run ? (k ? 2 : 1) : (k ? 0 : 1); hero.z = Math.abs(Math.sin(phase)) * (run ? 26 : 11) * hero.s; hero.u.uWalk.value = 1; hero.u.uPhase.value = phase; hero.leanTo = run ? .06 : .02;
      const st = Math.floor(phase / Math.PI); if (st !== steps) { steps = st; if (!k) { onStep(); puff(STEAM, hero.x - hero.dir * 20 * hero.s, hero.y + 6, { size: 34 * hero.s, grow: 40 * hero.s, life: .45, c: [.97, .92, .80], a: .6, vy: 14, vx: -hero.dir * 20 }); } }
      if (pd >= path.length - 1) { path = null; here = dest; hero.pose = 0; hero.z = 0; hero.u.uWalk.value = 0; hero.leanTo = 0; hero.kick(-2); const f = done; done = null; f && f(); }
    } else if (cheerT > 0) { cheerT -= dt; hero.pose = 4; hero.z = Math.abs(Math.sin(time * 6)) * 40 * hero.s; if (cheerT <= 0) { hero.pose = 0; hero.z = 0; } }
    hero.face1 = lerp(hero.face1, hero.dir, 1 - Math.exp(-dt * 16));
    trail.push([hero.mx, hero.my]); trail.shift(); const lag = trail[34], tx = lag[0] - hero.dir * hero.s * (path ? 60 : 172), ty = lag[1]; momo.mx = lerp(momo.x, tx, 1 - Math.exp(-dt * 5)); momo.x = momo.mx; momo.y = lerp(momo.y, Y(ty) + 6 * hero.s, 1 - Math.exp(-dt * 5)); momo.s = hero.s * .92; momo.z = (46 + Math.sin(time * 1.9) * 12) * momo.s; momo.u.uFoot.value = PH - momo.y + 3; momo.u.uFlip.value = hero.face1 < 0 ? -1 : 1;
    // 會動的小地方：煙囪、茶香、瀑布水花、飄落的花瓣、螢火
    const C = conf, puffs = (k, gap, f) => { clocks[k] = (clocks[k] || 0) - dt; if (clocks[k] < 0) { clocks[k] = gap; f(); } };
    if (C.smoke) puffs('smoke', .13, () => puff(STEAM, C.smoke[0], Y(C.smoke[1]), { vx: R(4, 12), vy: R(26, 38), size: 15, grow: 14, life: 2.4, c: C.smoke[2], a: .8, vr: R(-.5, .5), rot: R(6) }));
    if (C.steam) puffs('steam', .12, () => puff(STEAM, C.steam[0], Y(C.steam[1]), { vy: 26, size: 13, grow: 9, life: 1.7, c: [1, .97, .95], a: .6, wave: .34, ph: 0, rot: R(6) }));
    puffs('foam', .10, () => { const f = C.foam[Math.random() * C.foam.length | 0]; puff(STEAM, R(f[0], f[1]), Y(R(f[2], f[3])), { vx: R(-14, 14), vy: R(4, 22), size: R(10, 20), grow: 14, life: R(.5, 1), c: [.95, 1, 1], a: .55 }); if (C.fountain && Math.random() < .6) puff(DOT, C.fountain[0] + R(-14, 14), Y(C.fountain[1] + R(-7, 7)), { vx: R(-22, 22), vy: R(20, 46), g: -120, size: R(4, 8), life: .6, c: [.86, .96, 1], add: .8 }); });
    if (C.glow.length) puffs('glow', .16, () => { const [x, y, z] = C.glow[Math.random() * C.glow.length | 0]; if (dark(x, y)) return; puff(DOT, x, Y(y), { size: z * R(.9, 1.2), life: 1.5, c: [1, .84, .46], add: 1, a: .34 }); });
    if (C.gem) puffs('gem', .11, () => { const [x, y, z] = C.gem[Math.random() * C.gem.length | 0]; if (dark(x, y)) return; if (Math.random() < .3) puff(DOT, x, Y(y), { size: z * 1.5, life: 1.3, c: C.gemC, add: 1, a: .3 }); else puff(STAR, x + R(-.55, .55) * z, Y(y + R(-.6, .5) * z), { vy: R(4, 16), size: R(5, 13), life: R(.6, 1.4), c: C.gemC, add: 1, vr: R(-2, 2) }); });
    puffs('drift', R(...C.gap) / (party > 0 ? 9 : 1), () => {
      let k = Math.random(), d = C.drift[0]; for (const e of C.drift) { if (k < e[2]) { d = e; break; } k -= e[2]; } const [kind, [x0, x1, y0, y1]] = d, x = R(x0, x1), y = Y(R(y0, y1));
      if (kind === 'petal') puff(PETAL, x, y, { vx: R(-10, 26), vy: R(-34, -18), size: R(8, 15), rot: R(6), vr: R(-2, 2), life: R(3, 6), c: state.tea ? [1, .76, .82] : [.82, .90, .87], wob: 26 });
      else if (kind === 'leaf') puff(LEAF, x, y, { vx: R(-10, 26), vy: R(-30, -16), size: R(8, 14), rot: R(6), vr: R(-2, 2), life: R(3, 5), c: [.94, .66, .38], wob: 24 });
      else if (kind === 'maple') puff(LEAF, x, y, { vx: R(-6, 34), vy: R(-40, -20), size: R(9, 19), rot: R(6), vr: R(-2.4, 2.4), life: R(4, 7), c: [[.93, .50, .24], [.86, .30, .24], [.98, .76, .30]][R(3) | 0], wob: 34 });
      else if (kind === 'twinkle') puff(STAR, x, y, { size: R(8, 24), life: R(.7, 1.6), c: Math.random() < .6 ? CREAM : [.80, .84, 1], add: 1, a: .9, vr: R(-.4, .4) });
      else puff(DOT, x, y, { vx: R(-8, 8), vy: R(4, 14), size: kind === 'mote' ? R(6, 13) : R(8, 16), life: R(2, 4), c: kind === 'mote' && Math.random() < .5 ? [.80, .74, 1] : [1, .90, .55], add: .9, a: .8, wob: 24 });
    });
    if (C.comet) puffs('comet', R(5, 11), () => { const x = R(300, 1300), y = Y(R(10, 60)), v = R(420, 560); let n = 0; const fly = () => { if (n++ > 22) return; puff(STAR, x + v * n * .03, y - v * n * .012, { size: Math.max(5, 26 - n), life: .5, c: CREAM, add: 1 }); puff(DOT, x + v * n * .03, y - v * n * .012, { size: 26 - n * .8, life: .7, c: [.80, .84, 1], add: 1, a: .7 }); after(.03, fly); }; fly(); });
    if (state.lamp && tier === 1 && Math.random() < dt * 3) puff(DOT, 1299, Y(200), { size: R(90, 130), life: 1.6, c: [1, .84, .46], add: 1, a: .35 }); if (party > 0) { party -= dt; if (Math.random() < dt * 14) puff(STAR, view.x + R(-.5, .5) * view.vw, view.y + R(-.4, .5) * view.vh, { size: R(12, 30), life: R(.6, 1.4), c: Math.random() < .5 ? CREAM : GOLD, add: 1, vr: 2 }); }
    P0.step(dt, time); if (view.free > 0) { view.free -= dt; } else { const k = 1 - Math.exp(-dt * 1.6); view.ox = lerp(view.ox, 0, k); view.oy = lerp(view.oy, 0, k); }
    track(1 - Math.exp(-dt * (view.free > 5.5 ? 18 : view.mode === 'follow' ? 3.2 : 2.6))); const kp = 1 - Math.exp(-dt * 3); view.px = lerp(view.px, view.tx, kp); view.py = lerp(view.py, view.ty, kp);
  }
  function render() {
    const v = view, m = calm ? 0 : 5; cam.left = -v.vw / 2; cam.right = v.vw / 2; cam.top = v.vh / 2; cam.bottom = -v.vh / 2; cam.zoom = v.zoom; const hw = v.vw / 2 / v.zoom, hh = v.vh / 2 / v.zoom; cam.position.set(clamp(v.x + v.px * m, Math.min(hw + 2, PW / 2), Math.max(PW - hw - 2, PW / 2)), (v.mode === 'card' || v.mode === 'talk') && v.portrait ? Math.min(v.y + v.py * m, PH - hh - 2) : clamp(v.y + v.py * m, Math.min(hh + 2, PH / 2), Math.max(PH - hh - 2, PH / 2)), 1); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.uTime.value = time;
    for (const o of [hero, momo, ...Object.values(things)]) {
      const u = o.u; o.mesh.visible = o.sh.visible = o.visible; if (!o.visible) continue; u.uTime.value = time + (o === momo ? 5 : 0); u.uPos.value.set(o.x, o.y + o.z - 5 * o.s); u.uScale.value = o.s; u.uSquash.value = o.sq; u.uLean.value = o.lean; u.uRot.value = o.rot;
      if (o === hero) { heroCell(o, o.blink < 0, false); u.uFlip.value = Math.abs(o.face1) < .25 ? .25 * Math.sign(o.face1 || 1) : o.face1; } else u.uFaces.value.x = o === momo && o.blink < 0 ? 0 : o === momo && o.face >= 0 ? o.face : -1;
      const s = o.sh.material.uniforms, l = clamp(1 - o.z / 90); s.uPos.value.set(o.x, o.y + 1); s.uS.value.set(o.shW * o.s * 1.3, o.shW * .24 * o.s); s.uA.value = o.shA * (.45 + .55 * l);
    }
    gl.setScissorTest(false); P0.draw(0, 0, time); gl.clear(); gl.render(scene, cam);
  }
  return { view, hero, momo, layout, settle, update, render, walkTo, goPlace, standAt, nearest, toScreen, toWorld, drag, reveal, finale, setMap, setProgress, greet, momoAt, momoTop: () => toScreen(momo.x, momo.y + momo.z + 205 * momo.s), tween, after, dash: () => { run = true; }, walking: () => !!path, stop: () => { path = null; hero.pose = 0; hero.z = 0; hero.u.uWalk.value = 0; done = null; here = nearest(hero.mx, hero.my); }, at: () => [Math.round(hero.mx), Math.round(hero.my)], look: (x, y) => { view.tx = x; view.ty = y; }, dim: k => U.uDim.value = k, setCalm: c => calm = c, onStep: f => onStep = f, open: () => ORDER.map((id, i) => U.uOpen.value[i]), info: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, parts: P0.list.length }) };
}
