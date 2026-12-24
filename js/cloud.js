// The world as a laser scan. Every surface is turned into rows of points; each point is lit, focused and moved on its own.
import * as THREE from 'three';
import { U, COMMON, PLANES, SCAN, SWEEP } from './ink.js';

const v2 = (...a) => new THREE.Vector2(...a), v4 = (...a) => new THREE.Vector4(...a);
/** the lens, as a point sees it: pixels per unit at distance 1, focus distance, aperture, smallest dot in pixels */
export const LENS = { uLens: { value: v4(800, 30, .004, 1.5) }, uSweep: SCAN.uSweep, uSweepK: SCAN.uSweepK };

/** rows of points over a surface: distance between points, between rows, along edges */
export function cloud(g, gap, row, edge = 0) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, ns = g.attributes.normal.itemSize, nk = N instanceof Int8Array ? 1 / 127 : 1, X = g.attributes.aX.array, I = g.index.array, T = I.length / 3, A = new Float32Array(T); let sum = 0;
  for (let t = 0; t < T; t++) { const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; sum += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2; A[t] = sum; } const count = Math.max(24, Math.min(900000, Math.round(sum / gap / gap)));
  const L = edge && g.userData.lines, le = L ? L.attributes.position.array : [], ln = L ? L.attributes.normal.array : [], lx = L ? L.attributes.aX.array : [], ne = le.length / 6; let el = 0; const E = new Float32Array(ne); for (let i = 0; i < ne; i++) { el += Math.hypot(le[i * 6 + 3] - le[i * 6], le[i * 6 + 4] - le[i * 6 + 1], le[i * 6 + 5] - le[i * 6 + 2]); E[i] = el; }
  const m = L ? Math.min(Math.round(el / edge), Math.round(count * .6)) : 0, n = count + m, pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), inf = new Uint8Array(n * 4); let step = Math.floor(n * .6180339887) | 1; const gcd = (a, b) => b ? gcd(b, a % b) : a; while (gcd(step, n) > 1) step += 2; let s = 0; const slot = () => { const q = s; s = (s + step) % n; return q; };
  for (let i = 0, t = 0; i < count; i++) {
    const at = (i + .5) * sum / count; while (t < T - 1 && A[t] < at) t++; let u = (i * .7548776662) % 1, v = (i * .5698402910) % 1; if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, a = I[t * 3], b = I[t * 3 + 1], c = I[t * 3 + 2];
    let x = P[a * 3] * w + P[b * 3] * u + P[c * 3] * v, y = P[a * 3 + 1] * w + P[b * 3 + 1] * u + P[c * 3 + 1] * v, z = P[a * 3 + 2] * w + P[b * 3 + 2] * u + P[c * 3 + 2] * v; const q = k => (N[a * ns + k] * w + N[b * ns + k] * u + N[c * ns + k] * v) * nk; let nx = q(0), ny = q(1), nz = q(2); const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    if (row) { if (Math.abs(ny) < .86) { const gx = -nx * ny, gy = 1 - ny * ny, gz = -nz * ny, k = (Math.round(y / row) * row - y) / gy; x += gx * k; y += gy * k; z += gz * k; } else { const gx = 1 - nx * nx, gy = -ny * nx, gz = -nz * nx, k = (Math.round(x / row) * row - x) / gx; x += gx * k; y += gy * k; z += gz * k; } }
    const j = slot(); pos[j * 3] = x; pos[j * 3 + 1] = y; pos[j * 3 + 2] = z; nor[j * 4] = nx * 127; nor[j * 4 + 1] = ny * 127; nor[j * 4 + 2] = nz * 127; inf[j * 4] = X[a * 4] * w + X[b * 4] * u + X[c * 4] * v; inf[j * 4 + 1] = X[a * 4 + 1]; inf[j * 4 + 2] = (i * 2654435761 >>> 24) & 255; inf[j * 4 + 3] = 0;
  }
  for (let i = 0, t = 0; i < m; i++) { const at = (i + .5) * el / m; while (t < ne - 1 && E[t] < at) t++; const k = (i * .7548776662) % 1, j = slot(), a = t * 6; for (let c = 0; c < 3; c++) { pos[j * 3 + c] = le[a + c] + (le[a + 3 + c] - le[a + c]) * k; nor[j * 4 + c] = ln[t * 8 + c]; } inf[j * 4] = lx[t * 8]; inf[j * 4 + 2] = (i * 2654435761 >>> 24) & 255; inf[j * 4 + 3] = 255; }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); o.setAttribute('aX', new THREE.BufferAttribute(inf, 4)); o.boundingSphere = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); o.userData.gap = Math.sqrt(sum / count); o.userData.n = n; return o;
}

