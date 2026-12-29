// 글을 고르면: 불이 꺼지고, 창구리가 눈을 떠 그 글을 비추고, 빛이 테두리를 타고 돈 다음 불씨가 번지듯 글이 열린다.
// 빛은 셰이더(그래픽카드), 불씨의 움직임은 spark.cpp(WebAssembly). 그래픽 가속이 없거나 움직임 줄이기를 켰으면 아무것도 하지 않고 바로 열린다.
(() => {
const calm = matchMedia('(prefers-reduced-motion:reduce)'), root = document.documentElement, DARK = '#0b0908';
const LIGHT = `#version 300 es
precision highp float;
uniform vec2 S; uniform float K,T,er,flare,power,reach,lit,flash,trace,start,grow,dark; uniform vec2 E0,E1; uniform vec4 B,A; out vec4 o;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/.9375;}
float rbox(vec2 p,vec2 h,float r){vec2 q=abs(p)-h+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
vec3 fire(float x){return x*mix(vec3(1.,.20,.03),vec3(1.,.72,.34),clamp(x*.75,0.,1.));} // 약하면 붉고 세면 희다
vec3 beam(vec2 p,vec2 E,vec2 span,float id){
  vec2 v=p-E; float d=length(v),z=er*er; vec3 c=vec3(0);
  float beat=.92+.08*sin(T*31.+id*2.);
  c+=flare*beat*(vec3(1.,.80,.48)*exp(-d*d/(z*.55))*1.9+vec3(1.,.42,.10)*(z*.55/(d*d+z*1.6))+vec3(1.,.36,.07)*.16*exp(-d/(er*7.)));
  c+=flare*vec3(1.,.55,.2)*.55*exp(-abs(v.y)/(er*.16))*exp(-abs(v.x)/(er*6.)); // 렌즈에 가로로 번진 빛
  if(power<=0.)return c;
  vec2 u=normalize(B.xy-E); float mid=.5*(span.x+span.y),half_=.5*(span.y-span.x),n=(atan(u.x*v.y-u.y*v.x,dot(u,v))-mid)/half_;
  if(abs(n)>=1.)return c;
  // 카드 너머로는 나가지 않는다
  vec2 iv=1./(v+vec2(1e-4)),a=(B.xy-B.zw-E)*iv,b=(B.xy+B.zw-E)*iv; float t0=max(min(a.x,b.x),min(a.y,b.y)),t1=min(max(a.x,b.x),max(a.y,b.y));
  float past=t0<t1?smoothstep(40.,0.,(1.-t1)*d):smoothstep(1.05,.75,d/length(B.xy-E)),on=t0<t1&&t0<1.?mix(1.,.07,lit*clamp((1.-t0)*d/26.,0.,1.)):1.;
  float edge=smoothstep(1.,.45,abs(n)),run=T*2.6;
  vec2 q=vec2(d*.0095-run,n*1.5+id*9.); vec2 w=vec2(fbm(q*1.3+3.),fbm(q*1.1+vec2(8.,-run*.4))); float smoke=smoothstep(.22,.86,fbm(q+w*1.9)); // 연기가 말리며 흘러간다
  float ray=.55+.75*noise(vec2(n*7.+id*5.,T*2.2)),core=exp(-d/(er*10.));
  float i=edge*(core*1.5*exp(-n*n*2.)+(.10+.42*smoke)*ray*(.55+.45*exp(-d/420.)));
  i*=smoothstep(reach,reach-120.,d)*past*on*power; float head=exp(-pow((d-reach+40.)/46.,2.))*edge*power*step(reach,length(B.xy-E)*1.2);
  return c+mix(vec3(1.,.40,.09),vec3(1.,.78,.46),clamp(core+smoke*.45*exp(-n*n*3.),0.,1.))*i*1.15+vec3(1.,.66,.3)*head*.5;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x,S.y*K-gl_FragCoord.y)/K,b=p-B.xy; vec3 c=beam(p,E0,A.xy,0.)+beam(p,E1,A.zw,1.); float al=0.,sd=rbox(b,B.zw,18.);
  if(lit>0.){ // 빛이 닿은 카드
    float in_=smoothstep(1.,-1.,sd),far=length((p-B.xy)/B.zw);
    c+=in_*vec3(1.,.66,.36)*flash*exp(-far*far*1.1)*.6; al+=in_*lit*.16*(1.-dark); c+=in_*lit*.115*vec3(1.,.74,.46)*(1.-dark);
    c+=(1.-in_)*lit*vec3(1.,.42,.12)*.13*exp(-max(sd,0.)/130.)*(1.-dark);
    if(trace>0.){ float th=atan(b.y/B.w,b.x/B.z)/6.28318,far2=abs(fract(th-start+.5)-.5)*2.,on=smoothstep(trace,trace-.02,far2)*step(.001,trace); if(trace>=1.)on=1.;
      float wob=(noise(p*.05+vec2(0,T*3.))-.5)*5.,s=abs(sd+wob),fl=.55+.75*noise(vec2(th*90.,T*8.)),tip=trace<1.?exp(-pow((far2-trace)*22.,2.)):0.;
      c+=(1.-dark)*(on*fl*(fire(1.5)*exp(-s/1.7)+fire(.55)*exp(-s/11.)+fire(.16)*exp(-s/44.))+tip*(vec3(1.,.86,.62)*2.4*exp(-s*s/22.)+fire(.9)*exp(-s/20.))); } }
  if(dark>0.){ // 불씨가 번지며 열리는 어둠
    float amp=min(grow*.42,120.)+3.,f=(fbm(p*.0085+vec2(3.,-T*.12))-.5)*2.+(fbm(p*.036+9.)-.5)*.55,s=sd-grow+f*amp,m=smoothstep(-1.2,1.2,s);
    float fl=.6+.7*noise(p*.07+vec2(0,-T*5.)),fine=fbm(p*.021+vec2(fbm(p*.013+4.),fbm(p*.013+21.))*2.6),r=1.-abs(fine-.5)*3.4,crack=pow(clamp(r,0.,1.),11.)*smoothstep(.30,.62,fbm(p*.016+31.))*exp(-max(s,0.)/46.);
    c+=dark*(fire(2.1)*exp(-abs(s)/2.1)*fl+fire(.62)*exp(-max(s,0.)/15.)*step(0.,s)*fl+m*fire(1.1)*crack*fl+fire(.16)*exp(-max(s,0.)/90.)*m+(1.-m)*vec3(1.,.55,.22)*.20*exp(s/34.));
    al=max(al,dark*max(m,.55*exp(min(s,0.)/7.))); c+=vec3(.0040,.0033,.0028)*m*dark; }
  c=1.-exp(-c*1.25); c+=(hash(p+T)-.5)/255.; o=vec4(max(c,0.),clamp(al,0.,1.));
}`;
const SPARK = [`#version 300 es
uniform vec2 S; uniform float gain; layout(location=0)in vec4 a; layout(location=1)in vec4 b; out vec2 q; out vec4 c; flat out float len;
void main(){ vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; float v=length(a.zw),r=b.y*3.2; vec2 d=v>1.?a.zw/v:vec2(1,0); len=min(v*.016,34.)/r; // 빠를수록 길게 남는다
  q=k*vec2(1.+len,1.); vec2 p=a.xy+(d*q.x+vec2(-d.y,d.x)*q.y)*r-d*len*r*.5;
  float life=b.x,h=b.z*(1.-life*.85),fade=smoothstep(0.,.08,life)*pow(1.-life,1.3)*(.55+.45*sin(b.w*90.+life*(18.+b.w*40.)));
  c=vec4(mix(vec3(1.,.26,.05),vec3(1.,.80,.48),clamp(h,0.,1.)),fade*gain*(.5+h)); gl_Position=vec4(p/S*vec2(2,-2)+vec2(-1,1),0,1); }`,
`#version 300 es
precision mediump float; in vec2 q; in vec4 c; flat in float len; out vec4 o;
void main(){ float d=length(vec2(max(abs(q.x)-len,0.),q.y)); if(d>1.)discard; float i=exp(-d*d*26.)*1.5+exp(-d*d*5.)*.22*(1.-d); o=vec4(c.rgb*i*c.a+vec3(1.,.9,.75)*exp(-d*d*70.)*c.a*.8,0); }`];
let fine = 1, gl, cv, dusk, lp, sp, buf, wasm, U = {}, V = {}, run = null, pass = false;
const make = () => { // 처음 한 번만. 안 되는 기기면 null
  if (gl !== undefined) return gl; gl = null; try { if (sessionStorage.dull) return gl; } catch {} if (calm.matches) return gl;
  document.querySelector('#top .night')?.setAttribute('loading', 'eager'); cv = document.createElement('canvas'); cv.className = 'spell'; cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, failIfMajorPerformanceCaveat: !window.faceForce }); if (!g) return gl;
  const info = g.getExtension('WEBGL_debug_renderer_info'); if (!window.faceForce && /swiftshader|llvmpipe|softpipe|basic render/i.test(g.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : g.RENDERER))) return gl;
  const prog = (vs, fs) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.error('마법 셰이더', g.getAttachedShaders(p).map(s => g.getShaderInfoLog(s)).join('\n')); return null; } return p; };
  lp = prog('#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}', LIGHT); sp = prog(...SPARK); if (!lp || !sp) return gl;
  for (const n of ['S', 'K', 'T', 'er', 'flare', 'power', 'reach', 'lit', 'flash', 'trace', 'start', 'grow', 'dark', 'E0', 'E1', 'B', 'A']) U[n] = g.getUniformLocation(lp, n); for (const n of ['S', 'gain']) V[n] = g.getUniformLocation(sp, n);
  buf = g.createVertexArray(); g.bindVertexArray(buf); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, 3000 * 32, g.STREAM_DRAW);
  for (const i of [0, 1]) { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, i * 16); g.vertexAttribDivisor(i, 1); } g.bindVertexArray(null);
  WebAssembly.instantiate(Uint8Array.from(atob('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'), c => c.charCodeAt(0))).then(r => { wasm = r.instance.exports; }).catch(() => {}); // 막혀 있으면 불씨만 없다
  cv.width = cv.height = 1; for (const [p, n] of [[lp, 3], [sp, 4]]) { g.useProgram(p); g.drawArrays(n === 3 ? g.TRIANGLES : g.TRIANGLE_STRIP, 0, n); }
  return gl = g; };

