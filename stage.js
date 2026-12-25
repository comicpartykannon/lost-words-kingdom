// 戰鬥舞台：同一座森林，換上不同地點的怪物、地標、光線與天氣。
import { T, PW, PH, Y, lerp, clamp, R, MIST, NOISE, ease, timeline, createWorld, DOT, STAR, WOOL, CRUMB, LEAF, BUBBLE, STEAM, RING, PAGE, RAIN, PETAL, GOLD, CREAM, LILAC, MINT } from './engine.js?v=20261225';
import { PLACES, HERO_FACES } from './content.js?v=20261225';

export const POSE = { idle: 0, walk: 1, run: 2, cast: 3, cheer: 4, hide: 5 };
const NAMES = Object.keys(POSE), TIP = [[.909, .569], [.882, .54], [.90, .59], [.966, .684], [.955, .823], [.886, .37]], ROW = [0, 1, 2, 3, -1, 4];
// 主角共用：依動作換格子，眨眼的位置跟著動作走
export function heroCell(o, blink, hurt) {
  const p = o.pose, u = o.u; u.uCell.value.set(p % 3, 1 - (p / 3 | 0)); const f = HERO_FACES[NAMES[p]]; if (f) u.uRect.value.set(...f);
  u.uFaces.value.x = hurt && p === POSE.hide ? 5 : blink && f ? ROW[p] : -1;
}

