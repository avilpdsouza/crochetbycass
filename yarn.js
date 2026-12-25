/* Yarn in WebGL2, no libraries. One engine draws everything woolly:
   the blanket (a tube per stitch, bent in the vertex shader), the working thread and the ball. */
(() => {
/* ---------- maths ---------- */
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; };
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c*4+r] = a[r]*b[c*4] + a[4+r]*b[c*4+1] + a[8+r]*b[c*4+2] + a[12+r]*b[c*4+3]; return o; };
const persp = (fov, as, n, f) => { const t = 1/Math.tan(fov/2); return new Float32Array([t/as,0,0,0, 0,t,0,0, 0,0,(f+n)/(n-f),-1, 0,0,2*f*n/(n-f),0]); };
const ortho = (w, h, n, f) => new Float32Array([1/w,0,0,0, 0,1/h,0,0, 0,0,-2/(f-n),0, 0,0,-(f+n)/(f-n),1]);
const look = (e, t, u) => { const z = norm(sub(e, t)), x = norm(cross(u, z)), y = cross(z, x); return new Float32Array([x[0],y[0],z[0],0, x[1],y[1],z[1],0, x[2],y[2],z[2],0, -dot(x,e),-dot(y,e),-dot(z,e),1]); };
const rotate = (x, y, z) => { const [a,b,c] = [x,y,z].map(Math.cos), [d,e,f] = [x,y,z].map(Math.sin);
  const X = new Float32Array([1,0,0,0, 0,a,d,0, 0,-d,a,0, 0,0,0,1]), Y = new Float32Array([b,0,-e,0, 0,1,0,0, e,0,b,0, 0,0,0,1]), Z = new Float32Array([c,f,0,0, -f,c,0,0, 0,0,1,0, 0,0,0,1]);
  return mul(Y, mul(X, Z)); };
const apply = (m, p) => [m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12], m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13], m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const t = clamp((x-a)/(b-a)); return t*t*(3-2*t); };

/* ---------- wool tile: soft pile at a few sizes, made once. rg = slope, b = height, a = fibres, spread evenly from 0 to 1 ---------- */
let TILE;
function bake(n = 256) {
  if (TILE) return TILE;
  const N = n*n, W = n - 1, src = new Float32Array(N); let seed = 11; for (let i = 0; i < N; i++) src[i] = (seed = (seed*16807) % 2147483647)/2147483647;
  const t = new Float32Array(N), blur = (p, r) => { const k = 1/(2*r+1); for (let y = 0; y < n; y++) { const o = y*n; let a = 0; for (let i = -r; i <= r; i++) a += p[o+(i&W)]; for (let x = 0; x < n; x++) { t[o+x] = a*k; a += p[o+((x+r+1)&W)] - p[o+((x-r)&W)]; } }
    for (let x = 0; x < n; x++) { let a = 0; for (let i = -r; i <= r; i++) a += t[(i&W)*n+x]; for (let y = 0; y < n; y++) { p[y*n+x] = a*k; a += t[((y+r+1)&W)*n+x] - t[((y-r)&W)*n+x]; } } };
  const pile = (r, sx, sy) => { const p = new Float32Array(N); for (let y = 0; y < n; y++) { const o = y*n, q = ((y+sy)&W)*n; for (let x = 0; x < n; x++) p[o+x] = src[q+((x+sx)&W)]; } blur(p, r); blur(p, r); blur(p, r); let m = 0, v = 0; for (let i = 0; i < N; i++) m += p[i]; m /= N; for (let i = 0; i < N; i++) { const q = p[i] - m; v += q*q; } v = 1/Math.sqrt(v/N); for (let i = 0; i < N; i++) p[i] = (p[i] - m)*v; return p; };
  const A = pile(1, 0, 0), B = pile(2, 97, 31), C = pile(4, 41, 173), D = pile(9, 203, 113), F = pile(1, 139, 67), H = new Float32Array(N);
  for (let i = 0; i < N; i++) { const tuft = Math.max(0, B[i] + .25); H[i] = .5 + .05*A[i] + .064*tuft*tuft*.75 + .058*C[i] + .05*D[i] - .03; }
  const even = v => .5 + .5*Math.tanh(v*.92), d = new Uint8Array(n*n*4), at = (x, y) => H[(y&W)*n + (x&W)];
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++) { const e = v => clamp(127.5 + v*350, 0, 255);
    d[i++] = e(at(x+1,y) - at(x-1,y)); d[i++] = e(at(x,y+1) - at(x,y-1)); d[i++] = clamp(H[y*n+x])*255; d[i++] = even(F[y*n+x]*.75 + B[y*n+x]*.5)*255; }
  return TILE = { n, d };
}