/* 눈의 자리: face.js 의 카메라와 같은 계산 */
const project = ([a, t, z]) => [1, -1].map(side => { const b = -t, x = .345 * side, y = .17, w = .62, x1 = Math.cos(z) * x + Math.sin(z) * y, y1 = -Math.sin(z) * x + Math.cos(z) * y, y2 = Math.cos(b) * y1 + Math.sin(b) * w, z2 = -Math.sin(b) * y1 + Math.cos(b) * w;
  const X = Math.cos(a) * x1 + Math.sin(a) * z2, Y = y2 + .10, Z = -Math.sin(a) * x1 + Math.cos(a) * z2 - .04, d = 7.4 - Z; return [X / d / .42, ((Y + .10) / d + .03) / .42]; });
const eyes = () => { const f = document.getElementById('face'), r = f?.getBoundingClientRect();
  if (r?.width) { const e = project(window.face?.look() || [-.378, .036, 0]).map(([x, y]) => [r.left + r.width / 2 + x * r.height, r.top + r.height / 2 - y * r.height]); if (e.every(q => q[1] > 12 && q[1] < innerHeight)) return { at: e, r: r.height * .052, big: true }; }
  const b = ([...document.querySelectorAll('#top a img')].find(x => x.offsetWidth) || document.querySelector('#top a')).getBoundingClientRect(); // 큰 부엉이가 안 보이면 왼쪽 위 작은 부엉이가 쏜다
  return { at: project([-.378, .036, 0]).map(([x, y]) => [b.left + (440 + x * 960 - 150) / 470 * b.width, b.top + (480 - y * 960 - 44) / 470 * b.width]), r: Math.max(3.4, b.width * .10), big: false }; };

