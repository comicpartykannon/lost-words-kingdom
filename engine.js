// 戰鬥舞台與大地圖共用：繪圖核心、紙偶、粒子、時間軸、轉場的霧。
// 座標單位 = 原圖像素，x 向右、y 向上。
import * as T from './three.module.min.js';
export { T };
export const PW = 1672, PH = 941, Y = y => PH - y;
export const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const R = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const DOT = 0, STAR = 1, WOOL = 2, CRUMB = 3, LEAF = 4, BUBBLE = 5, STEAM = 6, RING = 7, PAGE = 8, RAIN = 9, PETAL = 10, HEART = 11;
export const GOLD = [1, .80, .36], CREAM = [1, .96, .86], LILAC = [.74, .64, .95], MINT = [.80, .95, .86];

export const MIST = `
vec3 mist(vec3 c){ float l=dot(c,vec3(.3,.59,.11));
  vec3 g=l<.45?mix(vec3(.17,.23,.29),vec3(.47,.66,.60),l/.45):mix(vec3(.47,.66,.60),vec3(.94,.97,.90),(l-.45)/.55);
  return mix(g,c,.30); }`;
export const NOISE = `
float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ return n(p)*.55+n(p*2.1+3.)*.3+n(p*4.3+7.)*.15; }`;

const VS_PUPPET = `
uniform vec2 uSize,uPos; uniform float uScale,uSquash,uLean,uRot,uTime,uAct,uEar,uFlip,uAlive,uWalk,uPhase; uniform vec4 uEL,uER; uniform vec2 uPL,uPR,uTail; uniform vec3 uTop; varying vec2 vUv,vW;
vec2 turn(vec2 p,vec2 o,float a){ p-=o; return vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a))+o; }
void main(){
  vUv=uv; vec2 p=vec2(uv.x-.5,uv.y)*uSize; float t=uTime, u=uv.x, v=uv.y; vec2 S=uSize;
  #if KIND==1                       // 怪物：耳朵、頭頂的東西、尾巴各自擺動，位置由每隻怪物的設定決定
    float el=smoothstep(uEL.x,uEL.y,u)*smoothstep(uEL.z-.1,uEL.z+.1,v)*smoothstep(uEL.w+.08,uEL.w-.08,v), er=smoothstep(uER.x,uER.y,u)*smoothstep(uER.z-.07,uER.z+.07,v)*smoothstep(uER.w+.08,uER.w-.08,v);
    p=turn(p,uPL*S,-el*(uEar+sin(t*2.1)*.045)); p=turn(p,uPR*S,er*(uEar+sin(t*2.1+.5)*.045));
    float tp=smoothstep(uTop.x-.05,uTop.x+.12,v); if(uTop.z>.5) p=turn(p,vec2(0.,uTop.x)*S,tp*(u<.5?1.:-1.)*(uTop.y*(.5+.5*sin(t*2.6))-uEar*.35)); else p=turn(p,vec2(0.,uTop.x)*S,tp*(uTop.y*sin(t*1.7)+uEar*.18));
    float tl=smoothstep(uTail.x,uTail.y,u)*smoothstep(.62,.5,v); p.y+=tl*sin(t*2.8)*13.; p.x+=tl*cos(t*2.3)*5.;
    float b=sin(t*2.1)*uAlive; p.y*=1.+.016*b; p.x*=1.+.012*b*smoothstep(0.,.5,v)*(1.-v);
    p.x+=sin(t*3.1+v*6.)*1.3*smoothstep(.5,1.,v);
  #elif KIND==2                     // 主角：六個動作的圖集，帽尖、辮子與裙襬再加上擺動
    float hat=smoothstep(.40,.16,u)*smoothstep(.60,.78,v), hem=smoothstep(.46,.16,u)*smoothstep(.56,.30,v)*smoothstep(.02,.12,v);
    p=turn(p,vec2(-.10,.74)*S,hat*(sin(t*1.9)*.09+uLean*.5+uWalk*sin(uPhase)*.10));
    p.x+=hem*(sin(t*2.4+v*7.)*4.5-uAct*8.); p.y+=hem*(cos(t*2.0+u*9.)*3.+uAct*6.+uWalk*4.*sin(uPhase+1.));
    p.y*=1.+.010*sin(t*1.9)*uAlive;
  #elif KIND==3
    float f=smoothstep(.58,.98,v); p.x+=f*(sin(t*2.3)*9.+uLean*30.); p.y+=f*cos(t*2.3)*3.;
    float w=smoothstep(.4,.05,u)*smoothstep(.6,.1,v); p.x+=w*sin(t*3.+v*8.)*5.; p.y+=w*cos(t*2.6)*4.;
  #endif
  p.x+=uLean*p.y; p.y*=uSquash; p.x*=inversesqrt(max(uSquash,.2));
  #if KIND==3
    p-=vec2(0.,.4*S.y); p=turn(p,vec2(0.),uRot); p+=vec2(0.,.4*S.y);
  #else
    p=turn(p,vec2(0.,uSize.y*.3),uRot);
  #endif
  p.x*=uFlip; vW=p*uScale+uPos;
  gl_Position=projectionMatrix*viewMatrix*vec4(vW,0.,1.);
}`;
const FS_PUPPET = `
uniform sampler2D uMap,uFace,uOcc; uniform vec4 uRect; uniform vec2 uFaces,uGrid,uCell; uniform float uCold,uGlow,uFlash,uAlpha,uTime,uFoot; uniform vec3 uTint; varying vec2 vUv,vW;
${MIST}
void main(){
  #ifdef OCC
    float front=texture2D(uOcc,vW/vec2(${PW}.,${PH}.)).r*${PH}.; if(front>uFoot) discard;      // 被更靠近鏡頭的樹、花叢、欄杆擋住
  #endif
  vec4 c=texture2D(uMap,(uCell+clamp(vUv,.002,.998))/uGrid);
  if(uFaces.x>=0.){ vec2 q=(vUv-uRect.xy)/(uRect.zw-uRect.xy);
    if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ q.y=(uFaces.y-1.-uFaces.x+clamp(q.y,.01,.99))/uFaces.y; vec4 f=texture2D(uFace,q); c.rgb=f.rgb*c.a+c.rgb*(1.-f.a); } }
  if(c.a<.004) discard;
  vec3 k=c.rgb/c.a; k=mix(k,mist(k),uCold)*uTint;
  k=mix(k,vec3(1.,.985,.93),uFlash*.75);
  float edge=1.-smoothstep(.2,1.,c.a);
  k=mix(k,mix(vec3(1.,.95,.80),vec3(1.),.5+.5*sin(vUv.y*9.-uTime*7.)),uGlow);
  gl_FragColor=vec4(k*c.a+vec3(1.,.86,.5)*edge*c.a*uGlow*.6,c.a)*uAlpha;
}`;