/* ---------- shaders ---------- */
const STITCH = `
uniform mat4 uModel; uniform vec2 uGrid; uniform float uTime, uWave, uRoll, uHead, uGust, uScale, uFat, uLift, uGrow; uniform vec4 uDent, uBend;
const float TAU = 6.2831853, RH = .78, A = .2, H = .84, D = .22, K = .17;
vec2 half2(){ return vec2(uGrid.x, uGrid.y*RH)*uScale*.5; }
vec3 sheet(vec2 p){
  vec2 hs = half2(); float t = uTime;
  float z = sin(p.x*1.35 + p.y*.9 + t*.55)*.5 + sin(p.x*2.3 - p.y*1.5 - t*.42)*.24 + sin(p.y*3.1 + p.x*.6 + t*.8)*.13;
  z *= uWave;
  float g = p.x*.7 - p.y*.75 + 3.2 - uGust*7.4;
  z += exp(-g*g*1.5)*.62*smoothstep(0., .12, uGust)*(1. - smoothstep(.85, 1., uGust));
  if(abs(uDent.z) > .0005){ vec2 dd = (p - uDent.xy)/uDent.w; float d2 = dot(dd, dd), d1 = sqrt(d2), e = exp(-d2); z += uDent.z*(.34*exp(-(d1 - 1.75)*(d1 - 1.75)*1.9) - e); p -= dd*uDent.w*uDent.z*.55*exp(-d2*.5); }
  vec3 q = vec3(p, z); q.xy *= 1. - uWave*.035;
  float c = max(0., (p.x/hs.x + p.y/hs.y) - .9);
  q.z += uLift*c*c*1.1; q.xy -= uLift*c*c*.42;
  if(uRoll > .001){
    float y0 = mix(hs.y*1.01, -hs.y*.8, uRoll), l = p.y - y0;
    if(l > 0.){ float th = .2, L = hs.y - y0, Ro = sqrt(.012 + L*th/3.14159), rho = sqrt(max(.0016, Ro*Ro - l*th/3.14159)), a = TAU*(Ro - rho)/th;
      q.y = y0 + rho*sin(a); q.z = Ro - rho*cos(a) + z*.15*exp(-l*4.); }
  }
  /* over the back of a couch, across the seat and down the front. x: where the back ends, y: how far round it goes, z: where the seat starts, w: where it ends */
  if(uBend.y > .001){
    const float r = .13, r2 = .24, a2 = 1.42; float l = hs.y - p.y, u = uBend.x - l; vec2 o = vec2(u, 0.), n = vec2(0., 1.);
    if(u > 0.){ float f = min(u/r, uBend.y), w = u - r*f; o = vec2(r*sin(f) + cos(f)*w, -r*(1. - cos(f)) - sin(f)*w); n = vec2(sin(f), cos(f)); }
    else if(l > uBend.z){ float v = min(l, uBend.w) - uBend.z, f = min(v/r2, a2), w = v - r2*f; o = vec2(uBend.x - uBend.z - r2*sin(f) - cos(f)*w, r2*(1. - cos(f)) + sin(f)*w); n = vec2(sin(f), cos(f));
      if(l > uBend.w){ float g = min((l - uBend.w)/r, a2 + .06), e = f - g, k = l - uBend.w - r*g; o += vec2(r*(sin(e) - sin(f)) - cos(e)*k, r*(cos(e) - cos(f)) + sin(e)*k); n = vec2(sin(e), cos(e)); } }
    q.yz = o + n*z;
  }
  return q;
}
/* a point on the tube of one stitch. The thread is laid in order, back and forth: whatever lies past uHead is not there yet */
void stitch(vec2 ta, vec3 inst, float bump, out vec3 P, out vec3 N, out vec3 Tn, out vec3 Wn, out vec4 info){
  float c = inst.x, r = inst.y, odd = mod(r, 2.), k = odd < .5 ? c : uGrid.x - 1. - c, base = r*uGrid.x + k;
  float tl = min(odd < .5 ? ta.x : 1. - ta.x, clamp(uHead - base, 0., 1.)), x = odd < .5 ? tl : 1. - tl;
  float age = uHead - base - tl, tip = clamp(age/.085, 0., 1.), cap = sqrt(max(0., 1. - (1. - tip)*(1. - tip))), loose = exp(-max(age, 0.)*.62);
  float t = x*TAU, hh = H*(1. + .16*loose);
  vec3 p = vec3(c + x + A*sin(2.*t), r*RH - hh*cos(t) + sin(inst.z*17.)*.018, -D*cos(2.*t) + K*cos(t));
  vec3 d = vec3(1./TAU + 2.*A*cos(2.*t), hh*sin(t), 2.*D*sin(2.*t) - K*sin(t));
  vec3 T = normalize(d), S = normalize(cross(T, vec3(0,0,1))), B = cross(S, T);
  float leg = sin(t)*sin(t), rad = uFat*(.84 + .2*leg + .02*sin(t*5. + inst.z*9.))*cap;
  vec3 o = S*cos(ta.y) + B*sin(ta.y);
  p += o*(rad*(1. + bump) + uGrow*cap);
  info = vec4(p.z, o.z, leg, r);
  p.z += loose*.42; p.y += loose*.2;
  vec2 xy = p.xy*uScale - half2(); float eps = .012;
  vec3 s0 = sheet(xy), U = normalize(sheet(xy + vec2(eps,0)) - s0), V = normalize(sheet(xy + vec2(0,eps)) - s0), W = normalize(cross(U, V));
  P = (uModel*vec4(s0 + W*p.z*uScale, 1.)).xyz; mat3 M = mat3(uModel);
  N = M*(U*o.x + V*o.y + W*o.z); Tn = M*(U*T.x + V*T.y + W*T.z); Wn = M*W;
}
`;
const GOBO = `uniform vec4 uGobo; uniform vec2 uGobo2;
float gobo(vec2 l){ if(uGobo.x < .002) return 1.; vec2 q = (l*uGobo2 - uGobo.yz)/uGobo.w; float e = .05, o = smoothstep(1. + e, 1. - e, abs(q.x))*smoothstep(1.5 + e, 1.5 - e, abs(q.y)); o *= smoothstep(.02, .1, abs(q.x))*smoothstep(.02, .1, abs(abs(q.y) - .5)); return mix(1., o, uGobo.x); }
`;
const HEAD = '#version 300 es\nprecision highp float; precision highp sampler2D;\n';
const OUT = 'out vec3 vP, vN, vT, vCol; out vec2 vUV; out vec4 vS, vA;\n';
const BLANKET_VS = HEAD + STITCH + `
layout(location=0) in vec2 aTA; layout(location=1) in vec3 aInst;
uniform mat4 uVP, uLVP; uniform vec3 uEye; uniform sampler2D uPalA, uPalB, uTile; uniform float uMix, uBump, uKnit;
${OUT}
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f *= f*(3. - 2.*f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
/* the colour at one point of the yarn. u counts stitches along it, in the order they're made. Plain colours stop at the first line */
float gCol;
vec3 pal(sampler2D s, float r, float u, float a){
  int x = int(clamp(r, 0., uGrid.y - 1.)); vec4 c = texelFetch(s, ivec2(x, 0), 0); float t = floor(255.5 - c.a*255.); if(t < .5) return c.rgb;
  if(t > 5.5 && t < 6.5) return mod(floor(gCol/4.), 2.) < .5 ? c.rgb : texelFetch(s, ivec2(x, 1), 0).rgb;
  vec4 b = texelFetch(s, ivec2(x, 1), 0); float n = floor(255.5 - b.a*255.), w = vn(vec2(u*9., a*1.1 + 3.));
  if(t < 1.5) return mix(c.rgb, b.rgb, smoothstep(.15, .95, w*.6 + vn(vec2(u*31., a*2.3))*.5));
  if(t > 3.5 && t < 4.5) return mix(c.rgb, b.rgb, smoothstep(.34, .78, vn(vec2(u*13., a*2.9))*.55 + vn(vec2(u*47., a*3.7))*.45));
  if(t > 2.5 && t < 3.5){ float m = vn(vec2(u*1.15, a*.32 + 7.)) + (vn(vec2(u*8., a*1.6)) - .5)*.34, k = smoothstep(.66, .74, m); return mix(c.rgb, n > 2.5 ? mix(texelFetch(s, ivec2(x, 2), 0).rgb, b.rgb, smoothstep(.7, .8, m)) : b.rgb, k); }
  float q = t > 4.5 ? u*1.5 + w*.9 : u*.58 + w*.2, i = floor(q), f = smoothstep(t > 4.5 ? .1 : .36, t > 4.5 ? .9 : .64, fract(q)), j = floor(pow(h1(i), 1.5)*n), k = floor(pow(h1(i + 1.), 1.5)*n);
  return mix(texelFetch(s, ivec2(x, int(j)), 0).rgb, texelFetch(s, ivec2(x, int(k)), 0).rgb, f);
}
void main(){
  gCol = aInst.x; vec3 W; vUV = vec2((aInst.x + aTA.x)*2. + aInst.y*.37, aTA.y/6.2831853 + aInst.z);
  float b = uBump > 0. ? uBump*(textureLod(uTile, vUV, 1.).b - .5) : 0.;
  vec4 f; stitch(aTA, aInst, b, vP, vN, vT, W, f);
  float face = dot(W, uEye - vP) < 0. ? -1. : 1.;
  vA = vec4(f.x*face, f.y*face, face > 0. ? f.z : 1. - f.z*.6, 1.);
  float sw = smoothstep(0., .16, uMix*1.16 - ((aInst.x + aTA.x)/uGrid.x + aInst.y/uGrid.y)*.5);
  if(uKnit > -.5){ float od = mod(aInst.y, 2.); sw = aInst.y*uGrid.x + (od < .5 ? aInst.x + aTA.x : uGrid.x - aInst.x - aTA.x) < uKnit ? 1. : 0.; } float od2 = mod(aInst.y, 2.), yu = aInst.y*uGrid.x + (od2 < .5 ? aInst.x + aTA.x : uGrid.x - aInst.x - aTA.x); vCol = sw <= 0. ? pal(uPalA, f.w, yu, aTA.y) : sw >= 1. ? pal(uPalB, f.w, yu, aTA.y) : mix(pal(uPalA, f.w, yu, aTA.y), pal(uPalB, f.w, yu, aTA.y), sw); vCol = pow(vCol, vec3(2.2))*(.95 + .1*fract(aInst.z*7.3));
  vS = uLVP*vec4(vP + normalize(vN)*.011, 1.);
  gl_Position = uVP*vec4(vP, 1.);
}`;
const BLANKET_DEPTH = HEAD + STITCH + `
layout(location=0) in vec2 aTA; layout(location=1) in vec3 aInst; uniform mat4 uLVP; uniform sampler2D uTile; uniform float uBump;
void main(){ vec3 p, n, a, b; vec4 f; float q = uBump > 0. ? uBump*(textureLod(uTile, vec2((aInst.x + aTA.x)*2. + aInst.y*.37, aTA.y/6.2831853 + aInst.z), 1.).b - .5) : 0.;
  stitch(aTA, aInst, q, p, n, a, b, f); gl_Position = uLVP*vec4(p, 1.); }`;