const clamp = x => Math.max(0, Math.min(1, x)), ease = x => { x = clamp(x); return x * x * (3 - 2 * x); }, out = x => 1 - (1 - clamp(x)) ** 3;
const span = (e, [x, y, w, h]) => { const cx = x + w / 2 - e[0], cy = y + h / 2 - e[1], a = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([X, Y]) => { X -= e[0]; Y -= e[1]; return Math.atan2(cx * Y - cy * X, cx * X + cy * Y); }); return [Math.min(...a), Math.max(...a)]; };
const rim = (box, th, pad = 0) => { const c = Math.cos(th), s = Math.sin(th), m = Math.max(Math.abs(c), Math.abs(s)), [x, y, w, h] = box; return [x + w / 2 + c / m * (w / 2 + pad), y + h / 2 + s / m * (h / 2 + pad), c, s]; };
const GO = 900, END = 820;
const state = () => { const r = run, t = r.t, open = r.open, B = r.box, E = r.eye, far = Math.max(...E.at.map(e => Math.hypot(B[0] + B[2] / 2 - e[0], B[1] + B[3] / 2 - e[1]))) + Math.hypot(B[2], B[3]) / 2;
  return open < 0 ? { flare: ease((t - 230) / 170) * (1 + .5 * Math.exp(-(((t - 380) / 70) ** 2))), power: ease((t - 350) / 60), reach: (far + 160) * out((t - 350) / 230), lit: ease((t - 470) / 160), flash: t > 470 ? ease((t - 470) / 50) * Math.exp(-Math.max(0, t - 520) / 95) : 0, trace: ease((t - 520) / 360), grow: 0, dark: 0 }
    : { flare: 1 - ease(open / 260), power: 1 - ease(open / 220), reach: far + 160, lit: 1, flash: 0, trace: 1, grow: r.far * (.05 * clamp((open - 30) / 200) + .95 * clamp((open - 60) / (END - 100)) ** 2.3), dark: 1 }; };
