const N = ['#FFFFFF', '#F6F7FA', '#ECEEF3', '#DCE0E8', '#C2C8D4', '#949DAF', '#6A7489', '#515B70', '#242C3E', '#151B2A', '#0C111C'];
const A = ['#EDF2FF', '#D9E3FF', '#93AEFF', '#6388FA', '#3D66F0', '#2449D0', '#1B38A6', '#172E82'];
const W = ['#FFF6E8', '#FDE8C8', '#F7C27C', '#E8973A', '#96540F'];
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
uniform vec2 size,tilt,off;uniform float level,slosh,wave,ss,dark,mode,fill;uniform vec3 cA,cB,cC,cW,cS;
const vec3 L=vec3(-.5883,.6472,.4849);const vec3 BC=vec3(-1.,.8,0.);const float BR=.4;const float RO=.5;const float RI=.432;float px=.004;
float j2(vec2 p){p.y+=.55;if(p.y<0.)return abs(length(p)-1.);return min(length(p-vec2(1.,clamp(p.y,0.,2.4))),length(p-vec2(-1.,clamp(p.y,0.,.3))));}
float tube(vec3 p,float r){return length(vec2(j2(p.xy),p.z))-r;}
float surf(vec3 p){float m=length(vec2(j2(p.xy),p.z))/RI;return level-slosh*p.x+wave*sin(p.x*7.)+.03*m*m*m*m;}
float liq(vec3 p){return max(tube(p,RI),(p.y-surf(p))*.85);}
vec3 nT(vec3 p){vec2 e=vec2(.002,0.);return normalize(vec3(tube(p+e.xyy,RO)-tube(p-e.xyy,RO),tube(p+e.yxy,RO)-tube(p-e.yxy,RO),tube(p+e.yyx,RO)-tube(p-e.yyx,RO)));}
vec3 nL(vec3 p){vec2 e=vec2(.003,0.);return normalize(vec3(liq(p+e.xyy)-liq(p-e.xyy),liq(p+e.yxy)-liq(p-e.yxy),liq(p+e.yyx)-liq(p-e.yyx)));}
float win(vec3 d){float k=dot(d,L);if(k<=0.)return 0.;vec3 X=normalize(cross(vec3(0.,1.,0.),L)),Y=cross(L,X);vec2 u=vec2(dot(d,X),dot(d,Y))/k;vec2 b=smoothstep(vec2(.34,.53),vec2(.22,.39),abs(u));return b.x*b.y;}
vec3 env(vec3 d){vec3 b=mix(vec3(.36,.43,.58),vec3(.95,.97,1.),smoothstep(-.7,.9,d.y));b=mix(b,cW,.35*smoothstep(.2,1.,dot(d,L)));return mix(b,b*.45,dark);}
vec4 over(vec4 a,vec4 b){return a+b*(1.-a.a);}
vec4 ball(vec3 ro,vec3 rd,vec2 q){
 float db=length(q-BC.xy)-BR;
 float halo=exp(-max(db,0.)*5.)*(1.-smoothstep(.1,.75,db))*mix(.2,.3,dark);vec4 bg=vec4(cW*halo,halo);
 vec3 oc=ro-BC;float b=dot(oc,rd),c=dot(oc,oc)-BR*BR,h=b*b-c,cv=clamp(.5+(BR-sqrt(max(dot(oc,oc)-b*b,0.)))/px,0.,1.);if(cv<=0.)return bg;h=max(h,0.);
 vec3 p=ro+rd*(-b-sqrt(h)),n=normalize(p-BC);float nv=max(dot(n,-rd),0.),lit=dot(n,L);
 // бурштин: світло входить зліва згори, збирається всередині справа внизу
 vec3 deep=vec3(.86,.43,.09),mid=vec3(.97,.65,.25),hot=vec3(1.,.86,.55);
 vec3 col=mix(deep,mid,smoothstep(-.05,.85,nv));
 float back=smoothstep(.0,.95,dot(n,normalize(vec3(.62,-.68,.38))));
 col=mix(col,hot,back*back*.85);
 col=mix(col,hot,.32*smoothstep(.2,1.,lit));
 float F=.03+.97*pow(1.-nv,5.);col=mix(col,mix(env(reflect(rd,n)),hot,.45),F*.55);
 col+=vec3(1.,.8,.5)*.1*pow(1.-nv,2.)*back;
 float sp=win(reflect(rd,n));col=mix(col,vec3(1.,.99,.96),sp*.88);
 return over(vec4(min(col,1.)*cv,cv),bg);}