const HEAD = COMMON + SWEEP + /* glsl */`
uniform highp sampler2DShadow uShadow; uniform mat4 uShM; uniform vec4 uShK, uLens; varying vec3 vC; varying float vS;
float shade(vec3 p,vec3 n){ if(uShK.w<.01) return 1.; vec4 q=uShM*vec4(p+n*uShK.x*uShK.y*3.,1.); vec3 c=q.xyz/q.w; vec2 e=abs(c.xy-.5); if(max(e.x,e.y)>.5||c.z>1.) return 1.; float r=uShK.x*1.2; float s=.5*textureLod(uShadow,vec3(c.xy+vec2(r,-r),c.z-uShK.z),0.)+.5*textureLod(uShadow,vec3(c.xy+vec2(-r,r),c.z-uShK.z),0.); return mix(1.,s,uShK.w*(1.-smoothstep(.42,.5,max(e.x,e.y)))); }
// the laser: a sheet of light, brightest where it touches
vec3 beam(vec3 p,float wide){ vec3 o=vec3(0.); for(int i=0;i<${PLANES};i++){ float k=uLC[i].w; if(k<.002) continue; float s=dot(uLP[i].xyz,p)-uLP[i].w, many=1.; if(uLS[i].x>0.){ float j=clamp(floor(s/uLS[i].x+.5),-ceil(uLS[i].y),ceil(uLS[i].y)); s-=j*uLS[i].x; many=j==0.?1.:uLS[i].z*clamp(uLS[i].y-abs(j)+1.,0.,1.); }
    vec3 q=p-uLO[i].xyz; float fall=exp(-length(q)/uLO[i].w), a=abs(s), core=exp(-a*a/(wide*wide)), pulse=1.; if(uLD[i].w>0.){ float h=fract(dot(q,uLD[i].xyz)/46.-uTime*.55); pulse=.75+uLD[i].w*(smoothstep(.0,.02,h)*exp(-h*9.)); }
    o+=(mix(uLC[i].rgb,vec3(1.),.55)*core*9.+uLC[i].rgb*(exp(-a/uLF[i].y)*.9+exp(-a/(uLF[i].y*7.))*.16))*k*many*fall*pulse; } return o; }
// a dot of world size w at distance d: how large on screen, how bright
float dotSize(float w,float d,float seed,out float e){ float s=w*uLens.x/d, S=max(s,uLens.w), co=min(abs(d-uLens.y)/d*uLens.x*uLens.z,54.); e=s*s/(S*S); if(co>3.){ float keep=min(1.,18./(co*co)+.06); if(seed>keep){ e=0.; return 0.; } e/=keep; } float R=S+co; e*=S*S/(R*R); return R; }
`;
const FRAG = /* glsl */`varying vec3 vC; varying float vS; void main(){ float k=1.; if(vS>2.4){ float d=length(gl_PointCoord-.5)*2.; k=1.-smoothstep(1.-2.2/vS,1.,d); k*=vS>9.?.62+.38*smoothstep(.45,.95,d):1.; } gl_FragColor=vec4(vC*k*1.18,1.); }`;

