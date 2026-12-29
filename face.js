// 창구리: 서버 부품으로 깎은 부엉이. 깃털은 방열판, 눈은 렌즈, 부리는 구리. 모양도 재질도 셰이더 안의 수식이라 모델 파일이 없다. 커서를 따라 고개를 돌린다.
(() => {
// 금속의 결과 조명. 이정표(sign.js)도 같은 것을 쓴다
const metal = window.metal = `float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return .5*noise(p)+.27*noise(p*2.1+3.)+.15*noise(p*4.3+7.)+.08*noise(p*8.7+1.);}
float soft(vec3 d,vec3 c,vec3 u,vec3 v,vec2 s,float r){ // 네모난 조명판. 거칠수록 가장자리가 번진다
  vec3 n=normalize(cross(u,v)); float k=dot(c,n)/dot(d,n); if(k<0.)return 0.; vec3 h=d*k-c; vec2 q=abs(vec2(dot(h,u),dot(h,v)))-s; float w=.05+r*2.6;
  return smoothstep(w,-w,q.x)*smoothstep(w,-w,q.y);}
vec3 env(vec3 d,float r){
  float day=1.-night; vec3 c=vec3(0);
  if(night>0.){ // 밤: 조명을 끄고 달빛만 뒤에서 어깨와 귀깃을 스친다
    c+=night*mix(vec3(.004,.005,.007),vec3(.030,.036,.050),smoothstep(-.4-r,.9+r,d.y));
    c+=night*vec3(.62,.76,1.)*1.5*soft(d,vec3(3.4,3.6,-2.2),normalize(vec3(.54,0,.84)),vec3(0,1,0),vec2(1.3,2.4),r);
    c+=night*vec3(.55,.68,1.)*.55*soft(d,vec3(-4.4,1.6,-1.6),normalize(vec3(-.34,0,.94)),vec3(0,1,0),vec2(.7,2.6),r);
    if(day<=0.)return c; }
  vec3 l=mix(vec3(.045,.042,.04),vec3(.17,.18,.20),smoothstep(-.55-r,.75+r,d.y));
  l+=vec3(.20,.19,.18)*smoothstep(-.35+r*.3,-1.,d.y);
  l+=vec3(1.,.97,.93)*4.6*soft(d,vec3(-4.2,2.6,2.6),normalize(vec3(.55,0,.84)),vec3(0,1,0),vec2(1.7,2.5),r);
  l+=vec3(.90,.95,1.)*3.4*soft(d,vec3(4.6,.8,.3),vec3(0,0,1),vec3(0,1,0),vec2(.55,3.4),r);
  l+=vec3(1.)*2.8*soft(d,vec3(.3,5.,.2),vec3(1,0,0),vec3(0,0,1),vec2(2.6,1.1),r);
  l+=vec3(1.,.93,.86)*.9*soft(d,vec3(1.6,-.6,6.),vec3(1,0,0),vec3(0,1,0),vec2(.7,1.6),r);
  return c+l*day;}
`;
const FS = `#version 300 es
precision highp float;
uniform vec2 R; uniform vec4 look; uniform float lid, aa, roll, led, night; out vec4 o;
mat3 H; float gm, glow;
${metal}float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
float smin(float a,float b,float k){return -smax(-a,-b,k);}
float ell(vec3 p,vec3 r){float a=length(p/r),b=length(p/(r*r));return a*(a-1.)/b;}
float rbox(vec3 p,vec3 b,float r){vec3 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float cylx(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.yz)-r,abs(p.x)-h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
float seg(vec3 p,vec3 a,vec3 b,float r0,float r1){vec3 d=b-a;float h=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*h)-mix(r0,r1,h);}
float cylz(vec3 p,float r,float h,float e){vec2 d=vec2(length(p.xy)-r,abs(p.z)-h)+e;return min(max(d.x,d.y),0.)+length(max(d,0.))-e;}
vec2 U(vec2 a,vec2 b){return a.x<b.x?a:b;}
float saw(float v){v=fract(v);return smoothstep(0.,.72,v)*smoothstep(1.,.90,v);}      // 깃털이자 방열판: 아래로 갈수록 두꺼워지다 끊긴다
vec3 headAt(vec3 p){return H*(p-vec3(0,.10,-.04));}
vec3 eyeAt(vec3 q){q.x=abs(q.x);vec3 e=q-vec3(.345,.17,.60);float c=.966,s=.259;return vec3(c*e.x-s*e.z,e.y,s*e.x+c*e.z);}
vec2 map(vec3 p){
  vec2 d=vec2(1e3,0.);
  // 몸통
  float ax=abs(p.x); vec3 b=p-vec3(0,-1.62,-.08);
  float body=ell(b,vec3(.98,1.34,.80))*.9;
  if(body<.35){
    float fr=smoothstep(-.1,.25,p.z); float row=p.y*6.2+ax*mix(1.2,3.1,fr); body+=.030-.055*saw(row)*smoothstep(-.42,-.62,p.y);
    float col=abs(fract(ax*4.6+.5*mod(floor(row),2.))-.5); body+=.022*smoothstep(.055,.015,col)*fr*smoothstep(-.50,-.66,p.y); }
  d=vec2(body*.72,4.);
  // 날개: 옆구리를 덮는 판
  vec3 w=vec3(ax-.80,p.y+1.62,p.z+.12); w.xy=mat2(.985,.17,-.17,.985)*w.xy; float wing=ell(w,vec3(.27,1.16,.66))*.9;
  if(wing<.3){float k=w.y*5.+w.z*2.6; wing+=.020-.050*saw(k*1.25)*smoothstep(1.10,.80,w.y);} d.x=smin(d.x,wing*.7,.05);
  // 목
  float n=length(p.xz-vec2(0,-.06)); d=U(d,vec2(max(n-.60-.016*cos(p.y*70.),abs(p.y+.42)-.17)*.8,3.));
  float ring=length(max(abs(vec2(n-.64,p.y+.50))-vec2(.035,.03),0.))-.022; d=U(d,vec2(ring,1.));
  // 가슴 상태등
  vec3 c=p-vec3(0,-1.02,.70); c.yz=mat2(.96,-.28,.28,.96)*c.yz; float plate=rbox(c,vec3(.115,.30,.09),.03); d=U(d,vec2(smax(plate,-rbox(c-vec3(0,0,.09),vec3(.085,.27,.02),.02),.01),1.)); d=U(d,vec2(rbox(c,vec3(.10,.28,.075),.01),5.));
  // 머리
  vec3 q=headAt(p); float hb=length(q-vec3(0,.2,0))-1.25; if(hb>.25)return U(d,vec2(hb,4.));
  float x=abs(q.x); vec3 e=eyeAt(q);
  float head=ell(q-vec3(0,.13,-.04),vec3(.80,.63,.70))*.9;
  head+=.012-.030*saw(length(q.xy-vec2(0,.05))*6.5-.2)*smoothstep(.30,-.05,q.z);
  float r=length(e.xy);
  float disc=cylz(e+vec3(0,0,.05),.385,.12,.05); head=smin(head,disc,.10);               // 얼굴판
  float cone=max(r-mix(.20,.36,clamp((e.z+.10)/.19,0.,1.)),-e.z-.10); head=smax(head,-cone,.02);
  head+=.010*smoothstep(.4,.9,sin(atan(e.y,e.x)*34.))*smoothstep(.36,.33,r)*smoothstep(.20,.23,r);   // 렌즈 후드의 결
  vec3 A=vec3(.05,.27,.70),B=vec3(.47,.475,.50),C=vec3(.68,.83,.06),X=vec3(x,q.yz);
  float brow=smin(seg(X,A,B,.075,.120),seg(X,B,C,.135,.022),.10); head=smin(head,brow,.11);
  head+=.010*smoothstep(.011,.003,x)*step(.42,q.y);
  d=U(d,vec2(head*.75,4.));
  // 눈: 카메라 렌즈
  float bar=cylz(e+vec3(0,0,.07),.215,.10,.018); bar=smax(bar,-cylz(e-vec3(0,0,.06),.168,.10,.01),.012); bar+=.005*smoothstep(.2,.8,sin(atan(e.y,e.x)*60.))*smoothstep(.205,.21,r);
  d=U(d,vec2(bar,1.)); d=U(d,vec2(max(length(e+vec3(0,0,.262))-.30,r-.172),2.));
  // 부리
  float beak=smin(seg(q,vec3(0,.10,.72),vec3(0,-.10,.86),.095,.070),seg(q,vec3(0,-.10,.86),vec3(0,-.27,.80),.070,.010),.05); beak=max(beak,-(abs(q.y+.055+.5*(q.z-.8))-.004)*step(q.z,.86));
  d=U(d,vec2(beak*.9,1.));
  return d;}
vec3 nor(vec3 p,float e){vec2 k=vec2(1,-1)*e;return normalize(k.xyy*map(p+k.xyy).x+k.yyx*map(p+k.yyx).x+k.yxy*map(p+k.yxy).x+k.xxx*map(p+k.xxx).x);}
float occ(vec3 p,vec3 n){float a=0.,s=1.;for(int i=1;i<5;i++){float h=.05*float(i*i)*.55;a+=(h-map(p+n*h).x)*s;s*=.6;}return clamp(1.-1.7*a,0.,1.);}
float march(vec3 ro,vec3 rd,int n,float far){float t=.01;gm=0.;for(int i=0;i<n;i++){vec2 h=map(ro+rd*t);if(h.x<.0007*(1.+t*.3)){gm=h.y;return t;}t+=h.x*.92;if(t>far)break;}return -1.;}
vec3 trace(vec3 ro,vec3 rd,out float hit){
  vec3 col=vec3(0),th=vec3(1); hit=0.; float rough=0.;
  for(int b=0;b<3;b++){
    float t=march(ro,rd,b==0?120:46,b==0?14.:4.);
    if(t<0.){ if(b>0)col+=th*env(rd,rough)*(b>1?.35:1.); return col; }
    if(b==0)hit=1.; else {float w=.88*smoothstep(.12,.55,t); col+=th*w*mix(vec3(.13,.075,.05),env(rd,1.),.5); th*=1.-w;} // 거친 구리에는 먼 것이 흐리게만 비친다
    vec3 p=ro+rd*t,n=nor(p,.0012); float m=gm; vec3 q=p.y>-.5?headAt(p):p;
    float ao=occ(p,n); vec3 irr=(env(n,1.)*.5+.12*(1.-.92*night))*ao;
    if(night>0.&&p.y>-.5&&(m<1.5||m>3.5&&m<4.5)){ vec3 e=eyeAt(q); float k=length(e-vec3(0,0,.03)); col+=th*glow*vec3(1.,.40,.10)*.046*exp(-k*k*14.)/(.05+k*k)*max(0.,dot(normalize(vec3(0,0,.16)-e),vec3(0,0,1))*.35+.65)*ao; }
    if(m<1.5){
      float big=fbm(q*2.3),fine=fbm(q*vec3(9.,38.,9.));
      vec3 g=vec3(noise(q*7.+3.),noise(q*7.+11.),noise(q*7.+23.))-.5; vec3 g2=vec3(noise(q*70.),noise(q*70.+9.),noise(q*70.+19.))-.5;
      n=normalize(n+g*.030+g2*.004);
      float r=.10+.26*smoothstep(.35,.75,big)+.10*fine; rough=max(rough,r);
      float c=max(dot(n,-rd),0.); vec3 f0=mix(vec3(.96,.56,.38),vec3(.80,.36,.21),smoothstep(.45,.72,big)*.7);
      vec3 F=f0+(1.-f0)*pow(1.-c,5.)*(1.-r*.6);
      float pat=smoothstep(.62,.20,ao+.55*(fbm(q*5.+4.)-.45))*.85;            // 틈에만 앉은 녹청
      vec3 dirt=mix(vec3(.16,.40,.34),vec3(.10,.06,.045),smoothstep(.35,.6,noise(q*13.)));
      col+=th*pat*dirt*irr; th*=F*(1.-pat)*mix(.12,1.,smoothstep(.1,.9,ao));
    }else if(m<2.5){
      float c=max(dot(n,-rd),0.),F=.045+.955*pow(1.-c,5.);
      // 유리 안쪽: 구리빛 조리개와 동공. 눈동자는 고개보다 먼저 움직인다
      vec3 v=H*rd,e=eyeAt(q); v.x*=q.x<0.?-1.:1.; v=vec3(.966*v.x-.259*v.z,v.y,.259*v.x+.966*v.z); vec2 g=vec2(look.z*(q.x<0.?-1.:1.),look.w);
      vec2 u=e.xy+v.xy/max(-v.z,.25)*(.10+e.z+.02)-g; float l=length(u),an=atan(u.y,u.x);
      float iris=smoothstep(.142,.132,l)*smoothstep(.052,.062,l),fib=.55+.45*noise(vec3(an*13.,l*16.,3.))+.35*sin(an*48.)*.3;
      float open=smoothstep(.012,-.012,abs(e.y)-.19*lid);
      col+=th*open*(vec3(1.,.40,.10)*iris*fib*mix(1.05,.30,smoothstep(.055,.14,l))+vec3(1.,.55,.22)*.9*smoothstep(.007,.0,abs(l-.060)));
      if(night>0.)col+=th*open*glow*vec3(1.,.42,.09)*iris*(.15+fib*fib*1.3)*mix(4.6,1.5,smoothstep(.055,.14,l));
      col+=th*vec3(.05,.028,.018)*smoothstep(.17,.15,l);
      float cf=pow(1.-max(dot(n,-rd),0.),1.5); th*=mix(vec3(.75,.62,1.25),vec3(.7,1.2,1.),cf);
      col+=th*vec3(.006,.006,.008); th*=F; rough=.02;
    }else if(m>3.5&&m<4.5){ // 검게 산화시킨 알루미늄
      float g=fbm(q*3.),r=.33+.16*g; vec3 mi=vec3(noise(q*90.),noise(q*90.+9.),noise(q*90.+19.))-.5; n=normalize(n+mi*.020); rough=max(rough,r);
      float c=max(dot(n,-rd),0.); vec3 F=vec3(.20,.208,.225)+.62*pow(1.-c,5.); float edge=smoothstep(.55,1.,ao);
      col+=th*vec3(.020,.021,.024)*irr*2.; th*=F*mix(.10,1.15,edge);
    }else{ float c=max(dot(n,-rd),0.);
      if(m>4.5){ vec3 c5=p-vec3(0,-1.02,.70); c5.yz=mat2(.96,-.28,.28,.96)*c5.yz; float k=floor((c5.y+.25)/.125),y=fract((c5.y+.25)/.125)-.5; float lm=smoothstep(.030,.018,length(vec2(c5.x,y*.125))),on=mod(floor(led/pow(2.,k)),2.);
        if(k>=0.&&k<4.)col+=th*(lm*mix(vec3(.05,.03,.02),k>2.5?vec3(.12,1.1,.42):vec3(1.7,.52,.13),k>2.5?1.:on)+on*.10*vec3(1.,.4,.15)*exp(-length(vec2(c5.x,y*.125))*30.)); }
      col+=th*(vec3(.030)*irr*3.+(.04+.5*pow(1.-c,5.))*env(reflect(rd,n),.6)*.35*ao); return col; }
    rd=reflect(rd,n); ro=p+n*.006;
  }
  return col+th*env(rd,max(rough,.4))*.4;}
void main(){
  float a=look.x,b=-look.y,z=roll; H=mat3(cos(z),sin(z),0,-sin(z),cos(z),0,0,0,1)*mat3(1,0,0, 0,cos(b),sin(b), 0,-sin(b),cos(b))*mat3(cos(a),0,sin(a), 0,1,0, -sin(a),0,cos(a));
  glow=night*smoothstep(.05,.9,lid);
  vec4 s=vec4(0); int N=int(aa);
  for(int i=0;i<N;i++)for(int j=0;j<N;j++){
    vec2 u=(gl_FragCoord.xy+(vec2(i,j)+.5)/aa-.5-.5*R)/R.y; vec3 ro=vec3(0,-.10,7.4),rd=normalize(vec3(u*.420-vec2(0,.030),-1.));
    float h; vec3 c=trace(ro,rd,h)*.92; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); s+=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.)*h;}
  o=s/(aa*aa);
  if(night>0.){ // 눈빛이 공기 중에 번진 만큼 더한다. 알파는 그대로라 몸 밖으로 새면 바탕 위에 빛만 얹힌다
    vec2 u=(gl_FragCoord.xy-.5*R)/R.y; for(int i=0;i<2;i++){ float sx=i==0?1.:-1.; vec3 p=transpose(H)*vec3(.345*sx,.17,.62)+vec3(0,.10,-.04),n=transpose(H)*vec3(.259*sx,0,.966);
      vec2 c=((p.xy-vec2(0,-.10))/(7.4-p.z)+vec2(0,.030))/.420; float d=length(u-c); o.rgb+=glow*clamp(n.z*1.3,0.,1.)*vec3(1.,.46,.14)*(.20*exp(-d*d*260.)+.085*exp(-d*11.)); } }}`;
const cv = document.getElementById('face'); if (!cv) return;
const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !window.faceForce }); if (!gl) return;
// 그래픽 가속이 없으면(소프트웨어 렌더링) 정지 그림을 그대로 둔다
const dbg = gl.getExtension('WEBGL_debug_renderer_info');
if (!window.faceForce && /swiftshader|llvmpipe|softpipe|basic render/i.test(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) return;
const pr = gl.createProgram();
for (const [t, src] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'], [gl.FRAGMENT_SHADER, FS]]) {
  const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s);
}
gl.linkProgram(pr);
// 준비가 끝날 때까지 화면을 붙잡지 않는다. 그동안은 face.webp 가 보인다
const par = gl.getExtension('KHR_parallel_shader_compile');
const ready = () => { if (gl.isContextLost()) return; if (par && !gl.getProgramParameter(pr, par.COMPLETION_STATUS_KHR)) return setTimeout(ready, 60); start(); };
const start = () => {
if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error('창구리 셰이더', gl.getAttachedShaders(pr).map(s => gl.getShaderInfoLog(s)).join('\n')); return; } gl.useProgram(pr);
const at = n => gl.getUniformLocation(pr, n), uR = at('R'), uL = at('look'), uI = at('lid'), uA = at('aa'), uT = at('roll'), uD = at('led'), uN = at('night');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let scale = Math.min(devicePixelRatio || 1, 1.5), goal = [-.42, .04], now = [-.42, .04], eye = [-.42, .04], lid = 1, blink = 0, seen = true, raf = 0, still = 0, last = 0, slow = 0, idle = 0, busy = 0, tilt = 0, lean = 0, led = 5, moving = false, dead = false, quick = 0, night = matchMedia('(prefers-color-scheme:dark)').matches ? 1 : 0, open = 0;
{ const t = document.documentElement.dataset.theme; if (t) night = t === 'dark' ? 1 : 0; } let base = night;
const draw = aa => {
  // 멈춘 장면은 화질을 낮춘 기기에서도 또렷하게 그린다
  const k = aa > 1 ? Math.max(scale, 1) : scale, w = Math.max(2, Math.round(cv.clientWidth * k)), h = Math.max(2, Math.round(cv.clientHeight * k));
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  gl.viewport(0, 0, w, h); gl.uniform2f(uR, w, h); gl.uniform4f(uL, now[0], now[1], Math.max(-.05, Math.min(.05, (eye[0] - now[0]) * .16)), Math.max(-.04, Math.min(.04, -(eye[1] - now[1]) * .16))); gl.uniform1f(uI, lid); gl.uniform1f(uA, aa); gl.uniform1f(uT, tilt); gl.uniform1f(uD, led); gl.uniform1f(uN, night); gl.drawArrays(gl.TRIANGLES, 0, 3);
  cv.classList.add('on');
};
const tick = t => {
  raf = 0; if (!seen || document.hidden || dead) return;
  const dt = Math.min(.05, (t - last) / 1000 || .016); if (last && t - last < 400 || last && moving) { slow = slow * .9 + (t - last) * .1; if (t - last > 250) busy += 4; if (slow > 30 && ++busy > 12 && scale > .6) { scale *= slow > 90 ? .6 : .85; busy = slow > 90 ? 9 : 0; slow = 16; } } last = t;
  if (scale <= .6 && slow > 90 && !window.faceForce) { dead = true; cv.classList.remove('on'); return; } // 그래도 느리면 정지 그림으로 돌아간다
  for (let i = 0; i < 2; i++) { eye[i] += (goal[i] - eye[i]) * (1 - Math.exp(-dt * (quick ? 26 : 14))); now[i] += (goal[i] * .9 - now[i]) * (1 - Math.exp(-dt * (quick ? 11 : 4.5))); }
  if (quick) { const k = Math.min(1, (t - quick) / 220); night = Math.max(base, k * k * (3 - 2 * k)); }
  tilt += (lean - tilt) * (1 - Math.exp(-dt * 6));
  if (open) { // 불이 꺼지고 나서 눈을 뜬다
    const k = (t - open) / (quick ? 170 : 520); lid = k <= 0 ? .001 : k >= 1 ? (open = 0, 1) : 1 - (1 - k) ** 3; }
  else if (blink) { const k = (t - blink) / 190; lid = k >= 1 ? (blink = 0, 1) : Math.max(.06, Math.abs(1 - 2 * k)); }
  const move = Math.hypot(goal[0] * .9 - now[0], goal[1] * .9 - now[1]) + Math.hypot(goal[0] - eye[0], goal[1] - eye[1]) + Math.abs(lean - tilt);
  if (move > .004 || blink || open || quick) { still = 0; draw(1); moving = true; wake(); } else if (!still) { still = 1; draw(2); last = 0; moving = false; }
};
const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
const aim = (x, y) => { if (quick) return; const r = cv.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height * .42; goal = [Math.atan(dx / 380) * .92, Math.atan(dy / 420) * .42]; idle = performance.now(); wake(); };
addEventListener('pointermove', e => aim(e.clientX, e.clientY), { passive: true }); addEventListener('pointerdown', e => aim(e.clientX, e.clientY), { passive: true });
cv.addEventListener('click', () => { lean = lean ? 0 : (goal[0] > 0 ? -.38 : .38); blink = performance.now(); wake(); });
new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) { still = 0; last = 0; wake(); } }).observe(cv);
new ResizeObserver(() => { still = 0; wake(); }).observe(cv);
document.addEventListener('visibilitychange', () => { still = 0; last = 0; wake(); });
if (!calm) setInterval(() => { if (!seen || document.hidden) return; blink = performance.now(); led = Math.floor(Math.random() * 8); if (!quick && performance.now() - idle > 6000) { goal = [(Math.random() - .58) * 1.7, (Math.random() - .5) * .3]; lean = 0; } wake(); }, 4200);
// 화면 모드가 바뀌면 app.js 가 알려 준다. 어두워질 때는 눈을 감고 있다가 뜬다
addEventListener('mode', e => { base = night = e.detail ? 1 : 0; still = 0; if (night && !calm) { open = performance.now() + 420; lid = .001; blink = 0; } else { open = 0; lid = 1; if (!calm) blink = performance.now(); } if (seen && !dead) draw(1); wake(); });
// 글을 고르면(spell.js): 눈을 감았다가 그 글을 보며 뜬다. 두 눈이 다 보이게 고개는 조금만 돌린다
const fire = (x, y) => { aim(x, y); goal = [Math.max(-.56, Math.min(.56, goal[0])), Math.max(-.2, Math.min(.34, goal[1]))]; lean = 0; blink = 0; quick = performance.now(); open = quick + 210; lid = .001; still = 0; wake(); };
window.face = { aim, fire, rest: () => { if (!quick) return; quick = open = 0; lid = 1; night = base; still = 0; wake(); }, look: () => dead ? null : [now[0], now[1], tilt], night: v => { base = night = v; }, draw: (x, y, aa, s, z = 0) => { tilt = lean = z; goal = [x, y]; now = [x * .9, y * .9]; eye = [x, y]; if (s) scale = s; draw(aa); return cv.toDataURL('image/png'); } };
draw(1); wake();
};
ready();
})();