/* thread: a tube along points held in a texture (xyz, radius). Three plies twisted round each other */
const PATH = `
uniform sampler2D uPath; uniform float uRow, uCount, uS0, uDs, uTwist, uPly, uPer, uCap, uGrow; uniform vec3 uRef;
vec4 at(int i){ return texelFetch(uPath, ivec2(clamp(i, 0, int(uCount) - 1), int(uRow)), 0); }
void strand(vec2 ta, out vec3 P, out vec3 o, out vec3 T, out vec3 S, out vec3 B, out float s, out float rad, out float ply){
  float x = ta.x*(uCount - 1.); int i = int(min(floor(x), uCount - 2.)); float f = x - float(i);
  vec4 a = at(i-1), b = at(i), c = at(i+1), d = at(i+2);
  vec4 p = .5*(2.*b + (c - a)*f + (2.*a - 5.*b + 4.*c - d)*f*f + (3.*b - a - 3.*c + d)*f*f*f);
  T = normalize(.5*((c - a) + 2.*(2.*a - 5.*b + 4.*c - d)*f + 3.*(3.*b - a - 3.*c + d)*f*f).xyz + vec3(1e-6, 0, 0));
  S = normalize(cross(T, uRef) + vec3(0, 1e-5, 0)); B = cross(S, T); s = uS0 + x*uDs;
  float end = min(uCap > .5 ? (uCount - 1. - x)*uDs : 1e6, uCap > 1.5 ? x*uDs : 1e6)/max(p.w, 1e-4), cap = end >= 1. ? 1. : sqrt(max(0., 1. - (1. - end)*(1. - end)));
  ply = 3.*(ta.y - s*uTwist); rad = p.w*(1. + uGrow - uPly*(.5 - .5*cos(ply)))*cap; o = S*cos(ta.y) + B*sin(ta.y); P = p.xyz + o*rad;
}
`;
const STRAND_VS = HEAD + PATH + `
layout(location=0) in vec2 aTA; uniform mat4 uVP, uLVP; uniform vec3 uColA, uColB; uniform float uFront, uBias; uniform sampler2D uTile; uniform float uBump;
${OUT}
void main(){ vec3 o, S, B; float s, r, ply; strand(aTA, vP, o, vT, S, B, s, r, ply);
  vUV = vec2(s*uPer, aTA.y/6.2831853 + s*uPer*.35); vP += o*r*uBump*(textureLod(uTile, vUV, 1.).b - .5);
  vec3 C = B*cos(aTA.y) - S*sin(aTA.y); float k = uPly*1.5*sin(ply);
  vN = normalize(o + C*k - vT*k*.5);
  vA = vec4(1., .25 + .75*dot(o, uRef), 1. - uPly*1.15*(.5 - .5*cos(ply)), 1.);
  vCol = mix(uColB, uColA, smoothstep(0., 1., (s - uFront)*uPer*.12 + .5));
  vS = uLVP*vec4(vP + normalize(vN)*uBias, 1.); gl_Position = uVP*vec4(vP, 1.); }`;
const STRAND_DEPTH = HEAD + PATH + `layout(location=0) in vec2 aTA; uniform mat4 uLVP; void main(){ vec3 P, o, T, S, B; float s, r, ply; strand(aTA, P, o, T, S, B, s, r, ply); gl_Position = uLVP*vec4(P, 1.); }`;
const RIB_VS = HEAD + PATH + `layout(location=0) in vec2 aTA; uniform mat4 uVP; uniform float uWide; uniform vec3 uOff; out vec2 vW; void main(){ float x = aTA.x*(uCount - 1.); int i = int(min(floor(x), uCount - 2.)); vec4 a = at(i), b = at(i+1), p = mix(a, b, x - float(i)); vec3 T = normalize(at(i+4).xyz - at(i-3).xyz + vec3(1e-7, 0, 0)), n = normalize(cross(T, uRef)); float e = aTA.x <= 0. ? -1. : aTA.x >= 1. ? 1. : 0., d = aTA.y < 3.1 ? -1. : 1.; vW = vec2(d, e); gl_Position = uVP*vec4(p.xyz + uOff + (n*d + T*e)*uWide, 1.); }`;
const RIB_FS = HEAD + `in vec2 vW; uniform float uK; out vec4 o; void main(){ float a = uK*(1. - smoothstep(.1, 1., abs(vW.x)))*(1. - abs(vW.y)); o = vec4(vec3(.09,.06,.04)*a, a); }`;
/* a tape measure: flat, printed, lit by the same light */
const TAPE_VS = HEAD + `layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; uniform mat4 uVP; out vec3 vN; out vec2 vU; void main(){ vN = aN; vU = aU; gl_Position = uVP*vec4(aP, 1.); }`;
const TAPE_FS = HEAD + `in vec3 vN; in vec2 vU; uniform sampler2D uTex; uniform vec3 uSun, uSunCol, uSky; uniform float uExp; out vec4 o; void main(){ vec3 c = pow(texture(uTex, vU).rgb, vec3(2.2)), q = c*(uSky*1.15 + uSunCol*clamp(dot(normalize(vN), uSun)*.8 + .2, 0., 1.))*uExp; q = (q*(2.51*q + .03))/(q*(2.43*q + .59) + .14); o = vec4(pow(clamp(q, 0., 1.), vec3(1./2.2)), 1.); }`;
/* ball: wraps of the same thread, laid in bands at different angles */
const WRAP = `
uniform vec3 uBall; uniform mat3 uSpin; uniform float uR, uThin, uPly, uGrow;
void wrap(vec2 ta, vec4 ax, vec2 off, out vec3 P, out vec3 N, out vec3 T, out float ply, out float lift){
  vec3 a = normalize(ax.xyz), e1 = normalize(cross(a, abs(a.z) < .9 ? vec3(0,0,1) : vec3(1,0,0))), e2 = cross(a, e1);
  float th = ta.x*6.2831853, h = off.x, R = ax.w, q = sqrt(max(.02, R*R - h*h));
  vec3 c = a*h + (e1*cos(th) + e2*sin(th))*q, t = -e1*sin(th) + e2*cos(th), n = normalize(c), b = cross(t, n);
  c *= 1. + .012*sin(th*3. + off.y*31.);
  ply = 3.*(ta.y - th*q*2.1); float r = uThin*(1. + uGrow - uPly*(.5 - .5*cos(ply))); vec3 o = n*cos(ta.y) + b*sin(ta.y), C = b*cos(ta.y) - n*sin(ta.y);
  float k = uPly*1.5*sin(ply); lift = cos(ta.y);
  P = uBall + uSpin*((c + o*r)*uR); N = uSpin*normalize(o + C*k - t*k*.5); T = uSpin*t;
}
`;
const BALL_VS = HEAD + WRAP + `
layout(location=0) in vec2 aTA; layout(location=1) in vec4 aAx; layout(location=2) in vec2 aOff; uniform mat4 uVP, uLVP; uniform vec3 uColA; uniform float uBias;
${OUT}
void main(){ float ply, lift; wrap(aTA, aAx, aOff, vP, vN, vT, ply, lift); vUV = vec2(aTA.x*26., aTA.y/6.2831853 + aOff.y);
  vA = vec4(1., .06 + .94*lift, (1. - uPly*1.15*(.5 - .5*cos(ply)))*smoothstep(.7, .98, aAx.w + lift*uThin), 1.);
  vCol = uColA*(.9 + .14*fract(aOff.y*5.7)); vS = uLVP*vec4(vP + normalize(vN)*uBias, 1.); gl_Position = uVP*vec4(vP, 1.); }`;