export async function createStage(eng) {
  const { gl, load, quad, mat } = eng, W = createWorld(eng), { scene, cam, add, puppet, spring } = W;
  const [depth, poses, poseF, momoT, momoF, fgLT, fgRT, lettersT, yarnT] = await Promise.all([load('depth.png', false), load('hero/poses.webp'), load('hero/faces.webp'), load('momo.webp'), load('momo_faces.webp'), load('fgL1.webp'), load('fgR1.webp'), load('letters.webp'), load('yarn.webp')]);

  // ---- 森林：深度視差、薄荷霧、陽光回來的光環、每個地點的光線
  const v3 = () => ({ value: new T.Vector3(1, 1, 1) });
  const bgU = { uMap: { value: yarnT }, uRay: { value: new T.Vector3(1, .76, .42) }, uDepth: { value: depth }, uPar: { value: new T.Vector2() }, uTime: { value: 0 }, uDawn: { value: 0 }, uWave: { value: -1 }, uCenter: { value: new T.Vector2(.7, .4) }, uDim: { value: 0 }, uChill: v3(), uWarm: v3(), uLamp: { value: new T.Vector3() }, uBow: { value: 0 } };
  add(quad, mat({
    uniforms: bgU, transparent: false, blending: T.NoBlending,
    vertexShader: `varying vec2 vUv; void main(){ vUv=vec2(uv.x,uv.y*1.5-.5); gl_Position=projectionMatrix*viewMatrix*vec4(vUv*vec2(${PW}.,${PH}.),0.,1.); }`,
    fragmentShader: `
    uniform sampler2D uMap,uDepth; uniform vec2 uPar,uCenter; uniform vec3 uChill,uWarm,uLamp,uRay; uniform float uTime,uDawn,uWave,uDim,uBow; varying vec2 vUv;
    ${MIST}${NOISE}
    void main(){
      vec2 uv=vec2(vUv.x,abs(vUv.y)); float d=texture2D(uDepth,uv).r; uv+=uPar*(d-.42);
      float leaf=smoothstep(.62,.95,uv.y)*(smoothstep(.36,.1,uv.x)+smoothstep(.80,.98,uv.x));
      uv+=leaf*vec2(sin(uTime*1.1+uv.y*22.),cos(uTime*.9+uv.x*26.))*.0011;
      vec3 w0=texture2D(uMap,uv).rgb; float fall=smoothstep(.81,.83,uv.x)*smoothstep(.93,.91,uv.x)*smoothstep(.38,.42,uv.y)*smoothstep(.67,.64,uv.y)*smoothstep(.0,.10,w0.b-w0.r);
      uv.y+=fall*(n(vec2(uv.x*190.,uv.y*26.+uTime*3.2))-.5)*.011;
      vec3 c=texture2D(uMap,clamp(uv,.001,.999)).rgb;
      c+=fall*smoothstep(.62,.9,n(vec2(uv.x*240.,uv.y*34.+uTime*4.)))*.16;
      vec2 q=(uv-uCenter)*vec2(1.777,1.); float r=length(q);
      float w=uWave<0.?0.:smoothstep(uWave,uWave-.28,r), dawn=max(uDawn,w);
      float far=smoothstep(.52,.02,d);
      float fog=fbm(vec2(uv.x*3.2-uTime*.030,uv.y*4.2+uTime*.012)), fog2=fbm(vec2(uv.x*2.1+uTime*.045+4.,uv.y*7.));
      vec3 cold=mist(c); cold=mix(cold,vec3(.66,.83,.76),far*(.10+.30*fog)); cold=mix(cold,vec3(.80,.91,.85),smoothstep(.62,.36,uv.y)*smoothstep(.12,.36,uv.y)*fog2*.42); cold*=uChill;
      if(uBow>0.){ vec2 b=(uv-vec2(.50,.30))*vec2(1.777,1.); float t=(length(b)-.52)/.085; if(t>0.&&t<1.){ vec3 h=clamp(abs(fract(vec3(.78,.44,.11)+t*.78)*6.-3.)-1.,0.,1.); c=mix(c,mix(vec3(1.,.97,.90),h,.62),smoothstep(0.,.2,t)*smoothstep(1.,.8,t)*smoothstep(.40,.66,uv.y)*.30*uBow*dawn*(.6+.4*far)); } }
      vec3 warm=c*uWarm; vec2 lq=(uv-uLamp.xy)*vec2(1.777,1.); float glow=exp(-dot(lq,lq)*9.)*uLamp.z; warm+=c*vec3(1.25,.80,.36)*glow*1.12+vec3(.26,.15,.05)*glow; cold+=vec3(.50,.40,.22)*glow*.34*(.85+.15*sin(uTime*3.));
      vec3 col=mix(cold,warm,dawn);
      vec2 s=uv-vec2(.655,1.04); float a=atan(s.x,-s.y); float ray=pow(n(vec2(a*9.+uTime*.05,uTime*.07)),2.)*smoothstep(1.05,.1,length(s*vec2(1.6,1.)));
      col+=mix(vec3(.72,.92,.84)*.10,uRay*.34,dawn)*ray*uWarm*(1.-uLamp.z*.7);
      if(uWave>=0.){ float ring=exp(-pow((r-uWave+.05)/.055,2.))*smoothstep(1.7,.6,uWave); col=mix(col,vec3(1.,.88,.60),ring*.62)+vec3(.20,.13,.04)*ring; }
      vec2 z=vec2(vUv.x,max(vUv.y,0.))-.5; col*=1.-dot(z,z)*.38; col=mix(col,vec3(.20,.15,.25),uDim);
      gl_FragColor=vec4(col,1.);
    }`,
  }), 0);

  const rectV = r => new T.Vector4(...r);
  const blank = yarnT;                                // 關卡素材載入前的佔位
  const monster = puppet(blank, 1, 543, 345, 4, { rows: 4 }), cup = puppet(blank, 0, 270, 240, 4);
  const momo = puppet(momoT, 3, 172, 208, 7, { face: momoF, rect: new T.Vector4((165 + 12) / 345, 1 - (315 - 12) / 417, (305 + 12) / 345, 1 - (205 - 12) / 417), rows: 3 });
  const witch = puppet(poses, 2, 352, 361.6, 9, { face: poseF, rows: 6, grid: [3, 2] }), yarn = puppet(yarnT, 0, 120, 120, 8);
  Object.assign(witch, { pose: 0, poseT: 0, hurt: false, shW: 130, strike(p, t = .4, hurt = false) { if (this.pose !== POSE[p]) this.sqv -= 1.2; this.pose = POSE[p]; this.poseT = t; this.hurt = hurt; } });
  monster.par = .75; cup.par = .75; momo.par = 1.05; witch.par = 1.1; yarn.par = .95; cup.visible = yarn.visible = false; momo.shA = .3; momo.shW = 60; yarn.shW = 52; cup.shW = 120;
  const MF = { blink: 0, hurt: 1, mad: 2, soft: 3 }, OF = { blink: 0, eat: 1, wow: 2 };

  // ---- 地標（中景）與前景花草：跟森林一起褪色、一起恢復
  const card = (tex, w, h, order, sway) => add(quad, mat({
    uniforms: { uMap: { value: tex }, uPos: { value: new T.Vector2() }, uSize: { value: new T.Vector2(w, h) }, uScale: { value: 1 }, uTime: { value: 0 }, uDawn: { value: 0 }, uChill: bgU.uChill, uWarm: bgU.uWarm, uLit: { value: 0 }, uFog: { value: 0 } },
    vertexShader: `uniform vec2 uPos,uSize; uniform float uScale,uTime; varying vec2 vUv; void main(){ vUv=uv; vec2 p=uv*uSize; p.x+=sin(uTime*.9+uPos.x)*${sway}.*uv.y*uv.y; gl_Position=projectionMatrix*viewMatrix*vec4(p*uScale+uPos,0.,1.); }`,
    fragmentShader: `uniform sampler2D uMap; uniform vec3 uChill,uWarm; uniform float uDawn,uLit,uFog; varying vec2 vUv; ${MIST} void main(){ vec4 c=texture2D(uMap,vUv); if(c.a<.004) discard; vec3 k=c.rgb/c.a; float hot=smoothstep(.66,.92,k.r)*smoothstep(.20,.42,k.r-k.b)*uLit*smoothstep(.45,.6,vUv.y); vec3 m=mix(mist(k),vec3(.70,.85,.78),uFog)*uChill*.95; float ly=dot(k,vec3(.3,.59,.11)); vec3 sun=mix(k,vec3(ly)*vec3(1.12,.92,.68),uFog*.9)*mix(vec3(1.),vec3(1.06,.90,.70),uFog*2.2); k=mix(m,sun*uWarm,uDawn)+k*vec3(1.,.8,.45)*hot*(.45+.4*uDawn); gl_FragColor=vec4(k*c.a,c.a); }`,
  }), order);
  const fL = card(fgLT, 345, 421, 20, 7), fR = card(fgRT, 362, 341, 20, 7), prop = card(blank, 400, 248, 1, 0); prop.visible = false; prop.material.uniforms.uFog.value = .34;

  const propSh = W.shadow(1); propSh.renderOrder = .5;
  const P0 = W.particles(14, 420, () => view.portrait ? .66 : 1), parts = P0.list, puff = P0.puff;   // 直式鏡頭較近，特效等比縮小
  const cookies = Array.from({ length: 18 }, () => W.tile(lettersT, 7, 4, 12)), gift = W.tile(blank, 5, 2, 13);
  function cookie(ch) { const c = cookies.find(c => !c.busy); if (!c) return null; c.pick(ch.charCodeAt(0) - 65); c.busy = true; return c; }
  const free = c => { c.busy = c.m.visible = false; };

  // ---- 換關卡
  let place = null, art = null, light = null, weather = 'leaf', float = 0, tone = [1, 1, 1];
  const loadPlace = id => { const { cast, art: a, tier: t } = PLACES[id]; return Promise.all([load(`${cast}/monster${t > 1 ? t : ''}.webp`), load(cast + '/faces.webp'), load(cast + '/item.webp'), load(id + '/icons.webp'), a.prop ? load(id + '/prop.webp') : null, load(`forest${t}.webp`, false), load(`fgL${t}.webp`), load(`fgR${t}.webp`)]); };
  async function setPlace(id, look) {                 // look：這一級的霧色與光線
    const [m, f, i, ic, pr, bg, gl_, gr_] = await loadPlace(id), P = PLACES[id], a = P.art; place = id; art = a; light = P.light; weather = P.weather; float = P.float || 0; tone = look.tone; if (bgU.uMap.value !== bg && bgU.uMap.value !== yarnT) bgU.uMap.value.dispose(); bgU.uMap.value = bg; fL.material.uniforms.uMap.value = gl_; fR.material.uniforms.uMap.value = gr_; bgU.uRay.value.set(...look.ray);
    const u = monster.u; u.uMap.value = m; u.uFace.value = f; u.uRect.value.copy(rectV(a.face)); u.uSize.value.set(...a.size); [monster.w, monster.h] = a.size; monster.shW = Math.min(a.size[0] * .42, 190);
    u.uEL.value.set(...a.earL); u.uER.value.set(...a.earR); u.uPL.value.set(...a.pivL); u.uPR.value.set(...a.pivR); u.uTop.value.set(...a.top); u.uTail.value.set(...a.tail);
    cup.u.uMap.value = i; cup.u.uSize.value.set(...a.item); [cup.w, cup.h] = a.item; cup.shW = a.item[0] * .42; gift.u.uMap.value = ic; yarn.u.uTint.value.set(...a.ball);
    prop.visible = !!pr; if (pr) { prop.material.uniforms.uMap.value = pr; prop.material.uniforms.uSize.value.set(...a.prop); prop.material.uniforms.uLit.value = P.light.lamp >= 1 ? 1 : 0; }
    bgU.uChill.value.set(...light.chill.map((v, i) => v * look.chill[i])); bgU.uWarm.value.set(...light.warm); bgU.uBow.value = light.bow; layout.again && layout.again();
  }

  // ---- 鏡頭與版面
  const view = { w: 1, h: 1, vw: PW, vh: PH, vs: PH, cx: PW / 2, cy: PH / 2, zoom: 1, zoomTo: 1, fx: 0, fy: 0, fxTo: 0, fyTo: 0, lift: 0, liftTo: 0, shake: 0, open: 0, openTo: 0, px: 0, py: 0, tx: 0, ty: 0, portrait: false };
  let calm = false; const spot = {};
  function layout(w, full, portrait, h, inset = 0) {  // h = 面板上方看得到的高度
    layout.again = () => layout(w, full, portrait, h, inset); Object.assign(view, { w, h: full, seen: h, portrait }); const tall = Math.min(1, 362 / monster.h);
    if (portrait) {
      const k = clamp(w / h / .737, 1, 1.35), clear = (167 + (monster.h * .66 * tall + 6) * k) / Math.max(.3, 1 - inset / h);     // 怪物頭頂要低於單字牌
      const vh = clamp(Math.max(545 * k * h / w, clear), 600, 815), vw = Math.min(vh * w / h, PW - 60), bottom = Y(822), left = clamp(1172 - vw / 2, 30, PW - vw - 30);
      view.vw = vw; view.vs = vh; view.vh = vw * full / w; view.cx = left + vw / 2; view.cy = bottom + vh / 2;
      Object.assign(spot, { witch: [view.cx - vw * .285, Y(772), .61 * k], momo: [view.cx - vw * .02, Y(748), .52 * k], monster: [view.cx + vw * .165, Y(655), .66 * k * tall], cup: [view.cx + vw * .06, Y(676), 1.02 * k], fL: [left - 70, Y(850), .62], fR: [left + vw + 40, Y(850), .6], prop: [view.cx - vw * .25, Y(566), .78 * k] });
      if (vw > 800) { spot.witch[0] = view.cx - 250; spot.momo[0] = view.cx - 30; spot.monster[0] = view.cx + 190; }
    } else {
      const s = Math.max(w / (PW * .965), h / (PH * .965)), vw = w / s, vh = h / s;
      view.vw = vw; view.vh = view.vs = vh; view.cx = PW / 2; view.cy = clamp(Y(495), vh / 2 + 14, PH - vh / 2 - 14);
      const low = vh < 800 ? (view.cy - vh / 2) + inset / s + 26 : 0, wy = Math.max(Y(719), low), my = Math.max(Y(662), low + 48), k = vh < 800 ? .86 : 1, e = Math.min(1, vw / 1500);
      Object.assign(spot, { witch: [PW / 2 + (430 - PW / 2) * e, wy, k * .96], momo: [PW / 2 + (232 - PW / 2) * e, wy + 85 * k, k * .96], monster: [PW / 2 + (1160 - PW / 2) * e, my, k * tall], cup: [PW / 2 + 110 * e, my + 6, 1.18 * k], fL: [view.cx - vw / 2 - 74, view.cy - vh / 2 - 34, 1.1], fR: [view.cx + vw / 2 + 74, view.cy - vh / 2 - 34, 1.1], prop: [PW / 2 - 66 * e, Y(574), 1.06] });
    }
    for (const [o, k] of [[witch, 'witch'], [momo, 'momo'], [monster, 'monster'], [cup, 'cup']]) { o.x = spot[k][0]; o.y = o.y0 = spot[k][1]; o.s = o.s0 = spot[k][2]; }
    for (const [o, k] of [[fL, 'fL'], [fR, 'fR'], [prop, 'prop']]) o.material.uniforms.uScale.value = spot[k][2]; bgU.uCenter.value.set(monster.x / PW, (monster.y + 140) / PH);
  }
  const toScreen = (x, y) => [((x - cam.position.x) * cam.zoom / view.vw + .5) * view.w, (.5 - (y - cam.position.y) * cam.zoom / view.vh) * view.h];
  const toWorld = (sx, sy) => [(sx / view.w - .5) * view.vw / cam.zoom + cam.position.x, (.5 - sy / view.h) * view.vh / cam.zoom + cam.position.y];
  const wand = () => { const [u, v] = TIP[witch.pose], s = witch.s; return [witch.x + ((u - .5) * witch.w + witch.lean * v * witch.h) * s, witch.y + witch.z + (v * witch.h - 6) * s]; };
  const heart = () => [monster.x + (art ? art.heart[0] : 0) * monster.w * monster.s, monster.y + monster.z + (art ? art.heart[1] : .5) * monster.h * monster.s];

  let time = 0; const TL = timeline(), { tween, after } = TL;

  // ---- 演出
  const mode = { charge: 0, steam: 1, dawn: 0, bubble: 0, idle: true };
  function cast(ch, combo, hit) {
    witch.strike('cast', .42); witch.act = 1; witch.kick(-1.2, .5); const [x0, y0] = wand(), [x1, y1] = heart(), c = cookie(ch), S = 74 * Math.max(witch.s, .8), dur = Math.max(.17, .27 - combo * .008), arc = R(40, 95) * (view.portrait ? .6 : 1);
    puff(STAR, x0, y0, { size: 110, life: .22, c: GOLD, add: 1, vr: 3 }); puff(DOT, x0, y0, { size: 170, life: .2, c: GOLD, add: 1, a: .8 });
    let lx = x0, ly = y0;
    tween(dur, k => {
      const x = lerp(x0, x1, k), y = lerp(y0, y1, k) + Math.sin(k * Math.PI) * arc;
      if (c) { c.u.uPos.value.set(x, y); const s = S * (.5 + .6 * Math.min(1, k * 3)); c.u.uS.value.set(s, s); c.u.uRot.value = -k * 5; c.u.uGlow.value = .7; }
      for (let i = 0; i < 2; i++) puff(DOT, lerp(lx, x, R()) + R(-5, 5), lerp(ly, y, R()) + R(-5, 5), { size: R(14, 34), grow: -40, life: R(.18, .38), c: GOLD, add: .8, a: .6, vx: R(-20, 20), vy: R(-20, 20) });
      if (Math.random() < .3) puff(STAR, x, y, { size: R(12, 24), life: .4, c: CREAM, add: 1, vy: -30, vr: 4 }); lx = x; ly = y;
    }, () => { if (c) free(c); struck(x1, y1, combo); hit && hit(); }, 'lin');
  }
  function struck(x, y, combo) {
    const p = Math.min(1, .45 + combo * .05), s = monster.s; monster.kick(-5.2 * p, .9 * p, 7 * p); monster.flash = .9; monster.show(MF.hurt, .26); view.shake = Math.max(view.shake, calm ? 0 : 3 + 5 * p);
    puff(STAR, x, y, { size: 150 + 110 * p, life: .2, c: CREAM, add: 1, rot: R(1) }); puff(DOT, x, y, { size: 260 * p + 90, life: .22, c: GOLD, add: 1, a: .9 }); puff(RING, x, y, { size: 60, grow: 900, life: .24, c: CREAM, add: .8, a: .8 });
    for (let i = 0; i < 5 + 7 * p; i++) { const a = R(6.28), v = R(150, 420) * s; puff(CRUMB, x, y, { vx: Math.cos(a) * v, vy: Math.sin(a) * v + 90, g: -900, size: R(8, 18), rot: R(6), vr: R(-9, 9), life: R(.35, .6), c: [1, .76, .42] }); }
    for (let i = 0; i < 3 + 4 * p; i++) wool(x + R(-60, 60) * s, y + R(-40, 60) * s, 1);
  }
  const wool = (x, y, f = 1) => { const a = R(6.28); puff(WOOL, x, y, { vx: Math.cos(a) * R(60, 220) * f, vy: R(40, 230) * f, g: -210, drag: 1.6, size: R(24, 54), rot: R(6), vr: R(-3, 3), life: R(.8, 1.7), c: monster.cold > .4 ? [.86, .93, .88] : [1, .95, .86], wob: R(10, 30) }); };
  function bounce(ch, sx, sy) {                      // 打錯：餅乾彈開，墨墨接住吃掉
    const c = cookie(ch), [x0, y0] = sx === undefined ? wand() : toWorld(sx, sy), mx = momo.x + 22 * momo.s, my = momo.y + momo.z + 72 * momo.s;
    witch.kick(1, -.4);
    tween(.42, k => { if (!c) return; const x = lerp(x0, mx, k), y = lerp(y0, my, k) + Math.sin(k * Math.PI) * 110 * momo.s; c.u.uPos.value.set(x, y); const s = 74 * momo.s * (1 - k * .55); c.u.uS.value.set(s, s); c.u.uRot.value = k * 7; if (k > .55) momo.show(OF.eat, .55); }, () => {
      if (c) free(c); momo.kick(6, .3); for (let i = 0; i < 7; i++) puff(CRUMB, mx, my, { vx: R(-150, 150), vy: R(60, 220), g: -900, size: R(6, 13), rot: R(6), vr: R(-8, 8), life: .5, c: [1, .76, .42] });
    }, 'lin');
  }
  function burp() {                                  // 吃飽了：墨水泡泡包住怪物
    momo.show(OF.eat, .7); momo.kick(8); const x0 = momo.x + 30 * momo.s, y0 = momo.y + momo.z + 80 * momo.s, x1 = monster.x + (art.heart[0] * .6) * monster.w * monster.s, y1 = monster.y + monster.h * .5 * monster.s, size = Math.max(monster.w * .92, monster.h * 1.16) * monster.s;
    for (let i = 0; i < 9; i++) puff(BUBBLE, x0, y0, { vx: R(60, 260), vy: R(20, 200), drag: 1.2, size: R(14, 40), life: R(.7, 1.3), c: LILAC, wob: 20 });
    const b = puff(BUBBLE, x0, y0, { size: 30, life: 9.2, c: LILAC, a: .85, pin: true }); tween(.8, k => { b.x = lerp(x0, x1, k); b.y = lerp(y0, y1, k) + Math.sin(k * 3.14) * 90; b.size = lerp(30, size, k); }, null, 'io'); mode.bubble = 9;
  }
  function giveWord(i) {                             // 拼完主題單字：那樣東西真的出現，飛過去送給牠
    witch.strike('cheer', 1.0); witch.kick(-3, .3); const [x0, y0] = wand(), [x1, y1] = heart(), g = gift.pick(i), big = 230 * Math.max(.7, witch.s), top = y0 + 62 * witch.s; tween(.4, k => { witch.z = Math.sin(k * Math.PI) * 44 * witch.s; }, () => { witch.z = 0; }, 'lin');
    for (let k = 0; k < 12; k++) puff(STAR, x0 + R(-70, 70), top + R(-60, 60), { size: R(14, 40), life: R(.4, .9), c: CREAM, add: 1, vy: R(20, 80), vr: 2 });
    tween(.34, k => { g.u.uPos.value.set(x0, lerp(y0, top, k)); const s = big * k; g.u.uS.value.set(s, s); g.u.uRot.value = (1 - k) * -.8; }, () => tween(.42, k => {
      const x = lerp(x0, x1, k), y = lerp(top, y1 + 20, k) + Math.sin(k * Math.PI) * 120 * witch.s, s = big * (1 - k * .25); g.u.uPos.value.set(x, y); g.u.uS.value.set(s, s); g.u.uRot.value = Math.sin(k * 6) * .2; if (Math.random() < .7) puff(DOT, x, y, { size: R(20, 46), grow: -40, life: .4, c: CREAM, add: .9, a: .7 });
    }, () => {
      monster.show(MF.soft, 1.3); monster.kick(-6, .3, 9); puff(RING, x1, y1, { size: 70, grow: 1100, life: .35, c: CREAM, add: .7, a: .7 }); for (let k = 0; k < 12; k++) puff(STAR, x1 + R(-120, 120) * monster.s, y1 + R(-70, 90) * monster.s, { size: R(16, 40), life: R(.5, 1.1), c: k % 3 ? CREAM : GOLD, add: 1, vy: R(30, 100), vr: 2 }); for (let k = 0; k < 6; k++) wool(x1 + R(-120, 120) * monster.s, y1 + R(-50, 70) * monster.s, 1);
      tween(.22, k => { const s = big * .75 * (1 - k); g.u.uS.value.set(s, s); }, () => { g.m.visible = false; }, 'in');
    }, 'io', .22), 'back');
  }
  function layer(p) {                                // 喚回三分之一的名字
    const [x, y] = heart(); monster.kick(-7, 0, 10); monster.show(MF.soft, 1.7); view.shake = calm ? 0 : 7; const rw = monster.w * .36; for (let i = 0; i < 26; i++) wool(x + R(-rw, rw) * monster.s, y + R(-90, 110) * monster.s, 1.5);
    for (let i = 0; i < 18; i++) puff(STAR, x + R(-rw, rw) * monster.s, y + R(-90, 140) * monster.s, { size: R(14, 40), life: R(.5, 1.2), c: CREAM, add: 1, vy: R(20, 90), vr: 2 });
    puff(RING, x, y, { size: 90, grow: 1500, life: .5, c: MINT, add: .7, a: .7 }); const d0 = mode.dawn, c0 = monster.cold; tween(1.3, k => { mode.dawn = lerp(d0, p * .62, k); monster.cold = lerp(c0, .72 * (1 - p), k); }, null, 'io');
  }
  function enter() {
    monster.visible = true; monster.alpha = 1; const s = monster.s0; monster.z = 520; monster.show(MF.blink, .7); let n = 0;
    const drop = (h, d, next) => tween(d, k => { monster.z = h * (1 - k * k); }, () => { monster.kick(-9 / (n + 1), 0, 9); view.shake = calm ? 0 : 8 / (n + 1); dust(monster.x, monster.y, 10); n++; next && next(); }, 'lin');
    drop(520 * s, .42, () => tween(.2, k => { monster.z = 60 * s * (1 - (1 - k) ** 2); }, () => drop(60 * s, .2), 'lin'));
  }
  const dust = (x, y, n) => { for (let i = 0; i < n; i++) puff(STEAM, x + R(-120, 120) * monster.s, y + R(4, 16), { vx: R(-150, 150), vy: R(10, 60), drag: 2.4, size: R(50, 100), grow: 60, life: R(.4, .8), c: [.92, .9, .82], a: .55 }); };

  // 攻擊：球的位置就是剩餘時間。way=over 在地上滾，要跳過；way=under 從空中飛來，要蹲下
  let way = 'over';
  function throwYarn(w) { way = w; monster.show(MF.mad, 99); monster.kick(8, -.6, -5); after(.28, () => { monster.kick(-9, 1.1, 9); yarn.visible = true; yarn.alpha = 1; yarn.x = monster.x - Math.min(170, monster.w * .42) * monster.s; yarn.s = 1.05 * Math.max(.72, monster.s); yarn.from = yarn.x; yarn.z = 0; }); }
  function rollYarn(k) {
    if (!yarn.visible) return; const a = yarn.from, b = witch.x + (way === 'under' ? 150 : 105) * witch.s, x = lerp(a, b, k); yarn.x = x; yarn.y = lerp(monster.y - 14, witch.y - 6, k); yarn.rot = (a - x) / (58 * yarn.s) * -1;
    yarn.z = way === 'under' ? (188 * witch.s) * Math.min(1, k * 5) + Math.sin(time * 5) * 9 * yarn.s : Math.abs(Math.sin(k * 15)) * 34 * (1 - k * .5) * yarn.s; if (way === 'under' && Math.random() < .3) puff(DOT, yarn.x + 30 * yarn.s, yarn.y + yarn.z + 60 * yarn.s, { size: R(16, 40), life: .5, c: CREAM, add: .8, a: .5, vx: 40 });
  }
  function hop(done) {
    const x0 = yarn.x, y0 = yarn.y, z0 = yarn.z; witch.act = .8; after(.35, () => { monster.show(MF.hurt, 1.1); monster.kick(3, -.5, 6); });
    if (way === 'under') {
      witch.strike('hide', .95); witch.kick(-4); tween(.7, k => { yarn.x = lerp(x0, x0 - 760, k); yarn.y = y0; yarn.z = z0 + 26 * k; yarn.rot = k * 13; }, () => { yarn.visible = false; }, 'lin', .05); after(.95, () => { witch.strike('cheer', .8); witch.kick(-5); tween(.4, k => { witch.z = Math.sin(k * Math.PI) * 50 * witch.s; }, () => { witch.z = 0; done && done(); }, 'lin'); }); return;
    }
    witch.kick(-6); witch.strike('cheer', 1.3); const h = 200 * witch.s;
    tween(.62, k => { witch.z = Math.sin(k * Math.PI) * h; witch.rot = Math.sin(k * Math.PI) * -.10; }, () => { witch.z = witch.rot = 0; witch.kick(-8); dust(witch.x, witch.y, 6); done && done(); }, 'lin');
    tween(.75, k => { yarn.x = lerp(x0, x0 - 760, k); yarn.y = y0; yarn.z = Math.abs(Math.sin(k * 9)) * 26; yarn.rot = k * 13; }, () => { yarn.visible = false; }, 'lin', .06);
    for (let i = 0; i < 10; i++) puff(STAR, witch.x + R(-60, 60), witch.y + R(0, 80), { size: R(14, 34), life: R(.4, .8), c: CREAM, add: 1, vy: R(90, 260), vr: 3 });
  }
  function bonk(hurt) {
    const x0 = yarn.x, y0 = yarn.y, z0 = yarn.z, t = yarn.u.uTint.value; witch.strike('hide', .95, true); witch.kick(-7, -1.7); view.shake = calm ? 0 : hurt ? 12 : 5; if (hurt) witch.flash = .8; monster.show(-1, 0);
    puff(STAR, x0, y0 + z0 + 60, { size: 170, life: .2, c: CREAM, add: 1 }); for (let i = 0; i < 8; i++) puff(WOOL, x0, y0 + z0 + 50, { vx: R(-160, 200), vy: R(60, 260), g: -300, drag: 1, size: R(18, 36), life: R(.6, 1.1), c: [.7 * t.x, .62 * t.y, .88 * t.z], rot: R(6), vr: R(-4, 4) });
    tween(.8, k => { yarn.x = lerp(x0, x0 + 260, k); yarn.y = y0; yarn.z = z0 * (1 - k) + Math.sin(k * 3.14) * 170; yarn.rot = -k * 9; yarn.alpha = 1 - clamp(k * 2 - 1); }, () => { yarn.visible = false; }, 'lin');
  }
  // 變身：字母繞著牠轉，絨毛散開，名字回來，天色也回來
  function transform(word, cb, slotPos) {
    mode.steam = 0; mode.idle = false; monster.show(MF.soft, 99); const [hx, hy] = heart(), P = view.portrait;
    view.zoomTo = P ? Math.max(1.3, view.vh / (PH - 34)) : 1.32; view.fxTo = (monster.x - view.cx) * (P ? .9 : .72); view.fyTo = (monster.y + 150 * monster.s - view.cy) * .5; view.openTo = 1;
    const ring = [...word].map((ch, i) => { const c = cookie(ch), a = slotPos ? toWorld(...slotPos[i]) : [hx, hy + 300]; return { c, x: a[0], y: a[1], i }; }), n = ring.length, rad = Math.max(235, monster.w * .5) * monster.s, rw = monster.w * .35;
    cb.gather && cb.gather();
    tween(2.3, k => {
      const join = clamp(k * 2.6), shut = ease.in(clamp((k - .72) / .28));
      for (const o of ring) if (o.c) { const a = o.i / n * 6.283 + k * k * 15 + 1.2, r = rad * (1 - shut), z = Math.sin(a), e = ease.io(clamp(join * 1.5 - o.i * .08)), x = lerp(o.x, hx + Math.cos(a) * r, e), y = lerp(o.y, hy + z * -r * .30 + 26, e), s = 84 * Math.max(.72, monster.s) * (1 - z * .22 * e) * (1 - shut * .7); o.c.u.uPos.value.set(x, y); o.c.u.uS.value.set(s, s); o.c.u.uGlow.value = .1 + k * .45; o.c.m.renderOrder = z > 0 && e > .5 ? 3 : 12; if (Math.random() < .5) puff(DOT, x, y, { size: R(14, 34), grow: -30, life: .45, c: GOLD, add: 1 }); }
      witch.strike('cast', .2); monster.shake = k * 5; monster.glow = ease.in(k) * .97; monster.ear += .02 * Math.sin(k * 60); monster.s = monster.s0 * (1 - .12 * k + Math.sin(k * 40) * .012 * k);
      if (Math.random() < .25 + k * .6) wool(hx + R(-rw, rw) * monster.s, hy + R(-90, 110) * monster.s, .7 + k);
      if (k > .4) puff(DOT, hx + R(-260, 260) * k, hy + R(-150, 170) * k, { size: R(10, 26), life: .35, c: CREAM, add: 1, a: k });
    }, () => {
      ring.forEach(o => { if (o.c) { o.c.m.renderOrder = 12; free(o.c); } }); monster.visible = false; monster.shake = monster.glow = 0; monster.s = monster.s0; cb.bloom && cb.bloom();
      puff(DOT, hx, hy, { size: 1050, life: .42, c: [1, .90, .66], add: .8, a: .85 }); puff(DOT, hx, hy, { size: 520, life: .3, c: CREAM, add: 1 }); puff(RING, hx, hy, { size: 120, grow: 2300, life: .5, c: GOLD, add: .6, a: .55 }); view.shake = calm ? 0 : 13;
      for (let i = 0; i < 74; i++) { const a = R(6.28), v = R(120, 660); puff(WOOL, hx + Math.cos(a) * 60, hy + Math.sin(a) * 50, { vx: Math.cos(a) * v, vy: Math.sin(a) * v * .8 + 120, g: -170, drag: 1.7, size: R(26, 74), rot: R(6), vr: R(-3, 3), life: R(1.4, 3.2), c: [1, .95, .86], wob: R(14, 40) }); }
      for (let i = 0; i < 40; i++) { const a = R(6.28), v = R(80, 540); puff(STAR, hx, hy, { vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.6, size: R(14, 44), life: R(.6, 1.8), c: i % 3 ? CREAM : GOLD, add: 1, vr: R(-4, 4) }); }
      bgU.uWave.value = 0; tween(2.4, k => { bgU.uWave.value = k * 2.1; }, () => { bgU.uWave.value = -1; }, 'io'); const d0 = mode.dawn; tween(2.0, k => { mode.dawn = lerp(d0, 1, k); }, null, 'in');
      cup.visible = true; cup.x = monster.x; cup.y = monster.y + 8; cup.s = cup.s0; cup.glow = 1; const H = 330 * cup.s; let b = 0;
      const fall = (h, d, next) => tween(d, k => { cup.z = h * (1 - k * k); }, () => { cup.kick(-8 / (b + 1)); dust(cup.x, cup.y, 6); cb.land && cb.land(b); b++; next && next(); }, 'lin'), up = (h, d, next) => tween(d, k => { cup.z = h * (1 - (1 - k) ** 2); }, next, 'lin');
      cup.z = H; tween(1.1, k => { cup.glow = 1 - k; cup.rot = Math.sin(k * 5) * .16 * (1 - k); }, null, 'lin'); tween(.5, k => { cup.z = H + 24 * Math.sin(k * 3.14); }, () => fall(H, .34, () => up(H * .24, .19, () => fall(H * .24, .19, () => up(H * .06, .1, () => fall(H * .06, .1, () => { cup.z = 0; momo.show(OF.eat, 2.4); cb.done && cb.done(); dance(3); }))))), 'lin');
    }, 'lin');
  }
  function dance(n) { if (n <= 0) return; witch.strike('cheer', .7); witch.kick(-3); tween(.46, k => { witch.z = Math.sin(k * Math.PI) * 54 * witch.s; }, () => { witch.z = 0; witch.kick(-4); after(.16, () => dance(n - 1)); }, 'lin'); }
  function showcase() {                              // 結算時把物品移到鏡頭中間偏上，讓出卡片的位置
    const P = view.portrait, x0 = cup.x, x1 = spot.cup[0]; tween(.9, k => { cup.x = lerp(x0, x1, k); }, null, 'io'); after(2.4, () => dance(2));
    view.openTo = 0; momo.show(OF.eat, 1.6); view.zoomTo = P ? 1.1 : 1.16; view.fxTo = (x1 - view.cx) * .55; view.fyTo = (cup.y + 120 - view.cy) * (P ? .3 : .25); view.liftTo = P ? 0 : -40;
  }
  function reset(dawn = 0, cold = .72) {
    TL.clear(); gift.m.visible = false; parts.length = 0; cookies.forEach(c => { free(c); c.m.renderOrder = 12; }); Object.assign(mode, { charge: 0, steam: 1, dawn, bubble: 0, idle: true }); bgU.uWave.value = -1; Object.assign(witch, { pose: 0, poseT: 0, hurt: false });
    for (const [o, k] of [[monster, 'monster'], [witch, 'witch'], [momo, 'momo'], [cup, 'cup']]) Object.assign(o, { z: 0, rot: 0, sq: 1, sqv: 0, lean: 0, leanv: 0, act: 0, ear: 0, earv: 0, flash: 0, glow: 0, shake: 0, face: -1, hold: 0, x: spot[k][0], s: o.s0 });
    monster.visible = true; monster.cold = cold; cup.visible = yarn.visible = false; view.zoomTo = 1; view.fxTo = view.fyTo = view.liftTo = view.openTo = 0;
  }
  const settle = () => Object.assign(view, { zoom: view.zoomTo, fx: view.fxTo, fy: view.fyTo, lift: view.liftTo, open: view.openTo });

  // ---- 每一幀
  let leafT = 0, steamT = 0, moteT = 0, steamN = 0, rainT = 0;
  function update(dt) {
    time += dt; TL.run(dt); [monster, witch, momo, cup, yarn].forEach(o => spring(o, dt)); yarn.sq = 1; mode.bubble = Math.max(0, mode.bubble - dt);
    witch.poseT -= dt; if (witch.poseT <= 0 && witch.pose !== 0) { witch.pose = 0; witch.hurt = false; witch.sqv -= .8; }
    momo.z = 14 * momo.s + Math.sin(time * 1.7) * 9 * momo.s;
    const c = mode.charge, d = mode.dawn; if (mode.idle && monster.visible) { monster.leanTo = -.05 * c; monster.shake = c > .72 ? (c - .72) * 9 : 0; if (c > .72 && monster.hold <= 0) monster.show(MF.mad, .1); }
    // 蒸氣：茶杯一直冒；其他怪物在蓄力時才氣得冒煙
    steamT -= dt; const src = cup.visible ? cup : monster.visible ? monster : null, taps = !art ? [] : src === cup ? (art.itemSteam ? [art.itemSteam] : []) : art.steam.length ? art.steam : c > .45 ? [[art.heart[0] * monster.w, monster.h * .93]] : [];
    if (steamT < 0 && src && taps.length && (mode.steam || src === cup)) { steamT = lerp(.052, .03, c); const s = src.s, n = steamN++ % taps.length, t = taps[n], q = view.portrait ? 1 / .66 : 1; puff(STEAM, src.x + t[0] * s, src.y + src.z + t[1] * s * src.sq, { vy: (n ? 62 : 84) * s * q * (1 + c), size: 31 * s * q, grow: 24 * s * q, life: n ? 1.05 : 1.6, c: c > .72 ? [1, .84, .80] : [1, .985, .95], a: .6, wave: s, ph: n ? 2 : 0, vr: R(-.6, .6), rot: R(6) }); }
    // 天氣
    const X = (a, b) => view.cx + R(a, b) * view.vw, top = view.cy + view.vs * .56; moteT -= dt; leafT -= dt;
    if (moteT < 0) { const fly = weather === 'firefly' || weather === 'star'; moteT = fly ? .10 : .16; puff(DOT, X(-.55, .55), view.cy + R(-.4, .5) * view.vs, { vx: R(-12, 12), vy: R(4, 22), size: fly ? R(9, 26) : R(5, 13), life: R(2, 4.5), c: fly ? [1, .88, .46] : d > .7 ? [1, .86, .52] : [.86, .98, .92], add: .9, a: .55 + d * .35, wob: fly ? 46 : 20 }); }
    if (leafT < 0) { const [k, gap, col] = weather === 'autumn' ? [LEAF, [.35, .9], [[.93, .56, .28], [.88, .42, .30], [.95, .74, .34]]] : weather === 'page' ? [PAGE, [.9, 1.9], [[1, .96, .88]]] : weather === 'star' ? [STAR, [.35, .8], [[1, .95, .78], [.84, .84, 1]]] : [LEAF, [1.4, 3.4], [[.86, .66, .26]]], q = col[R(col.length) | 0]; leafT = R(...gap); const m = d < .5 && weather !== 'page' && weather !== 'star'; puff(k, X(-.5, .55), top, { vx: R(-40, 12), vy: R(-68, -40), size: k === PAGE ? R(34, 58) : R(16, 32), rot: R(6), vr: R(-1.4, 1.4), life: 9, c: m ? [.52 + q[0] * .1, .70, .60] : q, wob: 46, a: k === PAGE ? .85 : 1, add: k === STAR ? 1 : 0 }); }
    if (weather === 'rain' && d < .8) { rainT -= dt; while (rainT < 0) { rainT += .022 / (1.05 - d); puff(RAIN, X(-.6, .7), top + R(0, 60), { vx: -110, vy: -980, size: R(38, 74), rot: -.11, life: .95, c: [.78, .90, .98], a: .55 * (1 - d) + .1 }); if (Math.random() < .35) puff(RING, X(-.5, .5), view.cy - view.vs * R(.16, .42), { size: 6, grow: 60, life: .35, c: [.85, .95, 1], a: .35 }); } }
    if (witch.act > .02 && witch.pose === 3) { const [x, y] = wand(); if (Math.random() < .5) puff(DOT, x, y, { size: R(20, 50), life: .16, c: GOLD, add: 1 }); }
    P0.step(dt, time);
    const v = view; v.shake = Math.max(0, v.shake - dt * 34 * Math.max(.3, v.shake / 10)); const kz = 1 - Math.exp(-dt * 3.4); v.zoom = lerp(v.zoom, v.zoomTo, kz); v.fx = lerp(v.fx, v.fxTo, kz); v.fy = lerp(v.fy, v.fyTo, kz); v.lift = lerp(v.lift, v.liftTo, kz); v.open = lerp(v.open, v.openTo, 1 - Math.exp(-dt * (v.openTo ? 2.8 : 5))); if (v.openTo === 0 && v.open < .004) v.open = 0; const kp = 1 - Math.exp(-dt * 3); v.px = lerp(v.px, v.tx, kp); v.py = lerp(v.py, v.ty, kp);
  }
  function render() {
    const v = view, dx = calm ? 0 : (v.px + Math.sin(time * .23) * .35) * 13, dy = calm ? 0 : (v.py + Math.cos(time * .19) * .3) * 7, sh = v.shake, w = mode.dawn;
    cam.left = -v.vw / 2; cam.right = v.vw / 2; cam.top = v.vh / 2; cam.bottom = -v.vh / 2; cam.zoom = v.zoom;
    const o1 = v.open, vis = lerp(v.vs, v.vh, o1), hw = v.vw / 2 / v.zoom, hh = vis / 2 / v.zoom, m = 14; cam.position.set(clamp(v.cx + v.fx, hw + m, PW - hw - m) + R(-sh, sh) * .6, clamp(v.cy + v.fy + v.lift, Math.min(hh + m, PH / 2), Math.max(PH - hh - m, PH / 2)) - (v.vh - vis) / 2 / v.zoom + R(-sh, sh) * .6, 1);
    const cut = v.portrait && o1 < .01 && eng.veil.k <= 0; gl.setScissorTest(cut); if (cut) gl.setScissor(0, v.h - v.seen, v.w, v.seen); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    bgU.uTime.value = time; bgU.uDawn.value = w; bgU.uPar.value.set(dx / PW * 1.9, dy / PH * 1.9);
    const lampOn = light ? light.lamp : 0, tm = lampOn >= 1 ? [lerp(.80, 1, w), lerp(.84, .92, w), lerp(.98, .84, w)] : [lerp(.93, 1, w) * tone[0], lerp(.99, 1, w) * tone[1], lerp(1.03, 1, w) * tone[2]];
    for (const o of [monster, witch, momo, cup, yarn]) {
      const u = o.u, px = -dx * o.par, py = -dy * o.par; o.mesh.visible = o.visible; o.sh.visible = o.visible; if (!o.visible) continue;
      u.uTime.value = time + (o === witch ? 2 : o === momo ? 5 : 0); u.uPos.value.set(o.x + px + (o.shake ? Math.sin(time * 71) * o.shake : 0), o.y + o.z + py - 6 * o.s); u.uScale.value = o.s; u.uSquash.value = o.sq; u.uLean.value = o.lean; u.uRot.value = o.rot; u.uAct.value = o.act; u.uEar.value = o.ear; u.uCold.value = o === monster ? o.cold : 0; u.uGlow.value = o.glow; u.uFlash.value = o.flash; u.uAlpha.value = o.alpha;
      if (o === witch) heroCell(o, o.blink < 0, o.hurt); else u.uFaces.value.x = o.face >= 0 ? o.face : (o.blink < 0 && o !== cup && o !== yarn ? 0 : -1); if (o !== yarn) u.uTint.value.set(...(o === cup ? [1, 1, 1] : o === monster && lampOn < 1 ? [1, 1, 1] : tm));
      const lift = clamp(1 - o.z / (300 * o.s)), s = o.sh.material.uniforms; s.uPos.value.set(o.x + px + 6 * o.s, o.y + py + 2 * o.s - (o === momo ? 26 * o.s : 0)); s.uS.value.set(o.shW * o.s * (1.35 - lift * .35) * (o === monster || o === witch ? 1.25 : 1), o.shW * .2 * o.s); s.uA.value = o.shA * (.3 + .7 * lift) * o.alpha;
    }
    yarn.u.uFaces.value.x = cup.u.uFaces.value.x = -1; const z = v.zoom - 1, q = v.portrait ? v.open * 110 : 0;
    for (const f of [fL, fR, prop]) { f.material.uniforms.uTime.value = time; f.material.uniforms.uDawn.value = Math.max(f === prop ? 0 : .12, w); }
    fL.material.uniforms.uPos.value.set(spot.fL[0] - dx * 2.6 - z * 260, spot.fL[1] - dy * 2.4 - z * 200 - q); fR.material.uniforms.uPos.value.set(spot.fR[0] - 362 * spot.fR[2] - dx * 2.6 + z * 260, spot.fR[1] - dy * 2.4 - z * 200 - q);
    if (prop.visible) { const s = prop.material.uniforms.uSize.value, k = spot.prop[2], x = spot.prop[0] - dx * .35, y = spot.prop[1] - dy * .35 + (float ? (float + Math.sin(time * .9) * 9) * k : 0); prop.material.uniforms.uPos.value.set(x - s.x * k / 2, y); const q0 = propSh.material.uniforms; q0.uPos.value.set(x, spot.prop[1] + 5); q0.uS.value.set(s.x * k * .66, 17 * k); q0.uA.value = float ? .3 : .5; if (lampOn >= 1) bgU.uLamp.value.set((x + s.x * k * .12) / PW, (y + s.y * k * .74) / PH, lampOn); else bgU.uLamp.value.set((x - s.x * k * .1) / PW, (y + s.y * k * .4) / PH, lampOn); } else bgU.uLamp.value.z = 0; propSh.visible = prop.visible;
    P0.draw(dx, dy, time); gl.clear(); gl.render(scene, cam);
  }
  return { gl, view, mode, witch, momo, monster, cup, yarn, MF, OF, setPlace, loadPlace, layout, settle, update, render, tween, after, cast, bounce, burp, giveWord, layer, enter, throwYarn, rollYarn, hop, bonk, transform, showcase, reset, toScreen, toWorld, puff, setCalm: c => calm = c, dim: k => bgU.uDim.value = k, look: (x, y) => { view.tx = x; view.ty = y; }, info: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, parts: parts.length }) };
}