const emit = (s, dt) => { const r = run, t = r.t, E = r.eye, B = r.box, W = innerWidth, H = innerHeight, k = dt * 120, some = n => Math.floor(n * k + Math.random());
  if (!r.born) { r.born = true; wasm.reset(Math.random() * 1e9 | 0); wasm.add(0, r.open < 0 ? Math.min(220, W * H / 6500) : 60, W / 2, H / 2, W / 2, H / 2, 0, -6, 14, 2.6, .85, .55, 0, 0); }
  if (r.open < 0) {
    if (t > 40 && t < 330) for (const e of E.at) for (let i = some(1.6); i-- > 0;) { const a = Math.random() * 6.283, d = E.r * (5 + Math.random() * 16); wasm.add(1, 1, e[0] + Math.cos(a) * d, e[1] + Math.sin(a) * d, 0, 0, -Math.sin(a) * 160, Math.cos(a) * 160, 30, .55, .8, .9, e[0], e[1]); }
    if (s.power > .2) for (const e of E.at) { const dx = B[0] + B[2] / 2 - e[0], dy = B[1] + B[3] / 2 - e[1], L = Math.hypot(dx, dy), q = Math.min(1, s.reach / L); for (let i = some(1.7); i-- > 0;) { const u = Math.random() ** .7 * q, w = (Math.random() - .5) * u; wasm.add(2, 1, e[0] + dx * u - dy / L * w * B[3] * .5, e[1] + dy * u + dx / L * w * B[2] * .4, 3, 3, dx / L * 190, dy / L * 190, 60, .75, .85, .8, 0, 0); } }
    if (t > 470 && t < 520) wasm.add(2, some(14), B[0] + B[2] / 2, B[1] + B[3] / 2, B[2] * .32, B[3] * .3, 0, -40, 190, .7, 1, 1, 0, 0);
    if (s.trace > .001 && s.trace < 1) for (const g of [-1, 1]) { const [x, y, c, n] = rim(B, r.start * 6.2832 + g * s.trace * Math.PI); wasm.add(2, some(4.4), x, y, 3, 3, c * 70, n * 70 - 40, 95, .95, 1.05, 1.15, 0, 0); }
    if (s.trace >= 1) for (let i = some(1.6); i-- > 0;) { const [x, y, c, n] = rim(B, Math.random() * 6.283); wasm.add(2, 1, x, y, 2, 2, c * 24, n * 24 - 30, 40, .9, .9, .9, 0, 0); }
  } else if (r.open < END * .86) for (let i = some(11); i-- > 0;) { const [x, y, c, n] = rim(B, Math.random() * 6.283, s.grow * .93); if (x > -20 && x < W + 20 && y > -20 && y < H + 20) wasm.add(2, 1, x, y, 8, 8, c * 120, n * 120 - 50, 110, .8, 1.1, 1.2, 0, 0); } };