const BALL_DEPTH = HEAD + WRAP + `layout(location=0) in vec2 aTA; layout(location=1) in vec4 aAx; layout(location=2) in vec2 aOff; uniform mat4 uLVP; void main(){ vec3 P, N, T; float a, b; wrap(aTA, aAx, aOff, P, N, T, a, b); gl_Position = uLVP*vec4(P, 1.); }`;
const WOOL_FS = HEAD + `precision highp sampler2DShadow;
in vec3 vP, vN, vT, vCol; in vec2 vUV; in vec4 vS, vA;
uniform vec3 uEye, uSun, uSunCol, uSky, uGround; uniform sampler2D uTile; uniform sampler2DShadow uShadow; uniform float uExp, uRim, uShadowK, uNap, uSoft, uFade, uDeep;
${GOBO}out vec4 o;
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vP), T = normalize(vT), C = cross(N, T);
  vec4 w = texture(uTile, vUV); vec2 g = (w.rg - .5)*uNap;
  N = normalize(N - T*g.x - C*g.y);
  if(dot(N, V) < 0.) N = normalize(N - V*dot(N, V)*1.02);
  float sh = 1.; vec3 s = vS.xyz/vS.w*.5 + .5;
  if(s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1. && s.z < 1.){
    float px = uSoft/float(textureSize(uShadow, 0).x); sh = 0.;
    for(int i = -1; i <= 1; i++) for(int j = -1; j <= 1; j++) sh += texture(uShadow, vec3(s.xy + vec2(i, j)*px, s.z - .0026))*float((2 - abs(i))*(2 - abs(j)));
    sh /= 16.;
  }
  sh = mix(1., sh, uShadowK)*gobo(vS.xy/vS.w);
  float ao = mix(mix(.12, .05, uDeep), 1., smoothstep(mix(-.3, -.2, uDeep), mix(.34, .43, uDeep), vA.x))*mix(mix(.24, .16, uDeep), 1., smoothstep(mix(-.45, -.3, uDeep), mix(.8, .88, uDeep), vA.y))*mix(mix(.5, .36, uDeep), 1., vA.z);
  float a = ao*mix(1., clamp(.8 + (w.b - .5)*2.4, .3, 1.15), min(1., uNap*.6));
  // light bouncing around inside wool comes back coloured, so creases stay warm instead of going black
  vec3 mb = max(vec3(a), ((a*(2.0404*vCol - .3324) + (-4.7951*vCol + .6417))*a + (2.7552*vCol + .6903))*a);
  mb = mix(mb, vec3(a), uDeep*.55); float soft = mix(.42, .26, uDeep), nl = dot(N, uSun), wrap = clamp((nl + soft)/(1. + soft), 0., 1.); wrap *= wrap*(1.35 - .35*wrap);
  float nv = clamp(dot(N, V), 0., 1.), vel = pow(1. - nv, 3.);
  vec3 amb = mix(uGround, uSky, clamp(N.y*.5 + .5, 0., 1.)), sun = uSunCol*mix(vec3(.05) + vCol*.12, vec3(1), sh);
  vec3 c = vCol*(amb*mb + sun*wrap*mix(vec3(1), mb, mix(.62, .8, uDeep)));
  c += (vCol*.75 + .05)*vel*uRim*(amb*1.1 + sun*.4)*mix(vec3(1), mb, .8);
  c *= uExp; c = (c*(2.51*c + .03))/(c*(2.43*c + .59) + .14);
  c = pow(clamp(c, 0., 1.), vec3(1./2.2));
  o = vec4(c*uFade, uFade);
}`;
/* fuzz: thin layers blended over the wool. No dots, no thresholds, so nothing to sparkle */
const FUZZ_FS = HEAD + `precision highp sampler2DShadow;
in vec3 vP, vN, vT, vCol; in vec2 vUV; in vec4 vS, vA;
uniform vec3 uEye, uSun, uSunCol, uSky, uGround; uniform sampler2D uTile; uniform sampler2DShadow uShadow; uniform float uExp, uLayer, uHair, uPer2, uDeep;
${GOBO}out vec4 o;
void main(){
  vec3 N = normalize(vN), V = normalize(uEye - vP); float nv = abs(dot(N, V));
  float h = texture(uTile, vUV*uPer2 + uLayer*vec2(.018, .007)).a, th = uLayer*.82, a = smoothstep(th - .06, th + .2, h);
  a *= mix(uHair, 1., pow(1. - nv, 1.4))*smoothstep(.0, .3, nv);
  vec3 s = vS.xyz/vS.w*.5 + .5; float sh = texture(uShadow, vec3(s.xy, s.z - .003))*gobo(vS.xy/vS.w);
  float ao = mix(mix(.2, .08, uDeep), 1., smoothstep(mix(-.3, -.2, uDeep), mix(.34, .43, uDeep), vA.x))*mix(mix(.3, .2, uDeep), 1., smoothstep(mix(-.45, -.3, uDeep), mix(.8, .88, uDeep), vA.y))*mix(mix(.5, .38, uDeep), 1., vA.z);
  float wrap = clamp((dot(N, uSun) + .55)/1.55, 0., 1.);
  vec3 amb = mix(uGround, uSky, clamp(N.y*.5 + .5, 0., 1.)), c = vCol*(amb*1.1 + uSunCol*wrap*mix(.18, 1., sh))*mix(vec3(ao), vec3(1), vCol*mix(.22, .06, uDeep))*mix(.74, 1.16, uLayer);
  c *= uExp; c = (c*(2.51*c + .03))/(c*(2.43*c + .59) + .14); c = pow(clamp(c, 0., 1.), vec3(1./2.2));
  o = vec4(c*a, a);
}`;
const NONE_FS = HEAD + 'void main(){}';
/* something for the shadow to fall on */
const FLOOR_VS = HEAD + `layout(location=0) in vec2 a; uniform mat4 uModel, uVP, uLVP; uniform float uZ; out vec4 vS; out vec2 vA; void main(){ vec4 w = uModel*vec4(a*7., uZ, 1.); vA = a; vS = uLVP*w; gl_Position = uVP*w; }`;
const FLOOR_FS = HEAD + `precision highp sampler2DShadow; in vec4 vS; in vec2 vA; uniform sampler2DShadow uShadow; uniform float uK, uBlur, uPane; uniform vec3 uPaneC; ${GOBO}out vec4 o;
float tap(vec3 s, float k, float w){ float q = sqrt(k/48.)*uBlur*w, a = k*2.39996; return texture(uShadow, vec3(s.xy + vec2(cos(a), sin(a))*q, s.z - .004)); }
void main(){ vec3 s = vS.xyz/vS.w*.5 + .5; float A = 0.; if(s.x > 0. && s.x < 1. && s.y > 0. && s.y < 1. && s.z < 1.){ float n = 0.; for(int i = 0; i < 12; i++) n += tap(s, float(i)*4. + .5, 1.4); if(n > .01 && n < 11.99){ n = 0.; for(int i = 0; i < 48; i++) n += tap(s, float(i) + .5, 1.); n /= 4.; } A = (1. - n/12.)*uK*(1. - smoothstep(.45, 1., length(vA)*1.6)); }
  float B = (1. - gobo(vS.xy/vS.w))*uPane*(1. - smoothstep(.4, 1., length(vA)*1.05)); B *= 1. - A; if(A + B < .003) discard; o = vec4(vec3(.09,.06,.04)*A + uPaneC*B, A + B); }`;
