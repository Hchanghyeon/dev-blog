// 이정표: 첫 화면에서 갈 곳을 고른다. 판은 부엉이와 같은 검은 금속이고 글자는 구리로 박았다. 커서가 스치면 흔들리고, 밤에는 글자에 불이 들어온다.
// 링크는 그 자리에 그대로 있고 그 위에 그리기만 한다. 그래서 그래픽 가속이 없어도, 자바스크립트가 없어도 고를 수 있다.
(() => {
const cv = document.getElementById('signs'); if (!cv || !window.metal) return;
const nav = cv.parentElement, at = [...nav.querySelectorAll('a')];
const FS = `#version 300 es
precision highp float;
uniform vec2 R, c0, cam; uniform float px, hw, night, aa, lod; uniform vec3 th, hot, sway; uniform sampler2D T; out vec4 o;
int gi; float gm; vec3 gq;
${window.metal}
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
vec3 turn(vec3 p,int i){p.y-=1.-float(i);float b=sway[i];p.xy=mat2(cos(b),-sin(b),sin(b),cos(b))*p.xy;p.y+=1.-float(i);float a=th[i],c=cos(a),s=sin(a);return vec3(c*p.x-s*p.z,p.y-1.+float(i),s*p.x+c*p.z-.235-.18*hot[i]);}
float side(int i){return i==1?-1.:1.;}
float plate(vec2 q,int i){q.x*=side(i);float h=.37,k=.34;vec2 n=normalize(vec2(h,k));return smax(smax(abs(q.y)-h,-q.x-hw,.10),dot(vec2(q.x-hw,abs(q.y)),n),.10);}
float cyl(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xz)-r,abs(p.y)-h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float map(vec3 p){
  float r=length(p.xz),d=max(r-.092,p.y-1.58); gm=1.;                                   // 기둥
  float e=min(length(p-vec3(0,1.70,0))-.145,cyl(p-vec3(0,1.55,0),.135,.035,.014)); if(e<d)d=e;
  for(int i=0;i<3;i++){ vec3 q=turn(p,i); float f=cyl(p-vec3(0,1.-float(i),0),.135,.24,.02); if(f<d){d=f;gm=3.;}
    float b=smax(plate(q.xy,i),abs(q.z)-.080,.035); if(b<d){d=b;gm=4.;gi=i;gq=q;} }
  return d;}
vec3 nor(vec3 p){vec2 k=vec2(1,-1)*.0015;return normalize(k.xyy*map(p+k.xyy)+k.yyx*map(p+k.yyx)+k.yxy*map(p+k.yxy)+k.xxx*map(p+k.xxx));}
float march(vec3 ro,vec3 rd,int n,float far){float t=0.;for(int i=0;i<n;i++){float d=map(ro+rd*t);if(d<.0012)return t;t+=d*.95;if(t>far)break;}return -1.;}
float ink(vec3 q,float z,float l){float x=z<0.?-q.x:q.x;x+=.10*side(gi)*(z<0.?-1.:1.);if(abs(x)>1.98)return 0.;return textureLod(T,vec2(.5+x/4.,(float(gi)+.5-q.y)/3.),l).r*smoothstep(.5,.46,abs(q.y));}
vec4 shade(vec3 ro,vec3 rd){
  float t=march(ro,rd,70,14.); if(t<0.)return vec4(0);
  vec3 p=ro+rd*t; map(p); float m=gm; vec3 q=gq; int id=gi; vec3 n=nor(p); gi=id; vec3 col=vec3(0);
  float ao=1.; for(int i=1;i<4;i++){float h=.05*float(i*i);ao-=max(h-map(p+n*h),0.)*1.3/float(i);} ao=clamp(ao,.12,1.); gi=id;
  vec3 irr=(env(n,1.)*.5+.12*(1.-.92*night))*ao;
  vec3 f0=vec3(.96,.56,.38); float r=.22,txt=0.,line=0.,heat=0.,halo=0.;
  if(m>3.5){
    heat=hot[id]; float c=cos(th[id]),s=sin(th[id]); vec3 l=vec3(c*n.x-s*n.z,n.y,s*n.x+c*n.z);
    if(abs(l.z)>.9){ txt=smoothstep(.25,.75,ink(q,l.z,lod)); halo=ink(q,l.z,lod+3.4)*.6+ink(q,l.z,lod+4.8)*.55;
      float e=plate(q.xy,id); line=smoothstep(.012,.004,abs(e+.062)); }
    vec3 g=vec3(noise(q*90.),noise(q*90.+9.),noise(q*90.+19.))-.5; n=normalize(n+g*.007);
    float inl=max(txt,line); f0=mix(vec3(.20,.208,.225),vec3(.98,.50,.30),inl); r=mix(.36,.24,inl);
    col+=mix(vec3(.040,.042,.048),vec3(1.,.52,.29)*1.05,inl)*irr*(1.+txt*.9);
  }else if(m>2.5){ f0=vec3(.20,.208,.225); r=.4; col+=vec3(.03)*irr*2.; }
  else { vec3 g=vec3(noise(p*vec3(60.,3.,60.)))-.5; n=normalize(n+g*.05); }
  float c=max(dot(n,-rd),0.); vec3 F=f0+(1.-f0)*pow(1.-c,5.)*(1.-r*.6),rr=reflect(rd,n);
  vec3 ref=env(rr,r); float hit=march(p+n*.01,rr,18,2.5); if(hit>=0.)ref=mix(ref,vec3(.03,.028,.027),.8*smoothstep(1.6,.1,hit)); gi=id;
  col+=F*ref*mix(.35,1.,ao)*(m>3.5?.62:1.);
  // 불: 밤이거나 커서가 올라오면 글자가 켜진다
  float on=max(night*.85,heat); vec3 amber=vec3(1.,.44,.12);
  col=mix(col,col*.55,on*txt); col+=amber*on*(txt*mix(2.2,3.6,heat)+halo*mix(.32,.55,heat)*(1.-txt)+line*heat*1.1);
  return vec4(col,1.);}
void main(){ vec4 s=vec4(0); int N=int(aa);
  for(int i=0;i<N;i++)for(int j=0;j<N;j++){ vec2 u=(gl_FragCoord.xy+(vec2(i,j)+.5)/aa-.5-c0)/px; vec3 ro=vec3(cam,7.5),rd=normalize(vec3(u,0.)-ro);
    vec4 h=shade(ro,rd); vec3 c=h.rgb*.92; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); s+=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.)*h.a; }
  o=s/(aa*aa);}`;
const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !window.faceForce }); if (!gl) return;
const dbg = gl.getExtension('WEBGL_debug_renderer_info');
if (!window.faceForce && /swiftshader|llvmpipe|softpipe|basic render/i.test(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) return;
const pr = gl.createProgram();
for (const [t, src] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
gl.linkProgram(pr);
const par = gl.getExtension('KHR_parallel_shader_compile');
const face = getComputedStyle(at[0]).fontFamily, words = at.map(a => a.textContent.trim());
// 글자는 화면과 같은 서체로 그려 판에 박는다
const letter = () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 768; x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 138px ${face}`; if ('letterSpacing' in x) x.letterSpacing = '6px';
  words.forEach((w, i) => x.fillText(w, 515, i * 256 + 136)); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); };
const ready = () => { if (gl.isContextLost()) return; if (par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) return setTimeout(ready, 60); Promise.race([document.fonts.load(`800 112px ${face}`, words.join('')), new Promise(r => setTimeout(r, 3000))]).catch(() => {}).then(start); };
const start = () => {
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error('이정표 셰이더', gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s)).join('\n')); return; } gl.useProgram(pr); letter();
const u = Object.fromEntries(['R', 'c0', 'cam', 'px', 'hw', 'night', 'aa', 'lod', 'th', 'hot', 'sway'].map(n => [n, gl.getUniformLocation(pr, n)]));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, REST = [-.24, .20, -.14];
const th = calm ? [...REST] : [1.5, -1.7, 1.9], w = [0, 0, 0], hot = [0, 0, 0], sway = [0, 0, 0], want = [0, 0, 0], cam = [0, .9], look = [0, .9];
let night = document.documentElement.dataset.theme ? +(document.documentElement.dataset.theme === 'dark') : +matchMedia('(prefers-color-scheme:dark)').matches;
const TURN = 2 * Math.PI, front = i => Math.round((th[i] - REST[i]) / TURN) * TURN, home = [0, 0, 0], spin = [0, 0, 0], whirling = (i, d) => { home[i] = front(i) + d * TURN; spin[i] = 1; };
const PULL = 42, DRAG = 2.6, breeze = (s, i) => .6 * Math.sin(s * 1.7 + i * 1.9) + .4 * Math.sin(s * 3.1 + i * 4.3 + 1);
let live = performance.now(), gust = 0, spun = [0, 0, 0], whirl = [1, 1, 1], way = 1, go = false, raf = 0, last = 0, still = false, seen = true, scale = Math.min(devicePixelRatio || 1, 2), slow = 16, away = false;
const draw = aa => {
  const b = cv.getBoundingClientRect(), r = at.map(a => a.getBoundingClientRect()), W = Math.max(2, Math.round(b.width * scale)), H = Math.max(2, Math.round(b.height * scale)); if (!b.width) return;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const mid = i => r[i].top + r[i].height / 2, step = (mid(2) - mid(0)) / 2, px = step * scale;
  gl.viewport(0, 0, W, H); gl.uniform2f(u.R, W, H); gl.uniform2f(u.c0, (r[1].left + r[1].width / 2 - b.left) * scale, H - (mid(1) - b.top) * scale); gl.uniform2f(u.cam, ...cam); gl.uniform1f(u.px, px); gl.uniform1f(u.hw, r[1].width / 2 / step - .04);
  gl.uniform1f(u.night, night); gl.uniform1f(u.aa, aa); gl.uniform1f(u.lod, Math.max(0, Math.log2(256 / px) - .4)); gl.uniform3f(u.th, ...th); gl.uniform3f(u.hot, ...hot); gl.uniform3f(u.sway, ...sway); gl.drawArrays(gl.TRIANGLES, 0, 3); cv.classList.add('on');
};
const tick = t => {
  raf = 0; if (!seen || document.hidden || away) return;
  const gap = t - last, dt = Math.min(.034, last && gap < 400 ? gap / 1000 : .016); if (last && gap < 400 && !still) { slow = slow * .9 + gap * .1; if (slow > 34 && scale > .8) { scale *= .8; slow = 16; } } last = t;
  // 바람: 잔바람은 늘 불고, 이따금 센 바람이 지나가면 위 판부터 차례로 한 바퀴 돈다. 일 분 동안 아무도 건드리지 않으면 멎는다
  let move = 0, air = 0;
  if (!calm && t - live < 60000) {
    if (!gust) gust = t + 2600; const g = (t - gust) / 1000; air = .35 + .9 * Math.exp(-((g - .9) ** 2) / .9); if (g > 4) { gust = t + 4000 + Math.random() * 5000; spun = [0, 0, 0]; const n = Math.random(); whirl = n < .45 ? [1, 1, 1] : [n < .8, n > .6, n > .75]; way = Math.random() < .5 ? -1 : 1; }
    for (let i = 0; i < 3; i++) if (g > .35 + i * .22 && whirl[i] && !spun[i] && !want[i]) { spun[i] = 1; whirling(i, way); }
  }
  for (let i = 0; i < 3; i++) {
    // 뒷면은 기둥이 글자를 가리니 언제나 앞면으로 돌아와 선다. 고르려는 판은 똑바로 정면을 본다
    if (!spin[i]) home[i] = front(i); const goal = home[i] + REST[i] * (1 - want[i]); if (Math.abs(goal - th[i]) < .5 && Math.abs(w[i]) < 3) spin[i] = 0;
    for (let k = 0; k < 2; k++) { w[i] += (Math.max(-.75, Math.min(.75, goal - th[i])) * PULL - w[i] * DRAG + (want[i] ? 0 : air * 15 * breeze(t / 1000, i))) * dt / 2; th[i] += w[i] * dt / 2; }
    const lean = want[i] ? 0 : Math.max(-.05, Math.min(.05, w[i] * .006 + air * .018 * breeze(t / 1000 + 9, i))); sway[i] += (lean - sway[i]) * (1 - Math.exp(-dt * 9)); hot[i] += (want[i] - hot[i]) * (1 - Math.exp(-dt * 11)); move += Math.abs(w[i]) * .05 + Math.abs(goal - th[i]) + Math.abs(want[i] - hot[i]);
  }
  for (let i = 0; i < 2; i++) { cam[i] += (look[i] - cam[i]) * (1 - Math.exp(-dt * 5)); move += Math.abs(look[i] - cam[i]) * .3; }
  if (air || move > .006) { still = false; draw(1); wake(); } else if (!still) { still = true; draw(2); last = 0; }
};
const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
const pick = i => { for (let k = 0; k < 3; k++) want[k] = +(k === i); still = false; wake(); };
for (const n of ['pointermove', 'scroll', 'keydown', 'pointerdown']) addEventListener(n, () => { const slept = performance.now() - live > 60000; live = performance.now(); if (slept) { gust = 0; still = false; wake(); } }, { passive: true });
if (!calm) addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); if (!b.width) return; look[0] = Math.max(-2.6, Math.min(2.6, (e.clientX - b.left - b.width / 2) / 150)); look[1] = Math.max(-1.2, Math.min(2, .9 - (e.clientY - b.top - b.height / 2) / 220)); wake(); }, { passive: true });
at.forEach((a, i) => {
  a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') pick(i); }); a.addEventListener('pointerleave', () => pick(-1));
  a.addEventListener('pointerdown', () => pick(i)); a.addEventListener('blur', () => pick(-1));
  a.addEventListener('focus', () => { pick(i); const r = a.getBoundingClientRect(); window.face?.aim?.(r.left + r.width / 2, r.top + r.height / 2); });
  if (calm) return;
  a.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') w[i] = Math.max(-16, Math.min(16, w[i] + e.movementX * .055)); }, { passive: true }); // 스친 만큼 돈다
  a.addEventListener('click', e => { // 한 바퀴 돌고 나서 간다. 새 탭으로 여는 누름은 그대로 둔다
    if (go || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); pick(i); whirling(i, 1); w[i] = 11; setTimeout(() => { go = true; a.click(); go = false; }, 420); });
});
addEventListener('mode', e => { night = +e.detail; still = false; if (!calm) w.forEach((_, i) => { w[i] += (i % 2 ? -1 : 1) * 1.6; }); draw(1); wake(); });
addEventListener('pageshow', e => { if (e.persisted) { pick(-1); } });
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { still = false; last = 0; wake(); } }).observe(cv);
new ResizeObserver(() => { still = false; last = 0; wake(); }).observe(cv);
document.addEventListener('visibilitychange', () => { still = false; last = 0; wake(); });
window.sign = { draw: (o = {}) => { if (o.th) o.th.forEach((v, i) => th[i] = v); if (o.hot) o.hot.forEach((v, i) => { hot[i] = want[i] = v; }); if (o.cam) { cam[0] = look[0] = o.cam[0]; cam[1] = look[1] = o.cam[1]; } if (o.night !== undefined) night = o.night; if (o.sway) o.sway.forEach((v, i) => sway[i] = v); if (o.scale) scale = o.scale; away = true; draw(2); return cv.toDataURL('image/png'); } };
draw(1); wake();
};
ready();
})();