const paint = () => { const r = run, g = gl, s = state(), W = innerWidth, H = innerHeight, k = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(1.4e6 / (W * H))) * fine, w = Math.round(W * k), h = Math.round(H * k);
  if (r.open < 0) r.eye = eyes(); const E = r.eye, B = r.box, a = span(E.at[0], B), b = span(E.at[1], B);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } g.viewport(0, 0, w, h); g.disable(g.BLEND); g.useProgram(lp);
  g.uniform2f(U.S, W, H); g.uniform1f(U.K, k); g.uniform1f(U.T, (r.t % 60000) / 1000); g.uniform1f(U.er, E.r); g.uniform2f(U.E0, ...E.at[0]); g.uniform2f(U.E1, ...E.at[1]); g.uniform4f(U.B, B[0] + B[2] / 2, B[1] + B[3] / 2, B[2] / 2, B[3] / 2); g.uniform4f(U.A, ...a, ...b); g.uniform1f(U.start, r.start);
  for (const n of ['flare', 'power', 'reach', 'lit', 'flash', 'trace', 'grow', 'dark']) g.uniform1f(U[n], s[n]);
  g.drawArrays(g.TRIANGLES, 0, 3);
  if (wasm && r.born) { const n = wasm.count(); if (n) { g.useProgram(sp); g.bindVertexArray(buf); g.bufferSubData(g.ARRAY_BUFFER, 0, new Float32Array(wasm.memory.buffer, wasm.list(), n * 8)); g.uniform2f(V.S, W, H); g.uniform1f(V.gain, r.open < 0 ? ease(r.t / 260) : 1 - ease((r.open - END + 180) / 180)); g.enable(g.BLEND); g.blendFuncSeparate(g.ONE, g.ONE, g.ZERO, g.ONE); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n); g.bindVertexArray(null); } }
  if (dusk) { dusk.style.opacity = ease(r.t / 260); dusk.style.setProperty('--shut', 1 - s.lit); } };
const move = dt => { const r = run; for (let left = dt; left > 0;) { const d = Math.min(left, 1000 / 90); left -= d; r.t += d; if (r.open >= 0) r.open += d; if (wasm) { emit(state(), d / 1000); wasm.step(d / 1000); } } };
const loop = now => { try { frame(now); } catch (e) { console.error('빛', e); quit(); } };
const frame = now => { const r = run; if (!r) return; r.real ??= now; if (r.open >= 0) r.from ??= now;
  if (!window.faceForce && (r.open >= 0 || !r.gone) && now - (r.from ?? r.real) > 2200) { try { sessionStorage.dull = 1; } catch {} gl = null; return quit(); } // 너무 느리면 그만두고 바로 넘어간다
  const d = r.was ? now - r.was : 16; if (d > 30 && ++r.slow > 3 && fine > .5) { fine *= .8; r.slow = 0; } move(Math.min(60, d)); r.was = now; paint(); // 느린 기기에서는 화질을 낮춘다
  if (r.open < 0 && r.t > GO && !r.gone) go(); if (r.open < 0 && r.t > GO + 5000 || r.open > END) return end(); // 못 넘어갔으면 불을 다시 켠다
  requestAnimationFrame(loop); };