const PAGE_VS = HEAD + PATH + `layout(location=0) in vec2 aTA; uniform mat4 uVP, uLVP; uniform float uWide; uniform vec3 uQuad; out vec4 vS; out vec2 vW;
void main(){ float x = aTA.x*(uCount - 1.); int i = int(min(floor(x), uCount - 2.)); vec4 a = at(i), b = at(i+1), p = mix(a, b, x - float(i)); vec2 t = normalize(b.xy - a.xy + vec2(1e-5, 0)), n = vec2(-t.y, t.x);
  float e = aTA.x <= 0. ? -1. : aTA.x >= 1. ? 1. : 0.; vec3 w = vec3(p.xy + n*(aTA.y < 3.1 ? -1. : 1.)*uWide + t*e*uWide, 0.); if(uQuad.z > 0.) w = vec3(uQuad.xy + aTA*uQuad.z, 0.); vW = w.xy; vS = uLVP*vec4(w, 1.); gl_Position = uVP*vec4(w, 1.); }`;
const PAGE_FS = HEAD + `precision highp sampler2DShadow; in vec4 vS; in vec2 vW; uniform sampler2DShadow uShadow; uniform float uK, uBlur; uniform vec3 uTint, uBallS; out vec4 o;
void main(){ vec3 s = vS.xyz/vS.w*.5 + .5; float sh = 0., big = 1. - smoothstep(1.1, 2.3, length(vW - uBallS.xy)/max(uBallS.z, 1.)), R = uBlur*(1. + 1.1*big); for(int i = 0; i < 10; i++){ float k = float(i)*4. + .5, q = sqrt(k/40.)*R*1.45, a = k*2.39996; sh += texture(uShadow, vec3(s.xy + vec2(cos(a), sin(a))*q, s.z - .002)); } if(sh > 9.99) discard; if(sh > .01){ sh = 0.; for(int i = 0; i < 40; i++){ float k = float(i) + .5, q = sqrt(k/40.)*R, a = k*2.39996; sh += texture(uShadow, vec3(s.xy + vec2(cos(a), sin(a))*q, s.z - .002)); } }
  float a = (1. - sh/40.)*uK*(1. - .42*big); o = vec4(uTint*a, a); }`;