export const ease = { out: k => 1 - (1 - k) ** 3, in: k => k * k * k, io: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, lin: k => k, back: k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2 };
// 遊戲時鐘上的動畫：暫停時一起停，測試時可推進
export function timeline() {
  let tw = [];
  const tween = (d, f, done, e = 'out', delay = 0) => { const o = { t: -delay, d, f, done, e: ease[e] }; tw.push(o); return o; };
  return { tween, after: (d, f) => tween(d, () => {}, f, 'lin'), clear: () => { tw = []; }, run(dt) { for (const t of tw.slice()) { if (!tw.includes(t)) continue; t.t += dt; if (t.t < 0) continue; const k = clamp(t.t / t.d); t.f(t.e(k)); if (k >= 1) { const i = tw.indexOf(t); if (i >= 0) tw.splice(i, 1); t.done && t.done(); } } } };
}

export function createEngine(canvas, base = 'art/', onLoad = () => {}) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  gl.outputColorSpace = T.LinearSRGBColorSpace; gl.setClearColor(0x8fb8a8, 1); gl.autoClear = false;
  let want = 0, got = 0;
  const cache = {}, load = (n, premul = true, mip = true) => cache[n] ??= new Promise((ok, no) => {
    want++; const i = new Image(); i.onload = () => {
      const t = new T.Texture(i); t.premultiplyAlpha = premul; t.colorSpace = T.NoColorSpace; t.generateMipmaps = mip;
      t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; onLoad(++got / want); ok(t);
    }; i.onerror = () => no(new Error('讀不到圖片 ' + n)); i.src = base + n;
  });
  const quad = new T.PlaneGeometry(1, 1), cloth = new T.PlaneGeometry(1, 1, 22, 22);
  const mat = o => new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendEquation: T.AddEquation, ...o });

  const atlas = (() => {                              // 粒子：光點、星芒、絨毛、餅乾屑、葉子、墨水泡、蒸氣、光環
    const c = document.createElement('canvas'); c.width = 512; c.height = 384; const x = c.getContext('2d');
    const cell = (i, f) => { x.save(); x.translate((i % 4) * 128 + 64, (i >> 2) * 128 + 64); f(); x.restore(); };
    const rad = (r, st) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); st.forEach(([a, b]) => g.addColorStop(a, b)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); };
    cell(0, () => rad(62, [[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']]));
    cell(1, () => { rad(30, [[0, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]); x.fillStyle = '#fff'; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, r = k % 2 ? 9 : 58; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); });
    cell(2, () => { const lobes = [[-14, 4, 27], [13, -8, 25], [10, 15, 22], [-6, -16, 21]]; for (const [a, b, r] of lobes) { x.save(); x.translate(a, b); rad(r * 1.5, [[0, 'rgba(255,253,248,.95)'], [.55, 'rgba(250,242,228,.75)'], [1, 'rgba(240,226,206,0)']]); x.restore(); } x.lineCap = 'round'; for (let k = 0; k < 170; k++) { const [a, b, r] = lobes[k % 4], t = R(6.28), q = R(r * 1.15), l = R(6, 15), w = R(-1.6, 1.6), v = 228 + R(27) | 0; x.strokeStyle = `rgba(${v},${v - 7},${v - 20},.34)`; x.lineWidth = R(.8, 1.8); x.beginPath(); x.moveTo(a + Math.cos(t) * q, b + Math.sin(t) * q); x.quadraticCurveTo(a + Math.cos(t) * q + R(-6, 6), b + Math.sin(t) * q + R(-6, 6), a + Math.cos(t) * q + Math.cos(t + w) * l, b + Math.sin(t) * q + Math.sin(t + w) * l); x.stroke(); } });
    cell(3, () => { x.fillStyle = '#fff'; x.beginPath(); [[-26, -10], [-8, -26], [20, -20], [28, 4], [10, 24], [-18, 20]].forEach(p => x.lineTo(...p)); x.fill(); x.fillStyle = 'rgba(120,60,20,.35)'; x.beginPath(); x.arc(4, 8, 7, 0, 7); x.fill(); });
    cell(4, () => { x.rotate(.6); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-46, 0); x.quadraticCurveTo(0, -34, 48, 0); x.quadraticCurveTo(0, 34, -46, 0); x.fill(); x.strokeStyle = 'rgba(40,60,40,.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-44, 0); x.lineTo(44, 0); x.stroke(); });
    cell(5, () => { rad(56, [[0, 'rgba(255,255,255,.12)'], [.78, 'rgba(255,255,255,.28)'], [.93, 'rgba(255,255,255,.95)'], [1, 'rgba(255,255,255,0)']]); x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(-22, -24, 11, 7, -.7, 0, 7); x.fill(); });
    cell(6, () => { for (let k = 0; k < 9; k++) { x.save(); x.translate(R(-20, 20), R(-20, 20)); rad(R(24, 38), [[0, 'rgba(255,255,255,.34)'], [1, 'rgba(255,255,255,0)']]); x.restore(); } });
    cell(7, () => { x.strokeStyle = '#fff'; x.lineWidth = 7; x.shadowColor = '#fff'; x.shadowBlur = 10; x.beginPath(); x.arc(0, 0, 48, 0, 7); x.stroke(); });
    cell(8, () => { x.rotate(-.12); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-34, -46); x.lineTo(18, -46); x.lineTo(36, -28); x.lineTo(36, 46); x.lineTo(-34, 46); x.fill(); x.fillStyle = 'rgba(120,90,130,.45)'; for (let k = 0; k < 5; k++) x.fillRect(-23, -22 + k * 13, k === 4 ? 26 : 47, 4); x.fillStyle = 'rgba(150,120,100,.35)'; x.beginPath(); x.moveTo(18, -46); x.lineTo(36, -28); x.lineTo(18, -28); x.fill(); });
    cell(9, () => { const g = x.createLinearGradient(0, -56, 0, 56); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.95)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -56); x.quadraticCurveTo(5, 30, 4, 50); x.arc(0, 50, 4, 0, Math.PI); x.quadraticCurveTo(-5, 30, 0, -56); x.fill(); });
    cell(10, () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 44); x.bezierCurveTo(-52, 14, -40, -44, -8, -40); x.quadraticCurveTo(0, -30, 8, -40); x.bezierCurveTo(40, -44, 52, 14, 0, 44); x.fill(); });
    cell(11, () => { x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 44); x.bezierCurveTo(-70, -4, -44, -52, -16, -46); x.quadraticCurveTo(-3, -42, 0, -26); x.quadraticCurveTo(3, -42, 16, -46); x.bezierCurveTo(44, -52, 70, -4, 0, 44); x.fill(); });
    const t = new T.CanvasTexture(c); t.premultiplyAlpha = true; t.colorSpace = T.NoColorSpace; return t;
  })();

  // ---- 轉場：霧湧上來、散開，換到另一個地方
  const vScene = new T.Scene(), vCam = new T.OrthographicCamera(-.5, .5, .5, -.5, -1, 1), vU = { uK: { value: 0 }, uTime: { value: 0 }, uAsp: { value: 1 }, uA: { value: new T.Vector3(.56, .75, .68) }, uB: { value: new T.Vector3(.93, .97, .92) } };
  const vMesh = new T.Mesh(quad, mat({ uniforms: vU, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`, fragmentShader: `uniform float uK,uTime,uAsp; uniform vec3 uA,uB; varying vec2 vUv; ${NOISE}
    void main(){ vec2 p=vUv*vec2(uAsp,1.)*2.6; float f=fbm(p+vec2(uTime*.35,uTime*.12)), g=fbm(p*1.7-vec2(uTime*.22,-uTime*.1)+9.); float a=smoothstep(f*.55+.1,f*.55+.45,uK*1.08+(.5-vUv.y)*.16*uK*(1.-uK)*4.); vec3 c=mix(uA,uB,g*.9); gl_FragColor=vec4(c*a,a); }` })); vMesh.frustumCulled = false; vScene.add(vMesh);
  const veil = { tint(a, b) { vU.uA.value.set(...a); vU.uB.value.set(...b); }, k: 0, t: 0, st: 0, mid: null, end: null, go(mid, end) { this.st = 1; this.mid = mid; this.end = end; }, update(dt) { this.t += dt; if (this.st === 1) { this.k = Math.min(1, this.k + dt / .55); if (this.k >= 1) { this.st = 3; const m = this.mid, go = () => { this.st = this.mid ? 1 : 2; }; this.mid = null; const p = m && m(); p && p.then ? p.then(go) : go(); } } else if (this.st === 2) { this.k = Math.max(0, this.k - dt / .85); if (this.k <= 0) { this.st = 0; const e = this.end; this.end = null; e && e(); } } }, draw(w, h) { if (this.k <= 0) return; vU.uK.value = this.k; vU.uTime.value = this.t; vU.uAsp.value = w / h; gl.setScissorTest(false); gl.render(vScene, vCam); } };
  const size = (w, h) => { gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); gl.setSize(w, h, false); };
  return { gl, load, quad, cloth, mat, atlas, veil, size };
}

export function createWorld(eng) {
  const { quad, cloth, mat, atlas } = eng, scene = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, -10, 10);
  const add = (g, m, order) => { const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = order; scene.add(q); return q; };
  const shadow = order => add(quad, mat({
    uniforms: { uPos: { value: new T.Vector2() }, uS: { value: new T.Vector2(100, 20) }, uA: { value: .5 } },
    vertexShader: `uniform vec2 uPos,uS; varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*viewMatrix*vec4(v*uS+uPos,0.,1.); }`,
    fragmentShader: `uniform float uA; varying vec2 v; void main(){ float a=exp(-dot(v,v)*3.2)*uA*(1.-smoothstep(.8,1.,length(v))); gl_FragColor=vec4(vec3(.13,.09,.12)*a,a); }`,
  }), order);
  function puppet(tex, kind, w, h, order, { face, rect, rows, occ, grid } = {}) {
    const u = { uMap: { value: tex }, uFace: { value: face || tex }, uOcc: { value: occ || tex }, uFoot: { value: 0 }, uRect: { value: rect || new T.Vector4() }, uFaces: { value: new T.Vector2(-1, rows || 1) }, uSize: { value: new T.Vector2(w, h) }, uPos: { value: new T.Vector2() }, uTint: { value: new T.Vector3(1, 1, 1) }, uGrid: { value: new T.Vector2(...(grid || [1, 1])) }, uCell: { value: new T.Vector2(0, grid ? grid[1] - 1 : 0) }, uEL: { value: new T.Vector4(.3, .1, .4, 1) }, uER: { value: new T.Vector4(.7, .9, .4, 1) }, uPL: { value: new T.Vector2() }, uPR: { value: new T.Vector2() }, uTop: { value: new T.Vector3(2, 0, 0) }, uTail: { value: new T.Vector2(2, 3) } };
    for (const [k, v] of Object.entries({ uScale: 1, uSquash: 1, uLean: 0, uRot: 0, uTime: 0, uAct: 0, uEar: 0, uFlip: 1, uAlive: 1, uCold: 0, uGlow: 0, uFlash: 0, uAlpha: 1, uWalk: 0, uPhase: 0 })) u[k] = { value: v };
    const sh = shadow(order - 1), m = add(cloth, mat({ side: T.DoubleSide, uniforms: u, vertexShader: `#define KIND ${kind}\n` + VS_PUPPET, fragmentShader: (occ ? '#define OCC\n' : '') + FS_PUPPET }), order);
    return {
      u, mesh: m, sh, x: 0, y: 0, z: 0, s: 1, w, h, sq: 1, sqv: 0, lean: 0, leanv: 0, leanTo: 0, act: 0, ear: 0, earv: 0, rot: 0, face: -1, hold: 0, blink: R(1, 4), flash: 0, glow: 0, cold: 0, alpha: 1, par: 1, shake: 0, shW: w * .42, shA: .55, visible: true,
      kick(a, b = 0, c = 0) { this.sqv += a; this.leanv += b; this.earv += c; },
      show(f, t = .5) { this.face = f; this.hold = t; },
    };
  }
  function spring(o, dt) {
    o.sqv += (-(o.sq - 1) * 190 - o.sqv * 11) * dt; o.sq = clamp(o.sq + o.sqv * dt, .55, 1.5); o.leanv += (-(o.lean - o.leanTo) * 120 - o.leanv * 10) * dt; o.lean = clamp(o.lean + o.leanv * dt, -.4, .4); o.earv += (-o.ear * 90 - o.earv * 6) * dt; o.ear = clamp(o.ear + o.earv * dt, -.6, .6);
    o.act = Math.max(0, o.act - dt * 4.2); o.flash = Math.max(0, o.flash - dt * 6); o.hold -= dt; if (o.hold <= 0) o.face = -1; o.blink -= dt; if (o.blink < -.13) o.blink = R(1.8, 5);
  }
  function particles(order, max = 420, K = () => 1) {
    const list = [], pg = new T.InstancedBufferGeometry(); pg.index = quad.index; pg.attributes.position = quad.attributes.position; pg.attributes.uv = quad.attributes.uv;
    const aP = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4), aC = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4), aK = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2);
    [aP, aC, aK].forEach(a => a.setUsage(T.DynamicDrawUsage)); pg.setAttribute('aP', aP); pg.setAttribute('aC', aC); pg.setAttribute('aK', aK);
    add(pg, mat({
      uniforms: { uMap: { value: atlas } },
      vertexShader: `attribute vec4 aP,aC; attribute vec2 aK; varying vec2 vUv; varying vec4 vC; varying float vA; void main(){ float c=cos(aP.w),s=sin(aP.w); vec2 p=position.xy*aP.z; p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+aP.xy; vC=aC; vA=aK.y; vUv=(vec2(mod(aK.x,4.),2.-floor(aK.x/4.))+uv)/vec2(4.,3.); gl_Position=projectionMatrix*viewMatrix*vec4(p,0.,1.); }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec4 vC; varying float vA; void main(){ vec4 t=texture2D(uMap,vUv); gl_FragColor=vec4(t.rgb*vC.rgb,t.a*(1.-vA))*vC.a; }`,
    }), order);
    return {
      list,
      puff(k, x, y, o = {}) { if (list.length >= max) list.shift(); const p = { k, x, y, vx: 0, vy: 0, g: 0, drag: 0, size: 20, grow: 0, rot: 0, vr: 0, life: 1, t: 0, c: [1, 1, 1], a: 1, add: 0, wob: 0, wave: 0, ...o }, s = K(); if (s !== 1) for (const q of ['size', 'grow', 'vx', 'vy', 'g', 'wob']) p[q] *= s; list.push(p); return p; },
      step(dt, time) { let n = 0; for (let i = 0; i < list.length; i++) { const p = list[i]; p.t += dt; if (p.t >= p.life) continue; list[n++] = p; p.vy += p.g * dt; const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; p.x += (p.vx + Math.sin(time * 2 + p.life * 40) * p.wob + (p.wave ? Math.sin(p.y * .042 / p.wave - time * 1.5 + p.ph) * 62 * p.wave * Math.min(1, p.t * 2.4) : 0)) * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.size = Math.max(1, p.size + p.grow * dt); } list.length = n; },
      draw(dx, dy, time) { const N = Math.min(list.length, max); for (let i = 0; i < N; i++) { const p = list[i], k = p.t / p.life, fade = p.k === STEAM ? Math.min(1, k * 5) * (1 - k) : p.k === DOT && p.life > 1.5 ? Math.sin(k * Math.PI) : p.pin ? Math.min(1, (p.life - p.t) * 2) : k < .6 ? 1 : 1 - (k - .6) / .4, big = p.pin ? 1 + Math.sin(time * 4) * .015 : 1; aP.array.set([p.x - dx * .9, p.y - dy * .9, p.size * big, p.rot], i * 4); aC.array.set([p.c[0], p.c[1], p.c[2], p.a * fade], i * 4); aK.array.set([p.k, p.add], i * 2); } aP.needsUpdate = aC.needsUpdate = aK.needsUpdate = true; pg.instanceCount = N; },
    };
  }
  // 圖集裡的一格：字母餅乾、單字圖示
  function tile(tex, cols, rows, order) {
    const u = { uMap: { value: tex }, uCell: { value: new T.Vector2() }, uGrid: { value: new T.Vector2(cols, rows) }, uPos: { value: new T.Vector2() }, uS: { value: new T.Vector2(60, 60) }, uRot: { value: 0 }, uGlow: { value: 0 }, uAlpha: { value: 1 } };
    const m = add(quad, mat({
      uniforms: u, vertexShader: `uniform vec2 uPos,uS,uCell,uGrid; uniform float uRot; varying vec2 vUv; void main(){ vec2 p=position.xy*uS; float c=cos(uRot),s=sin(uRot); p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+uPos; vUv=(uCell+uv)/uGrid; gl_Position=projectionMatrix*viewMatrix*vec4(p,0.,1.); }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uGlow,uAlpha; varying vec2 vUv; void main(){ vec4 c=texture2D(uMap,vUv); c.rgb+=c.a*vec3(1.,.72,.25)*uGlow*.45; gl_FragColor=c*uAlpha; }`,
    }), order); m.visible = false; return { u, m, busy: false, pick(i) { u.uCell.value.set(i % cols, rows - 1 - (i / cols | 0)); u.uAlpha.value = 1; u.uGlow.value = 0; u.uRot.value = 0; m.visible = true; return this; } };
  }
  return { scene, cam, add, shadow, puppet, spring, particles, tile };
}