// 무슨 일이 있어도 까만 판은 남기지 않는다. 그림이 멈춰도 시계(setTimeout)는 돌기 때문에 여기서 걷고, 아직 안 넘어갔으면 글을 연다
const quit = () => { const a = run && run.open < 0 && !run.gone && run.a; end(); if (a) { pass = true; a.click(); pass = false; } };
let clock; const guard = ms => { clearTimeout(clock); clock = setTimeout(quit, ms); };
const end = () => { clearTimeout(clock); run = null; cv?.remove(); dusk?.remove(); dusk = null; delete root.dataset.spell; document.querySelector('#top').classList.remove('cast'); window.face?.rest?.(); };
const go = () => { const r = run; r.gone = true; const to = r.a.getAttribute('href'); if (to[0] !== '#') try { sessionStorage.spell = JSON.stringify({ to: new URL(r.a.href).pathname, t: Date.now(), box: r.box, eye: r.eye, start: r.start, clock: r.t }); } catch {} pass = true; r.a.click(); pass = false; };
const cast = (a, still) => { const b = a.getBoundingClientRect(), pad = innerWidth < 760 ? 10 : 16, x = Math.max(6, b.left - pad), y = Math.max(6, b.top - pad), box = [x, y, Math.min(innerWidth - 6, b.right + pad) - x, Math.min(innerHeight - 6, b.bottom + pad) - y], eye = eyes(), e = eye.at[0];
  if (!eye.big) document.querySelector('#top').classList.remove('away'); document.querySelector('#top').classList.toggle('cast', !eye.big);
  run = { a, box, eye, t: 0, open: -1, slow: 0, start: Math.atan2((e[1] - y - box[3] / 2) / box[3], (e[0] - x - box[2] / 2) / box[2]) / 6.28318 };
  dusk = document.createElement('div'); dusk.className = 'dusk'; dusk.style.cssText = `left:${x}px;top:${y}px;width:${box[2]}px;height:${box[3]}px;opacity:0`; root.dataset.spell = 'cast'; document.body.append(dusk, cv); guard(3400);
  if (eye.big) window.face?.fire?.(x + box[2] / 2, y + box[3] / 2); if (a.href[0] !== '#' && a.getAttribute('href')[0] !== '#') { const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.append(l); }
  if (!still) requestAnimationFrame(loop); };
// 새 화면으로 바뀐 뒤: 어둠에 뚫린 자리가 카드에서 화면 끝까지 번진다
const open = () => { const r = run; if (!r) return; const [x, y, w, h] = r.box; dusk?.remove(); dusk = null; document.querySelector('#top').classList.remove('cast'); r.open = 0; r.was = 0; guard(3000);
  r.far = Math.max(...[[0, 0], [innerWidth, 0], [0, innerHeight], [innerWidth, innerHeight]].map(([X, Y]) => Math.hypot(Math.max(0, x - X, X - x - w), Math.max(0, y - Y, Y - y - h)))) + 150; paint(); root.dataset.spell = 'open'; };
document.addEventListener('click', e => { const a = e.target.closest?.('a.card,ol.rows a'); if (pass || !a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (run) { e.preventDefault(); if (run.open < 0 && !run.gone) go(); return; } // 한 번 더 누르면 기다리지 않는다
  if (!make()) return; e.preventDefault(); try { cast(a); } catch (x) { console.error('빛', x); end(); pass = true; a.click(); pass = false; } });
addEventListener('pageshow', e => { if (e.persisted && run) end(); });
window.spell = { on: to => !!run && run.open < 0 && (!to || run.a.getAttribute('href') === to), busy: () => !!run, open, end, ready: () => !!make() && !!wasm, pose: (a, t, o = -1) => { if (a) cast(a, true); if (o >= 0 && run.open < 0) open(); move(o >= 0 ? o - run.open : t - run.t); paint(); }, fake: f => { run.eye = f; } };
if (typeof spelled !== 'undefined' && spelled) { if (make()) { run = { ...spelled, t: spelled.clock, open: -1, slow: 0, born: false }; document.body.append(cv); try { open(); requestAnimationFrame(loop); } catch (e) { console.error('빛', e); end(); } } else delete root.dataset.spell; }
else if (document.querySelector('a.card,ol.rows a')) (window.requestIdleCallback || setTimeout)(() => make()); // 누르기 전에 미리 준비한다
})();