vec4 body(vec3 ro,vec3 rd,vec2 q){
 vec2 g=q-vec2(.46,-.5);float jd=j2(g),ds=jd-RO;
 float wet=fill*(1.-smoothstep(-.3,.25,g.y-level));
 float sh=(1.-smoothstep(-.5,.42,ds))*mix(mix(.07,.17,wet),mix(.22,.42,wet),dark);
 sh+=.05*(1.-wet)*exp(-pow((jd-.46)/.07,2.))*(1.-dark);
 vec4 bg=vec4(cS*sh,sh);
 // каустика: синє світло, зібране під вигином
 float core=(1.-smoothstep(-.02,.44,jd))*wet;float focus=exp(-pow((jd-.1)/.13,2.))*wet*smoothstep(.2,-1.5,g.y);
 float ca=core*mix(.26,.34,dark)+focus*mix(.24,.1,dark);vec3 cc=mix(cA,cC,clamp(focus*.75,0.,1.));bg=over(vec4(cc*ca,ca),bg);
 // тепла тінь бурштину
 float db=length(q-vec2(.4,-.44)-BC.xy)-BR;float bs=1.-smoothstep(-.42,.4,db);float wa=bs*mix(.3,.2,dark);bg=over(vec4(cW*vec3(.95,.86,.72)*wa,wa),bg);
 if(j2(q)>.9)return bg;
 float t=2.,dm=9.;vec3 p=ro,w0;for(int i=0;i<96;i++){w0=ro+rd*t;float d=tube(w0,RO);if(d<dm){dm=d;p=w0;}if(d<.0008)break;t+=d;if(t>7.)break;}
 float cv=1.-smoothstep(.0008,.0008+px,dm);if(cv<=0.)return bg;
 vec3 n=nT(p);float nv=max(dot(n,-rd),0.);float F=.03+.97*pow(1.-nv,5.);vec3 r=reflect(rd,n),rr=refract(rd,n,.88);float s=.02,h2=0.,best=9.;vec3 k,kk;
 if(fill>0.){for(int i=0;i<96;i++){kk=p+rr*s;float d=liq(kk);if(d<best){best=d;k=kk;}if(d<.0008)break;s+=max(d,.0016);if(s>1.3)break;}h2=1.-smoothstep(.001,.001+px*1.25,best);}
 vec4 o=bg;
 if(h2>.004){vec3 m=nL(k);float below=surf(k)-k.y;float df=dot(m,L)*.5+.5,dp=clamp((level-k.y)/2.4,0.,1.);
  vec3 c=mix(cA,cB,dp*.6);c=mix(c*vec3(.44,.46,.68),c,smoothstep(.05,.85,df));c=mix(c,cC,.5*smoothstep(.7,1.,df));c=mix(c,cC,.3*pow(1.-max(dot(m,-rd),0.),2.));
  vec3 c0=c;float tp=1.-smoothstep(.012-px*.5,.012+px*.5,below);{float gx=exp(-pow((k.x-sign(k.x)+.14+slosh*2.2)/.15,2.));c0=mix(mix(cA,cC,.8),vec3(1.),.2+.6*gx);}
  {float gx=exp(-pow((k.x-sign(k.x)+.14+slosh*2.2)/.2,2.));c=mix(c,mix(cC,vec3(1.),.5*gx),(.35+.4*gx)*(1.-smoothstep(0.,.07,below)));}c=mix(c,c0,tp);
  o=over(vec4(c*h2,h2),bg);}
 float w=j2(p.xy)/RO;float wall=smoothstep(.85,.885,w)*(1.-smoothstep(.885,.93,w));
 float ga=.025+.10*wall;vec3 gc=mix(vec3(.90,.94,1.),mix(vec3(.55,.64,.84),vec3(.5,.6,.85),dark),wall);o=over(vec4(gc*ga,ga),o);
 // Френель: чіткий тонкий край
 float fr=smoothstep(.80,.98,1.-nv);vec3 fc=mix(mix(vec3(.47,.56,.76),vec3(.52,.62,.88),dark),env(r),.35);float fa=fr*mix(.62,.5,dark);o=over(vec4(fc*fa,fa),o);
 float side=smoothstep(.05,.95,dot(normalize(n.xy+1e-4),normalize(L.xy)));
 float e=side*smoothstep(.55,.8,1.-nv)*(1.-smoothstep(.9,1.,1.-nv))*.9;o=over(vec4(vec3(1.,.985,.95)*e,e),o);
 float am=pow(max(dot(n,normalize(BC-p)),0.),6.)*.4;o=over(vec4(cW*am,am),o);
 float sp=win(r)*.8;o=over(vec4(vec3(1.,.99,.965)*sp,sp),o);
 return mix(bg,o,cv);}