/** points that belong to a model; u = the settings it shares with its solid */
export function dots(u, o = {}) {
  const own = { uDot: { value: .02 }, uGain: { value: o.gain ?? 1 }, uBand: { value: o.band ?? 5 }, uForm: { value: v4(1, 0, 0, 0) } };
  const { uAlb, uSheen, uEdge, uLift, uGhost, uCap, uClip, uClip2, uAmt, uTint, uPts } = u; void uSheen; void uEdge; void uCap;
  const m = new THREE.ShaderMaterial({ uniforms: { ...U, ...LENS, uAlb, uLift, uGhost, uClip, uClip2, uAmt, uTint, uPts, ...own }, defines: { ...(o.lift && { LIFT: 1 }) }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: HEAD + /* glsl */`attribute vec4 aX; uniform vec4 uClip,uClip2,uForm,uPts; uniform vec3 uTint; uniform float uAmt,uAlb,uLift,uDot,uGain,uBand;
    void main(){ vec4 w=vec4(position,1.); 
      #ifdef LIFT
        w.y+=floor((position.y+1.)/5.)*uLift;
      #endif
      w=modelMatrix*w; float seed=aX.z/255., rim=aX.w/255., size=length(modelMatrix[0].xyz); vec3 N=normalize(mat3(modelMatrix)*normal), p=w.xyz; gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; vC=vec3(0.); vS=1.;
      // at the front of a scan the points are still on their way
      float a=uClip.w-dot(uClip.xyz,p), b=uClip2.w-dot(uClip2.xyz,p), q=min(a,b)/uBand-seed*.6, late=0.; if(q<-1.) return; late=1.-smoothstep(-1.,.35,q); late=max(late,1.-uForm.x*(1.+.0*seed)); if(late>0.){ vec3 r=vec3(fract(seed*17.3+p.x*3.1),fract(seed*41.7+p.y*2.7),fract(seed*7.9+p.z*3.7))*2.-1.; p+=(r*vec3(1.,.8,1.)+vec3(0.,.9,0.)+.5*sin(p.yzx*.6+uTime*.5+seed*6.))*late*late*uBand*1.2; }
      vec4 v=viewMatrix*vec4(p,1.); v.xyz*=1.-uDot*size*1.2/max(-v.z,.1); float d=-v.z; if(d<.2) return; float e; float S=dotSize(uDot*size*(.72+.56*seed),d,fract(seed*113.7+position.x*91.7+position.z*37.1),e); if(S<=0.) return;
      vec3 V=normalize(cameraPosition-p), K=normalize(uKey); float f=dot(N,V), k=max(dot(N,K),0.), sh=k>0.?shade(p,N):0., ao=aX.x/255.; ao=mix(.10,1.,ao*ao);
      float g=fract(seed*61.7+.13), spark=.42+1.1*g*g+5.*pow(g,28.); vec3 A=lit(p)*uTint; float back=pow(1.-abs(f),3.); vec3 c=A*(uAlb*((.42+.58*N.y)*uLight.x*ao*1.6+k*sh*uLight.y*3.0)+back*uLight.z*.06*ao); c*=mix(1.,1.7,rim)*spark; vec2 sw=swept(p); c=c*uTone.x*uAmt*uPts.x+uPts.y*(beam(p,max(uDot*size*1.4,d/uLens.x*1.3))+uAlb*sw.x*uLight.w*mix(vec3(1.),vec3(.62,.52,1.),smoothstep(.0,1.2,sw.y))*spark)*mix(.30,1.,ao); c*=1.+late*2.5*(1.-late); c*=(1.-late*.75);
      if(max(c.r,c.b)*e<.0015) return; vC=c*e*uGain*exp(-d*uFog.x); vS=S; gl_PointSize=S; gl_Position=projectionMatrix*v; }`, fragmentShader: FRAG }); m.u = own; return m;
}

/** draw only as many points as the eye can tell apart: about one every PITCH pixels, whatever the distance */
export const VIEW = { pitch: 1.75, mirror: 1, eye: new THREE.Vector3(), count: 0 };
const C0 = new THREE.Vector3();
export function fit(p, c) {
  const n = c.userData.n, gap = c.userData.gap, u = p.material.uniforms.uDot; p.layers.set(1); p.renderOrder = 30;
  p.onBeforeRender = (r, sc, cam) => { const m = p.matrixWorld.elements, s = Math.hypot(m[0], m[1], m[2]), b = c.boundingSphere, d = Math.max(.4, C0.copy(b.center).applyMatrix4(p.matrixWorld).distanceTo(VIEW.eye) - b.radius * s * .72), px = gap * s * LENS.uLens.value.x / d, f = Math.min(1, Math.pow(px / (VIEW.pitch * VIEW.mirror), 2)), k = Math.max(200, Math.round(n * f)); c.setDrawRange(0, k); u.value = gap * .56 * Math.sqrt(n / k); p.material.uniformsNeedUpdate = true; VIEW.count += k; };
  return p;
}

export { v2 };