class Yarn {
  constructor(canvas, o = {}) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: !o.page, powerPreference: 'high-performance', premultipliedAlpha: true });
    if (!gl) throw new Error('no webgl2');
    this.canvas = canvas; this.page = !!o.page; this.aniso = gl.getExtension('EXT_texture_filter_anisotropic'); this.par = gl.getExtension('KHR_parallel_shader_compile'); this.ok = false;
    this.cols = o.cols || 20; this.rows = o.rows || 38;
    if (!this.page) {
      this.pB = this.program(BLANKET_VS, WOOL_FS); this.pBf = this.program(BLANKET_VS, FUZZ_FS); this.pBz = this.program(BLANKET_DEPTH, NONE_FS); this.pF = this.program(FLOOR_VS, FLOOR_FS); this.pR = this.program(RIB_VS, RIB_FS);
      const d = []; for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) d.push(c, r, ((r*73 + c*151)%97)/97); this.inst = this.buf(new Float32Array(d));
      this.mesh = this.tube(o.seg || 26, o.ring || 10); this.lite = this.tube(14, 5); this.fine = o.fine === false ? this.mesh : this.tube(40, 16);
    } else this.pP = this.program(PAGE_VS, PAGE_FS);
    this.pS = this.program(STRAND_VS, WOOL_FS); this.pSf = this.program(STRAND_VS, FUZZ_FS); this.pWf = this.program(BALL_VS, FUZZ_FS); this.pSz = this.program(STRAND_DEPTH, NONE_FS); this.pW = this.program(BALL_VS, WOOL_FS); this.pWz = this.program(BALL_DEPTH, NONE_FS);
    this.seg = o.threadSeg || 640; this.thread = this.tube(this.seg, 14, true); this.threadLite = this.tube(this.seg >> 1, 6, true); this.ribbon = this.tube(this.seg, 1, true); this.makeBall(o.ballSeg || 52, o.ballRing || 8);
    this.quad = gl.createVertexArray(); gl.bindVertexArray(this.quad); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]))); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    this.maxPts = 1024; this.ptsTex = this.tex2(gl.RGBA32F, this.maxPts, gl.RGBA, gl.FLOAT, null, 4);
    if (!this.page) { this.palA = this.tex2(gl.RGBA8, this.rows, gl.RGBA, gl.UNSIGNED_BYTE, null, 4); this.palB = this.tex2(gl.RGBA8, this.rows, gl.RGBA, gl.UNSIGNED_BYTE, null, 4); }
    this.size0 = o.shadow || 1536; [this.st, this.fb] = this.shadowMap(this.size0); this.soft = o.soft || (this.page ? 512 : 256); [this.ft, this.ffb] = this.shadowMap(this.soft);
    this.makeTile();
    this.s = { eye:[0,0,6], target:[0,0,0], fov:34, rot:[0,0,0], pos:[0,0,0], scale:[1,1], shift:[0,0], wave:.2, roll:0, gust:0, lift:0, prog:1, mix:1, sun:[.45,.75,.65], sunCol:[1.6,1.45,1.25], sky:[.3,.33,.4], ground:[.17,.14,.12], exp:.8, rim:.5, fat:.315, deep:0, shadow:1, floor:0, floorZ:-.3, reach:3.1, bump:0, nap:1, fuzz:2, hair:.3, grow:.05, close:false, rowsIn:null, thread:null, threads:[], ball:null, blanket:true, dent:[0,0,0,1], bend:[0,0,9,9], knit:-1, gobo:[0,0,0,1], wall:null, pane:0, paneC:[.5,.37,.27], tapes:null };
  }
  buf(d) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }
  program(v, f) {
    const gl = this.gl, p = gl.createProgram(), q = { p, u: {}, sh: [] };
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); q.sh.push(sh); }
    gl.linkProgram(p); (this.todo = this.todo || []).push(q); return q;
  }
  /* true once every shader can be used. It never waits for the driver: ask again on the next frame */
  ready() {
    if (this.ok) return true; const gl = this.gl;
    if (this.par && !this.todo.every(q => gl.getProgramParameter(q.p, this.par.COMPLETION_STATUS_KHR))) return false;
    for (const q of this.todo) { if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(q.sh.map(s => gl.getShaderInfoLog(s)).join(' ') + gl.getProgramInfoLog(q.p));
      const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(q.p, i); q.u[a.name] = gl.getUniformLocation(q.p, a.name); } }
    this.todo = null; return this.ok = true;
  }
  tube(seg, ring, plain) {
    const gl = this.gl, v = [], ix = [];
    for (let i = 0; i <= seg; i++) for (let j = 0; j <= ring; j++) v.push(i/seg, j/ring*Math.PI*2);
    for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i*(ring+1)+j, b = a+ring+1; ix.push(a,a+1,b, b,a+1,b+1); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf(new Float32Array(v))); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    if (!plain) { gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1); }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    gl.bindVertexArray(null); return { vao, n: ix.length };
  }
  makeBall(seg, ring) {
    const gl = this.gl, d = []; let seed = 5; const rnd = () => (seed = (seed*16807) % 2147483647)/2147483647; this.thin = .15;
    const band = (N, n, R, dR, turn) => { for (let g = 0; g < N; g++) { const z = 1 - 2*(g + .5)/N, f = g*2.39996 + turn, q = Math.sqrt(1 - z*z), a = [q*Math.cos(f), q*Math.sin(f), z]; for (let j = 0; j < n; j++) d.push(a[0] + (rnd()-.5)*.14, a[1] + (rnd()-.5)*.14, a[2] + (rnd()-.5)*.14, R + g*dR, (j - (n-1)/2)*this.thin*1.8 + (rnd()-.5)*.03, rnd()); } };
    band(7, 4, .68, .004, 1.1); band(11, 3, .83, .006, 0);
    const v = [], ix = []; for (let i = 0; i <= seg; i++) for (let j = 0; j <= ring; j++) v.push(i/seg, j/ring*Math.PI*2);
    for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i*(ring+1)+j, b = a+ring+1; ix.push(a,a+1,b, b,a+1,b+1); }
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf(new Float32Array(v))); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf(new Float32Array(d))); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribDivisor(1, 1); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 24, 16); gl.vertexAttribDivisor(2, 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); gl.bindVertexArray(null);
    this.ballMesh = { vao, n: ix.length, count: d.length/6 };
  }
  /* the tape is only made when someone looks at sizes. False until the driver has it ready */
  tape(pic) {
    const gl = this.gl;
    if (!this.tp) { const q = this.program(TAPE_VS, TAPE_FS), T = gl.TEXTURE_2D; this.todo = null; this.tp = { q, b: gl.createBuffer(), v: gl.createVertexArray(), t: gl.createTexture(), on: false }; gl.bindTexture(T, this.tp.t); gl.texImage2D(T, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, pic); gl.generateMipmap(T); gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(T, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (this.aniso) gl.texParameterf(T, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); gl.bindVertexArray(this.tp.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.tp.b); for (const [i, n, o] of [[0, 3, 0], [1, 3, 12], [2, 2, 24]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, o); } gl.bindVertexArray(null); }
    const t = this.tp; if (!t.on) { if (this.par && !gl.getProgramParameter(t.q.p, this.par.COMPLETION_STATUS_KHR)) return false; if (!gl.getProgramParameter(t.q.p, gl.LINK_STATUS)) return false; for (const n of ['uVP', 'uTex', 'uSun', 'uSunCol', 'uSky', 'uExp']) t.q.u[n] = gl.getUniformLocation(t.q.p, n); t.on = true; }
    return true;
  }
  tex2(fmt, w, f, t, d, h = 1) { const gl = this.gl, x = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, fmt, w, h, 0, f, t, d); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); return x; }
  makeTile() {
    const gl = this.gl, t = bake(); this.tile = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tile); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, t.n, t.n, 0, gl.RGBA, gl.UNSIGNED_BYTE, t.d); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (this.aniso) gl.texParameterf(gl.TEXTURE_2D, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  shadowMap(n) {
    const gl = this.gl, st = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, st); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, n, n, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, st, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return [st, fb];
  }
  upload(t, rows) { const gl = this.gl, n = this.rows, d = new Uint8Array(n*16); rows.forEach((c, i) => { const m = c.m || [c]; for (let k = 0; k < 4; k++) { const v = m[k % m.length]; d.set([v[0], v[1], v[2], 255 - (k ? m.length : c.t || 0)], (k*n + i)*4); } }); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); }
  palette(rows) { this.upload(this.palA, rows); this.upload(this.palB, rows); this._a = this._b = rows; this.s.mix = 1; }
  pair(a, b) { if (this._a !== a) { this.upload(this.palA, a); this._a = a; } if (this._b !== b) { this.upload(this.palB, b); this._b = b; } }
  points(d, n, row = 0) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.ptsTex); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, n, 1, gl.RGBA, gl.FLOAT, d); }
  strands() { const s = this.s; return s.thread ? [s.thread, ...s.threads] : s.threads; }
  /* the canvas keeps its full size. Asking for less only draws into a corner of it, scaled up to fill the screen: resizing a live canvas blanks it in some browsers */
  size(w, h, dpr, full = dpr) {
    const c = this.canvas, W = Math.max(1, Math.round(w*full)), H = Math.max(1, Math.round(h*full)), a = Math.min(W, Math.round(w*dpr)), b = Math.min(H, Math.round(h*dpr));
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; this.W = 0; }
    if (this.W !== a || this.H !== b) { this.W = a; this.H = b; if (!this.page) c.style.transform = a < W || b < H ? `scale(${W/a},${H/b})` : ''; }
  }
  from(row) { const gl = this.gl; gl.bindBuffer(gl.ARRAY_BUFFER, this.inst); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, row*this.cols*12); }
  /* ---- the same bending as the shader, so the thread can be tied to the blanket ---- */
  get unit() { return 2.6/this.cols; }
  model() { const s = this.s, m = rotate(...s.rot); for (let i = 0; i < 3; i++) { m[i] *= s.scale[0]; m[4+i] *= s.scale[1]; } m[12] = s.pos[0]; m[13] = s.pos[1]; m[14] = s.pos[2]; return m; }
  sheet(x, y, t = this.t || 0) {
    const s = this.s, hx = this.cols*this.unit/2, hy = this.rows*.78*this.unit/2;
    let z = (Math.sin(x*1.35 + y*.9 + t*.55)*.5 + Math.sin(x*2.3 - y*1.5 - t*.42)*.24 + Math.sin(y*3.1 + x*.6 + t*.8)*.13)*s.wave;
    const g = x*.7 - y*.75 + 3.2 - s.gust*7.4; z += Math.exp(-g*g*1.5)*.62*smooth(0, .12, s.gust)*(1 - smooth(.85, 1, s.gust));
    const k = 1 - s.wave*.035, c = Math.max(0, x/hx + y/hy - .9), q = [x*k - s.lift*c*c*.42, y*k - s.lift*c*c*.42, z + s.lift*c*c*1.1];
    if (s.roll > .001) { const y0 = hy*1.01 + (-hy*.8 - hy*1.01)*s.roll, l = y - y0; if (l > 0) { const th = .2, L = hy - y0, Ro = Math.sqrt(.012 + L*th/Math.PI), rho = Math.sqrt(Math.max(.0016, Ro*Ro - l*th/Math.PI)), a = 2*Math.PI*(Ro - rho)/th; q[1] = y0 + rho*Math.sin(a); q[2] = Ro - rho*Math.cos(a) + z*.15*Math.exp(-l*4); } }
    return q;
  }
  /* where the thread is being laid right now, in the blanket's own space, and which way it is heading */
  tip(head = this.head()) {
    const n = this.cols*this.rows, at = h => { h = clamp(h, 0, n - 1e-4); const r = Math.floor(h/this.cols), k = Math.floor(h - r*this.cols), tl = h - r*this.cols - k, odd = r % 2, c = odd ? this.cols - 1 - k : k, x = odd ? 1 - tl : tl, t = x*Math.PI*2;
      const loose = Math.exp(-Math.max(0, head - h)*.62), p = [c + x + .2*Math.sin(2*t), r*.78 - .84*(1 + .16*loose)*Math.cos(t) + loose*.2, -.22*Math.cos(2*t) + .17*Math.cos(t) + loose*.42], u = this.unit, X = p[0]*u - this.cols*u/2, Y = p[1]*u - this.rows*.78*u/2, s0 = this.sheet(X, Y), sx = this.sheet(X + .012, Y), sy = this.sheet(X, Y + .012), W = norm(cross(norm(sub(sx, s0)), norm(sub(sy, s0))));
      return [s0[0] + W[0]*p[2]*u, s0[1] + W[1]*p[2]*u, s0[2] + W[2]*p[2]*u]; };
    const a = at(head), b = at(head - .06); return { p: a, d: norm(sub(a, b)) };
  }
  head() { const n = this.cols*this.rows; return this.s.prog >= 1 ? n + 60 : this.s.prog*n; }
  corner(sx, sy) { const hx = this.cols*this.unit/2, hy = this.rows*.78*this.unit/2; return apply(this.model(), this.sheet(hx*sx*.985, hy*sy*.985)); }
  camera(W, H) { const s = this.s, P = persp(s.fov*Math.PI/180, W/H, .05, 40), V = look(s.eye, s.target, s.up || [0,1,0]); P[8] = -s.shift[0]; P[9] = -s.shift[1]; return mul(P, V); }
  /* world to screen: x and y from 0 to 1, and pixels per unit at that depth */
  project(p, W, H) { const m = this.camera(W, H), w = m[3]*p[0] + m[7]*p[1] + m[11]*p[2] + m[15], a = apply(m, p); return { x: (a[0]/w + 1)/2, y: (1 - a[1]/w)/2, w, k: H/2/Math.tan(this.s.fov*Math.PI/360)/w }; }
  /* a point on the glass, d in front of the eye. x and y run from 0 to 1 */
  place(x, y, d, W, H) { const s = this.s, z = norm(sub(s.eye, s.target)), X = norm(cross(s.up || [0,1,0], z)), Y = cross(z, X), t = Math.tan(s.fov*Math.PI/360), a = ((x*2 - 1) - s.shift[0])*t*W/H*d, b = ((1 - y*2) - s.shift[1])*t*d; return [s.eye[0] + X[0]*a + Y[0]*b - z[0]*d, s.eye[1] + X[1]*a + Y[1]*b - z[1]*d, s.eye[2] + X[2]*a + Y[2]*b - z[2]*d]; }
  glass(d, W, H) { const s = this.s, z = norm(sub(s.eye, s.target)), X = norm(cross(s.up || [0,1,0], z)), Y = cross(z, X), t = Math.tan(s.fov*Math.PI/360), ax = t*W/H*d, o = [0,1,2].map(i => s.eye[i] - z[i]*d - X[i]*(1 + s.shift[0])*ax + Y[i]*(1 - s.shift[1])*t*d), dx = X.map(v => v*2*ax/W), dy = Y.map(v => -v*2*t*d/H); return (x, y) => [o[0] + dx[0]*x + dy[0]*y, o[1] + dx[1]*x + dy[1]*y, o[2] + dx[2]*x + dy[2]*y]; }
  under(x, y, W, H) { const s = this.s, q = this.place(x/W, y/H, 1, W, H), m = rotate(...s.rot), inv = p => { const v = sub(p, s.pos); return [(m[0]*v[0] + m[1]*v[1] + m[2]*v[2])/s.scale[0], (m[4]*v[0] + m[5]*v[1] + m[6]*v[2])/s.scale[1], m[8]*v[0] + m[9]*v[1] + m[10]*v[2]]; }, a = inv(s.eye), d = sub(inv(q), a); if (d[2] > -1e-3) return null; let z = 0, X = 0, Y = 0; for (let i = 0; i < 3; i++) { const t = (z - a[2])/d[2]; X = a[0] + d[0]*t; Y = a[1] + d[1]*t; z = this.sheet(X, Y)[2]; } const hx = this.cols*this.unit/2, hy = this.rows*.78*this.unit/2; return Math.abs(X) < hx*1.02 && Math.abs(Y) < hy*1.02 ? [X, Y] : null; }
  perPx(d, H) { return 2*d*Math.tan(this.s.fov*Math.PI/360)/H; }
  /* ---- drawing ---- */
  set(p, o) { const gl = this.gl; for (const k in o) { const l = p.u[k]; if (l === undefined) continue; const v = o[k]; typeof v === 'number' ? gl.uniform1f(l, v) : v.length === 2 ? gl.uniform2fv(l, v) : v.length === 3 ? gl.uniform3fv(l, v) : v.length === 4 ? gl.uniform4fv(l, v) : v.length === 9 ? gl.uniformMatrix3fv(l, false, v) : gl.uniformMatrix4fv(l, false, v); } }
  bindAll(p) { const gl = this.gl; let i = 0; for (const [n, t] of [['uTile', this.tile], ['uPath', this.ptsTex], ['uPalA', this.palA], ['uPalB', this.palB], ['uShadow', this.st]]) { if (p.u[n] !== undefined && t) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(p.u[n], i); } i++; } }
  sheetU() { const s = this.s; return { uGrow: 0, uGrid: [this.cols, this.rows], uScale: this.unit, uTime: this.t, uWave: s.wave, uRoll: s.roll, uHead: this.head(), uGust: s.gust, uFat: s.fat, uLift: s.lift, uBump: s.bump, uDent: s.dent, uKnit: s.knit, uBend: s.bend }; }
  pathU(th) { return { uRow: th.row || 0, uGrow: 0, uCount: th.n, uS0: th.s0 || 0, uDs: th.ds, uTwist: th.twist, uPly: th.ply ?? .22, uPer: th.per, uCap: th.cap ?? 0, uRef: th.ref || [0,0,1] }; }
  ballU(b) { return { uGrow: 0, uBall: b.p, uSpin: b.spin, uR: b.r, uThin: this.thin, uPly: b.ply ?? .2 }; }
  depth(lvp, model, rows, n, fine) {
    const gl = this.gl, s = this.s; let p;
    if (s.blanket && !this.page) { p = this.pBz; gl.useProgram(p.p); this.set(p, this.sheetU()); this.set(p, { uModel: model, uLVP: lvp }); this.bindAll(p); const m = fine ? this.mesh : this.lite; gl.bindVertexArray(m.vao); this.from(rows[0]); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n); }
    for (const th of this.strands()) if (!(th.top ?? s.front)) { p = this.pSz; gl.useProgram(p.p); this.set(p, this.pathU(th)); this.set(p, { uLVP: lvp }); this.bindAll(p); gl.bindVertexArray(this.threadLite.vao); gl.drawElements(gl.TRIANGLES, this.threadLite.n, gl.UNSIGNED_SHORT, 0); }
    if (s.ball && !(s.ball.top ?? s.front)) { p = this.pWz; gl.useProgram(p.p); this.set(p, this.ballU(s.ball)); this.set(p, { uLVP: lvp }); gl.bindVertexArray(this.ballMesh.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.ballMesh.n, gl.UNSIGNED_SHORT, 0, this.ballMesh.count); }
  }
  fuzz(vp, lvp, light, model, rows, n) {
    const gl = this.gl, s = this.s, N = s.fuzz; if (!N) return; let p;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
    const layers = (grow, draw) => { for (let i = 1; i <= N; i++) { gl.uniform1f(p.u.uLayer, i/N); gl.uniform1f(p.u.uGrow, grow*i/N); draw(); } }, per2 = s.per2 || 1;
    if (s.blanket && !this.page) { const m = this.mesh; p = this.pBf; gl.useProgram(p.p); this.set(p, this.sheetU()); this.set(p, light); this.set(p, { uModel: model, uVP: vp, uLVP: lvp, uMix: s.mix, uDeep: s.deep, uHair: s.hair, uPer2: per2 }); this.bindAll(p); gl.bindVertexArray(m.vao); this.from(rows[0]); layers(s.grow, () => gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n)); }
    for (const th of this.strands()) { p = this.pSf; gl.useProgram(p.p); this.set(p, this.pathU(th)); this.set(p, light); this.set(p, { uVP: vp, uLVP: lvp, uColA: th.col, uColB: th.colB || th.col, uFront: th.front ?? -1e6, uBias: th.bias, uBump: th.bump ?? .16, uHair: th.hair ?? s.hair, uPer2: per2 }); this.bindAll(p); gl.bindVertexArray(this.thread.vao); layers(th.grow ?? .2, () => gl.drawElements(gl.TRIANGLES, this.thread.n, gl.UNSIGNED_SHORT, 0)); }
    if (s.ball) { const b = s.ball; p = this.pWf; gl.useProgram(p.p); this.set(p, this.ballU(b)); this.set(p, light); this.set(p, { uVP: vp, uLVP: lvp, uColA: b.col, uBias: b.bias, uHair: b.hair ?? s.hair, uPer2: per2 }); this.bindAll(p); gl.bindVertexArray(this.ballMesh.vao); layers(b.grow ?? .2, () => gl.drawElementsInstanced(gl.TRIANGLES, this.ballMesh.n, gl.UNSIGNED_SHORT, 0, this.ballMesh.count)); }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.depthFunc(gl.LESS);
  }
  draw(t) {
    const gl = this.gl, s = this.s; this.t = t; const W = this.W, Ht = this.H, model = this.page ? null : this.model(), sun = norm(s.sun), rows = s.rowsIn || [0, this.rows], n = this.cols*(rows[1] - rows[0]);
    const c = s.focus || s.pos, R = Array.isArray(s.reach) ? s.reach : [s.reach, s.reach], far = this.page ? 900 : 7, lv = look([c[0] + sun[0]*far, c[1] + sun[1]*far, c[2] + sun[2]*far], c, Math.abs(sun[1]) > .95 ? [1,0,0] : [0,1,0]), lvp = mul(ortho(R[0], R[1], far*.14, far*2), lv);
    const vp = this.page ? s.vp : this.camera(W, Ht), eye = s.eye;
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.depthMask(true); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.size0, this.size0); gl.clear(gl.DEPTH_BUFFER_BIT); this.depth(lvp, model, rows, n, s.close);
    if (this.page ? s.pageShadow > .01 : s.floor > .01) { gl.bindFramebuffer(gl.FRAMEBUFFER, this.ffb); gl.viewport(0, 0, this.soft, this.soft); gl.clear(gl.DEPTH_BUFFER_BIT); this.depth(lvp, model, rows, n, false); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, Ht); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const light = { uEye: eye, uSun: sun, uSunCol: s.sunCol, uSky: s.sky, uGround: s.ground, uExp: s.exp, uRim: s.rim, uShadowK: s.shadow, uNap: s.nap, uSoft: s.soft || 1.5, uFade: 1, uDeep: 0, uGobo: s.gobo, uGobo2: R };
    let p;
    if (!this.page) for (const th of this.strands()) if (th.glow) { p = this.pR; gl.useProgram(p.p); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); this.set(p, this.pathU(th)); this.set(p, { uVP: vp, uWide: th.glow.w, uOff: th.glow.o, uK: th.glow.k }); this.bindAll(p); gl.bindVertexArray(this.ribbon.vao); gl.drawElements(gl.TRIANGLES, this.ribbon.n, gl.UNSIGNED_SHORT, 0); gl.blendEquation(gl.FUNC_ADD); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); }
    if (s.blanket && !this.page) {
      const m = s.close ? this.fine : this.mesh;
      // depth first, so every pixel is shaded once
      p = this.pBz; gl.useProgram(p.p); this.set(p, this.sheetU()); this.set(p, { uModel: model, uLVP: vp }); this.bindAll(p); gl.bindVertexArray(m.vao); this.from(rows[0]); gl.colorMask(false, false, false, false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 2); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n); gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true);
      gl.depthFunc(gl.LEQUAL); p = this.pB; gl.useProgram(p.p); this.set(p, this.sheetU()); this.set(p, light); this.set(p, { uModel: model, uVP: vp, uLVP: lvp, uMix: s.mix, uGrow: 0, uDeep: s.deep }); this.bindAll(p); gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0, n); gl.depthFunc(gl.LESS);
    }
    for (const th of this.strands()) { p = this.pS; gl.useProgram(p.p); this.set(p, this.pathU(th)); this.set(p, light); this.set(p, { uVP: vp, uLVP: lvp, uColA: th.col, uColB: th.colB || th.col, uFront: th.front ?? -1e6, uBias: th.bias, uBump: th.bump ?? .16, uNap: th.nap ?? 1, uSoft: 1.4, uShadowK: (th.top ?? s.front) ? 0 : s.shadow, uGobo: (th.top ?? s.front) ? [0, 0, 0, 1] : s.gobo, uGrow: 0 }); this.bindAll(p); gl.bindVertexArray(this.thread.vao); gl.drawElements(gl.TRIANGLES, this.thread.n, gl.UNSIGNED_SHORT, 0); }
    if (s.ball) { const b = s.ball; p = this.pW; gl.useProgram(p.p); this.set(p, this.ballU(b)); this.set(p, light); this.set(p, { uVP: vp, uLVP: lvp, uColA: b.col, uBias: b.bias, uNap: b.nap ?? 1, uSoft: 1.6, uShadowK: (b.top ?? s.front) ? 0 : s.shadow, uGobo: (b.top ?? s.front) ? [0, 0, 0, 1] : s.gobo, uGrow: 0 }); this.bindAll(p); gl.bindVertexArray(this.ballMesh.vao); gl.drawElementsInstanced(gl.TRIANGLES, this.ballMesh.n, gl.UNSIGNED_SHORT, 0, this.ballMesh.count); }
    if (s.tapes && this.tp && this.tp.on) { p = this.tp.q; gl.useProgram(p.p); this.set(p, { uVP: vp, uSun: sun, uSunCol: s.sunCol, uSky: s.sky, uExp: s.exp }); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.tp.t); gl.uniform1i(p.u.uTex, 7); gl.bindVertexArray(this.tp.v); gl.bindBuffer(gl.ARRAY_BUFFER, this.tp.b); gl.bufferData(gl.ARRAY_BUFFER, s.tapes.d, gl.DYNAMIC_DRAW); for (const [a, c] of s.tapes.r) gl.drawArrays(gl.TRIANGLE_STRIP, a, c); }
    this.fuzz(vp, lvp, light, model, rows, n);
    if (!this.page && (s.floor > .01 || s.pane > .01)) {
      p = this.pF; gl.useProgram(p.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); this.set(p, { uModel: model, uVP: vp, uLVP: lvp, uZ: s.floorZ, uK: s.floor, uBlur: s.blur || .022, uGobo: s.wall || s.gobo, uGobo2: R, uPane: s.pane, uPaneC: s.paneC }); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.uniform1i(p.u.uShadow, 7);
      gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.depthMask(true); gl.disable(gl.BLEND);
    }
    if (this.page && s.thread && s.pageShadow > .01) {
      // shadow ribbon on the page. Same depth everywhere, so overlaps are only darkened once
      p = this.pP; gl.useProgram(p.p); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); this.set(p, this.pathU(s.thread)); this.set(p, { uVP: vp, uLVP: lvp, uWide: s.wide, uK: s.pageShadow, uBlur: s.blur, uTint: s.tint || [.09,.06,.04], uQuad: [0, 0, 0], uBallS: s.ball ? [s.ball.p[0] - sun[0]/sun[2]*s.ball.r*.8, s.ball.p[1] - sun[1]/sun[2]*s.ball.r*.8, s.ball.r] : [0, 0, 0] }); this.bindAll(p); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.ft); gl.uniform1i(p.u.uShadow, 7); gl.bindVertexArray(this.ribbon.vao); gl.drawElements(gl.TRIANGLES, this.ribbon.n, gl.UNSIGNED_SHORT, 0);
      if (s.ball) { this.set(p, { uQuad: [s.ball.p[0], s.ball.p[1], s.ball.r*3.2] }); gl.bindVertexArray(this.quad); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } gl.disable(gl.BLEND);
    }
    gl.bindVertexArray(null);
  }
}
window.Yarn = Yarn; window.YarnMath = { sub, dot, cross, norm, mul, ortho, look, rotate, apply, clamp, smooth };
})();