vec4 at(vec2 q){float a=tilt.x,b=tilt.y+.1;float cx=cos(a),sx=sin(a),cy=cos(b),sy=sin(b);
 mat3 R=mat3(cx,0.,-sx,0.,1.,0.,sx,0.,cx)*mat3(1.,0.,0.,0.,cy,-sy,0.,sy,cy);vec3 ro=R*vec3(q,4.),rd=R*vec3(0.,0.,-1.);return mode>.5?ball(ro,rd,q):body(ro,rd,q);}
void main(){float u=5.3/min(size.y,size.x*1.3);vec2 f=gl_FragCoord.xy-.5*size;vec4 c;
 c=vec4(0.);px=u/sqrt(ss);
 for(int i=0;i<16;i++){if(float(i)>=ss)break;c+=at((f+fract(float(i)*vec2(.7548777,.5698403)+.5)-.5)*u+off);}c/=ss;
 float z=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;gl_FragColor=c.a>.001&&c.a<.999?clamp(c+z,0.,1.):c;}`;
// Рівень рідини за об'ємом, а не за висотою
const TOTAL = Math.PI + 2.7;
const height = (f) => { const t = f * TOTAL; return (t < Math.PI ? -Math.cos(t / 2) : t < Math.PI + 0.6 ? (t - Math.PI) / 2 : 0.3 + (t - Math.PI - 0.6)) - 0.55; };
const levelFor = (f) => (f < 0.06 ? -2.02 + (height(0.06) + 2.02) * Math.max(0, f) / 0.06 : f > 0.94 ? height(0.94) + (2.4 - height(0.94)) * Math.min(1, (f - 0.94) / 0.06) : height(f));

// Один WebGL-рендер на всі колби: кадр переноситься у звичайні 2D-полотна, тому не зникає на знімках
const Lab = {
  users: new Set(), ok: false, tried: false,
  init() {
    if (this.tried) return; this.tried = true;
    const cv = this.cv = document.createElement('canvas'); cv.width = cv.height = 2;
    const gl = this.gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; this.all(); });
    cv.addEventListener('webglcontextrestored', () => { this.setup(); this.all(); });
    this.setup();
  },
  all() { this.users.forEach((v) => v.draw(false)); },
  setup() {
    const gl = this.gl, mk = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
    const pr = gl.createProgram(); gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { this.ok = false; return; }
    gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; ['size', 'level', 'slosh', 'wave', 'ss', 'dark', 'mode', 'fill', 'tilt', 'off', 'cA', 'cB', 'cC', 'cW', 'cS'].forEach((k) => { this.u[k] = gl.getUniformLocation(pr, k); });
    this.ok = true;
  },
  room(w, h) { const c = this.cv; if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } this.gl.viewport(0, 0, w, h); },
  copy(to, w, h) { if (to.width !== w || to.height !== h) { to.width = w; to.height = h; } const c = to.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(this.cv, 0, this.cv.height - h, w, h, 0, 0, w, h); }
};
// Та сама колба без WebGL: пласка, але з правильним рівнем
const plain = (cv, ball, w, h, off, level, full, dark) => {
  for (const c of [cv, ball]) { if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
  const k = Math.min(h, w * 1.3) / 5.3, X = (x) => (x - off[0]) * k + w / 2, Y = (y) => h / 2 - (y - off[1]) * k, c = cv.getContext('2d'), b = ball.getContext('2d');
  const path = () => { c.beginPath(); c.moveTo(X(1), Y(1.85)); c.lineTo(X(1), Y(-0.55)); c.arc(X(0), Y(-0.55), k, 0, Math.PI); c.lineTo(X(-1), Y(-0.25)); };
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); c.lineCap = 'round';
  path(); c.lineWidth = k; c.strokeStyle = dark ? 'rgba(147,174,255,.34)' : 'rgba(81,91,112,.34)'; c.stroke();
  path(); c.lineWidth = k * 0.95; c.strokeStyle = dark ? '#1C2333' : '#F1F4FB'; c.stroke();
  if (full) { c.save(); c.beginPath(); c.rect(0, Y(level), w, h); c.clip(); path(); c.lineWidth = k * 0.87; const g = c.createLinearGradient(X(-1), 0, X(1.4), 0); g.addColorStop(0, A[4]); g.addColorStop(1, A[5]); c.strokeStyle = g; c.stroke(); c.restore(); }
  b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, w, h); const r = b.createRadialGradient(X(-0.9), Y(0.68), 0, X(-1), Y(0.8), 0.42 * k); r.addColorStop(0, '#FFD98C'); r.addColorStop(1, W[3]); b.fillStyle = r; b.beginPath(); b.arc(X(-1), Y(0.8), 0.4 * k, 0, 7); b.fill();
};
// Щільність полотна: не менше 2 точок на піксель, навіть на звичайному екрані й під час руху
const dense = () => Math.max(2, Math.min(window.devicePixelRatio || 1, 2.5));
// Одна 3D-сцена: малює лише тоді, коли щось рухається
class Vessel {
  constructor(cv, ball, opt) {
    this.cv = cv; this.ball = ball; this.opt = opt; this.goal = opt.part; this.f = opt.part; this.v = 0; this.s = 0; this.sv = 0; this.t = [0, 0]; this.tv = [0, 0]; this.want = [0, 0]; this.seen = true; this.slow = 0; this.lite = false; this.odd = false;
    Lab.init(); Lab.users.add(this);
    this.ro = new ResizeObserver(() => { if (!this.raf) this.draw(false); }); this.ro.observe(cv);
    this.zoom = () => { if (dense() !== this.dens && !this.raf) this.draw(false); }; window.addEventListener('resize', this.zoom);
    this.io = new IntersectionObserver((l) => { this.seen = l[l.length - 1].isIntersecting; ball.style.animationPlayState = this.seen ? 'running' : 'paused'; if (this.seen) this.kick(); }); this.io.observe(cv);
    this.draw(false);
  }
  dispose() { Lab.users.delete(this); cancelAnimationFrame(this.raf); window.removeEventListener('resize', this.zoom); if (this.ro) { this.ro.disconnect(); this.io.disconnect(); } }
  set(part) { if (part === this.goal) return; this.goal = part; if (this.seen) this.kick(); else { this.f = part; this.draw(false); } }
  lean(x, y) { if (this.opt.calm) return; this.want = [x, y]; this.kick(); }
  kick() { if (!this.raf && this.seen) this.raf = requestAnimationFrame((n) => this.frame(n)); }
  step(dt) {
    if (this.opt.calm) { this.f = this.goal; return false; }
    for (let n = Math.max(1, Math.round(dt * 240)), h = dt / n; n > 0; n--) {
      const a = 90 * (this.goal - this.f) - 12 * this.v; this.v += a * h; this.f += this.v * h;
      this.sv += (-55 * this.s - 2.6 * this.sv + a * 0.32) * h;
      for (const i of [0, 1]) { const b = 70 * (this.want[i] - this.t[i]) - 15 * this.tv[i]; this.tv[i] += b * h; this.t[i] += this.tv[i] * h; if (!i) this.sv += b * h * 0.12; }
      this.s += this.sv * h;
    }
    this.s = Math.max(-0.2, Math.min(0.2, this.s));
    const rest = Math.abs(this.goal - this.f) + Math.abs(this.v) * 0.1 < 5e-4 && Math.abs(this.s) + Math.abs(this.sv) * 0.1 < 2e-3 && this.t.every((x, i) => Math.abs(x - this.want[i]) + Math.abs(this.tv[i]) * 0.1 < 5e-4);
    if (rest) { this.f = this.goal; this.v = this.s = this.sv = 0; this.t = [...this.want]; this.tv = [0, 0]; }
    return !rest;
  }
  frame(now) {
    this.raf = 0;
    const dt = this.last ? (now - this.last) / 1000 : 1 / 60, moving = this.step(Math.min(0.05, Math.max(0.001, dt)));
    // слабка відеокарта: у русі малюємо кожен другий кадр і з меншою кількістю проб, роздільність не змінюється
    if (this.last && moving && !this.lite) { this.slow = this.slow * 0.8 + (dt > 0.024 ? 0.2 : 0); this.lite = this.slow > 0.6; }
    this.last = moving ? now : 0;
    this.odd = !this.odd;
    if (!moving || !this.lite || this.odd) this.draw(moving);
    if (moving) this.kick();
  }
  draw(moving) {
    const gl = Lab.gl, cv = this.cv, d = this.dens = dense(), cs = getComputedStyle(cv), w = Math.round((parseFloat(cs.width) || 0) * d), h = Math.round((parseFloat(cs.height) || 0) * d);
    if (!w || !h) return;
    const f = Math.max(0, Math.min(1, this.f)), off = cv.clientWidth < 480 ? this.opt.small || [0.2, 0] : this.opt.off;
    if (!Lab.ok) { plain(cv, this.ball, w, h, off, levelFor(f), f > 0.001, this.opt.dark()); this.ballKey = ''; return; }
    Lab.room(w, h);
    const u = Lab.u, dark = this.opt.dark(), set = (k, hex) => gl.uniform3fv(u[k], rgb(hex).map((x) => x / 255));
    gl.uniform2f(u.size, w, h); gl.uniform2f(u.off, off[0], off[1]); gl.uniform2f(u.tilt, this.t[0], this.t[1]); gl.uniform1f(u.ss, moving ? (this.lite ? 1 : 2) : cv.clientWidth < 300 ? 9 : 5); gl.uniform1f(u.dark, dark ? 1 : 0);
    gl.uniform1f(u.level, levelFor(Math.max(0, Math.min(1, this.f)))); gl.uniform1f(u.fill, this.f > 0.001 ? 1 : 0); gl.uniform1f(u.slosh, this.s); gl.uniform1f(u.wave, this.sv * 0.018);
    set('cA', A[4]); set('cB', A[6]); set('cC', A[2]); set('cW', W[3]); set('cS', dark ? '#000000' : N[9]);
    const key = [w, h, dark, moving, this.t].join();
    if (key !== this.ballKey) { this.ballKey = key; gl.uniform1f(u.mode, 1); gl.drawArrays(gl.TRIANGLES, 0, 3); Lab.copy(this.ball, w, h); }
    gl.uniform1f(u.mode, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); Lab.copy(cv, w, h);
  }
}

export { Vessel };
