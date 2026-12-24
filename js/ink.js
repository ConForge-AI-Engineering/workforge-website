// What everything is made of, and the light it stands in.
// One strong lamp behind the scene, the mist it fills, a few small lamps, and one violet line that lights whatever it passes.
import * as THREE from 'three';

export const PLANES = 2, SPOTS = 10, SEGS = 4;
const list = (n, f) => ({ value: Array.from({ length: n }, f) });
const v4 = (...a) => new THREE.Vector4(...a), v3 = (...a) => new THREE.Vector3(...a), rgb = (...a) => new THREE.Color(...a);

/** shared by every surface: change a value here and the whole world changes */
export const U = {
  uTime: { value: 0 }, uTick: { value: 0 }, uLw: { value: 1.5 }, uLens: { value: 1000 },                                   // seconds; device pixels per css pixel
  uLamp: { value: v4(-3.5, 8, -65, 50) }, uSun: { value: v4(.1, .1, .11, .65) }, uAim: { value: v4(0, 0, 1, -2) },   // the lamp: place, and the distance at which it gives its strength; colour, how tight its glow is
  uMist: { value: v4(0, .02, 400, .6) }, uHaze: { value: v4(0, 0, 0, 0) },    // mist: density, thinning with height, reach, unevenness; light it always holds, ground height
  uClear: { value: v4(0, 0, 0, 0) },                                          // a road cut through the mist: front z, half width, how much is left, on
  uFog: { value: v4(0, 0, 0, 0) }, uInk: { value: rgb(.92, .93, 1) }, uSky: { value: rgb(.0010, .0010, .0014) }, uAmb: { value: .02 }, uFill: { value: .95 }, uFace: { value: .11 }, uTone: { value: v4(1, 1, 1, 0) },
  uSpot: list(SPOTS, () => v4(0, 0, 0, 1)), uSpotC: list(SPOTS, () => v4(1, 1, 1, 0)), uSpotD: list(SPOTS, () => v4(0, -1, 0, -2)),   // small lamps: place + distance of full strength; colour + strength; direction + cone
  uSegA: list(SEGS, () => v4(0, 0, 0, 0)), uSegB: list(SEGS, () => v4(0, 0, 0, 0)), uSegC: list(SEGS, () => v4(.30, .16, 1, 0)),      // the violet line: from, to, colour + strength
  uLP: list(PLANES, () => v4(1, 0, 0, 0)), uLC: list(PLANES, () => v4(.44, .31, 1, 0)), uLO: list(PLANES, () => v4(0, 2, 0, 200)), uLF: list(PLANES, () => v4(1, .1, .35, 0)), uLD: list(PLANES, () => v4(0, 0, -1, 0)), uLS: list(PLANES, () => v4(0, 0, 0, 0)),   // sheets of laser light that draw where they touch
  uRough: { value: v4(1, 1, 1, 0) }, uRoad: { value: v4(60, 8, 7, 0) },       // land: height, middle, fine; ground put in order: front z, softness, half width, amount
  uSlab: { value: v4(0, .1, .5, 0) },                                         // a cast floor instead of soil: on, how light, how wet, distance between joints
  uWater: { value: v4(-1, 0, 0, 0) },                                         // standing water: level, on
  uShadow: { value: null }, uShM: { value: new THREE.Matrix4() }, uShK: { value: v4(1 / 2048, 2, 1, 1) },
  uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uGloss: { value: 0 }, uSoil: { value: null }, uSoil2: { value: null }, uWet: { value: v4(1, .6, 1, .62) },   // soil relief, small puddles, lamp strength on surfaces, how much order smooths the ground
};
/** kept for the lens and the older pages */
export const MIST = { mist: U.uMist, sun: U.uSun, amb: U.uHaze, uSoil: U.uSoil, uSoil2: U.uSoil2, uWet: U.uWet };

export const NOISE3 = /* glsl */`
float h13(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }`;

/** the parts of the light that the surfaces and the mist both need */
export const LIGHT = /* glsl */`
uniform float uTime; uniform vec4 uMist, uHaze, uFog, uLamp, uSun, uAim, uClear, uSpot[${SPOTS}], uSpotC[${SPOTS}], uSpotD[${SPOTS}], uSegA[${SEGS}], uSegB[${SEGS}], uSegC[${SEGS}];
// the lamp from here: direction, and how strong it still is
float beam(vec3 L){ return uAim.w<-1.?1.:mix(.05,1.,smoothstep(uAim.w,mix(uAim.w,1.,.72),-dot(L,uAim.xyz))); }
vec4 lamp(vec3 p){ vec3 q=uLamp.xyz-p; float r=dot(q,q); q*=inversesqrt(r); return vec4(q,uLamp.w*uLamp.w/(r+1.)*beam(q)); }
float phase(float c,float g){ return (1.-g*g)/pow(max(1.+g*g-2.*g*c,1e-3),1.5)*.25+.06; }
// how much of what lies d metres along r still reaches the eye through the mist
float clear(vec3 o,vec3 r,float d){ float a=max(o.y-uHaze.w,0.)*uMist.y, b=max(o.y+r.y*d-uHaze.w,0.)*uMist.y, h=b-a; return exp(-d*uMist.x*(abs(h)<1e-3?exp(-a):(exp(-a)-exp(-b))/h)-max(d-uFog.y,0.)*uFog.x); }
float near(vec3 q,float r){ float d=dot(q,q)/(r*r), w=max(0.,1.-d*d*.0016); return w*w/(d+.05); }
float cone(int i,vec3 L){ return uSpotD[i].w<-1.?1.:smoothstep(uSpotD[i].w,mix(uSpotD[i].w,1.,.55),dot(L,uSpotD[i].xyz)); }
// the lit mist as seen from o along r: brightest towards the lamp
vec3 glow(vec3 o,vec3 r,float soft){ vec3 q=o-uLamp.xyz; float b=dot(r,q), c=dot(q,q), h=sqrt(max(c-b*b,0.)+soft*soft*c+.1), l=(atan((uMist.z+b)/h)-atan(b/h))/h; return uSun.rgb*uLamp.w*uLamp.w*uMist.x*exp(-max(uLamp.y-uHaze.w,0.)*uMist.y)*l*phase(-b/sqrt(c),uSun.w)*exp(-sqrt(c)*uMist.x*.7)+uHaze.rgb; }
`;
export const COMMON = LIGHT + /* glsl */`
uniform float uLw, uAmb, uFace, uGloss; uniform vec3 uInk, uSky;
uniform vec4 uTone, uRough, uRoad, uWater, uSlab, uLP[${PLANES}], uLC[${PLANES}], uLO[${PLANES}], uLF[${PLANES}], uLD[${PLANES}], uLS[${PLANES}];
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy)*2.-1.; }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float gn(vec2 p){ vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(h22(i),f),dot(h22(i+vec2(1,0)),f-vec2(1,0)),u.x),mix(dot(h22(i+vec2(0,1)),f-vec2(0,1)),dot(h22(i+1.),f-1.),u.x),u.y); }
// how much of the ground has been put in order at this place
float cleared(vec2 p){ return uRoad.w*(1.-smoothstep(uRoad.z,uRoad.z*1.5+3.,abs(p.x)))*smoothstep(uRoad.x-uRoad.y,uRoad.x+uRoad.y,p.y); }
float land(vec2 p){
  vec2 q=p+vec2(gn(p*.017+3.1),gn(p*.017-7.3))*10.;
  float h=gn(q*.0125)*9.5+gn(q*.034+11.)*3.6+gn(q*.09+5.)*1.10*uRough.y+gn(q*.31)*.26*uRough.z;
  return mix(h*uRough.x+uRough.w,0.,cleared(p));
}
vec3 lit(vec3 p){ vec3 a=uInk*uAmb; for(int i=0;i<${SPOTS};i++){ if(uSpotC[i].w<.001) continue; vec3 q=uSpot[i].xyz-p; a+=uSpotC[i].rgb*uSpotC[i].w*min(near(q,uSpot[i].w),2.)*cone(i,-normalize(q)); } return a; }
float ggx(vec3 N,vec3 V,vec3 L,float rough,float F0){ vec3 H=normalize(L+V); float nl=max(dot(N,L),0.), nv=max(dot(N,V),.03), nh=max(dot(N,H),0.), a=max(rough*rough,.002), dd=nh*nh*(a*a-1.)+1.; return min(a*a/(3.1416*dd*dd)*.5/mix(2.*nl*nv,nl+nv,a)*(F0+(1.-F0)*pow(1.-max(dot(V,H),0.),5.)),14.); }
// the violet line as a lamp: soft light from its nearest stretch, and its own reflection
vec3 lineOn(vec3 P,vec3 N,vec3 V,vec3 alb,float rough,float F0){ vec3 o=vec3(0.); for(int i=0;i<${SEGS};i++){ float k=uSegC[i].w; if(k<.001) continue; vec3 a=uSegA[i].xyz, ab=uSegB[i].xyz-a; float len=length(ab); if(len<.05) continue; vec3 u=ab/len, w=P-a; float s=dot(w,u), d=length(w-u*s)+.04, sa=-s, sb=len-s, arc=.5*(sb/sqrt(sb*sb+d*d)-sa/sqrt(sa*sa+d*d)); vec3 L=normalize(a+u*clamp(s,0.,len)-P+1e-4); float E=k*arc/d;
    o+=uSegC[i].rgb*E*alb*.32*max(dot(N,L),0.); vec3 r=reflect(-V,N), l0=a-P; float ru=dot(r,u), t=clamp((dot(r,l0)*ru-dot(l0,u))/max(1.-ru*ru,.02),0.,len); vec3 L2=l0+u*t; float d2=length(L2); L2/=d2; o+=uSegC[i].rgb*k*ggx(N,V,L2,max(rough,.12),F0)*max(dot(N,L2),0.)/(d2+.15)*.5; } return o; }
vec3 lampsOn(vec3 P,vec3 N,vec3 V,vec3 alb,float rough,float F0){ vec3 o=vec3(0.); for(int i=0;i<${SPOTS};i++){ float w=uSpotC[i].w; if(w<.001) continue; vec3 q=uSpot[i].xyz-P; float a=near(q,uSpot[i].w)*w; if(a<.0004) continue; vec3 L=normalize(q); a*=cone(i,-L); o+=uSpotC[i].rgb*a*max(dot(N,L),0.)*(alb*.32+ggx(N,V,L,rough,F0)); } return o; }
`;
export const SHADE = /* glsl */`
uniform highp sampler2DShadow uShadow; uniform mat4 uShM; uniform vec4 uShK; uniform float uTick, uFill;
const vec2 DISC[10]=vec2[10](vec2(.12,-.05),vec2(.71,.32),vec2(-.40,.73),vec2(-.72,-.45),vec2(.28,-.88),vec2(.95,-.35),vec2(-.31,.22),vec2(.36,.87),vec2(-.96,.18),vec2(-.22,-.62));
// has the lamp's light reached p? uShK: one texel, spread of the view from the lamp, depth scale, strength
float shadow(vec3 p,vec3 n){ if(uShK.w<.01) return 1.; float r=distance(uLamp.xyz,p), tx=uShK.x*uShK.y*r; vec4 q=uShM*vec4(p+n*tx*1.6,1.); if(q.w<.5) return 1.; vec3 c=q.xyz/q.w; vec2 e=abs(c.xy-.5); if(max(e.x,e.y)>.497||c.z>1.) return 1.; float z=c.z-uShK.z/(r*r)*tx*2.2, a=(h12(gl_FragCoord.xy)+uTick)*6.283, s=0.; mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a))*uShK.x*3.0; for(int i=0;i<10;i++) s+=textureLod(uShadow,vec3(c.xy+m*DISC[i],z),0.); return mix(1.,s*.1,uShK.w); }
`;
export const LINES = /* glsl */`
varying vec3 vP;
vec3 laser(vec3 p){ vec3 o=vec3(0.); vec3 dx=dFdx(vP), dy=dFdy(vP);
  for(int i=0;i<${PLANES};i++){ if(uLC[i].w<.002) continue; float s=dot(uLP[i].xyz,p)-uLP[i].w, w=max(length(vec2(dot(uLP[i].xyz,dx),dot(uLP[i].xyz,dy))),.0004), many=1.; if(uLS[i].x>0.){ float j=clamp(floor(s/uLS[i].x+.5),-ceil(uLS[i].y),ceil(uLS[i].y)); s-=j*uLS[i].x; many=j==0.?1.:uLS[i].z*clamp(uLS[i].y-abs(j)+1.,0.,1.); } float d=abs(s)/w/uLw; vec3 q=p-uLO[i].xyz; float fall=exp(-length(q)/uLO[i].w);
    float core=1.-smoothstep(uLF[i].x*.55,uLF[i].x*.55+.8,d), a=abs(s)/uLF[i].y; float pulse=1.; if(uLD[i].w>0.){ float k=fract(dot(q,uLD[i].xyz)/46.-uTime*.55); pulse=.75+uLD[i].w*(smoothstep(.0,.02,k)*exp(-k*9.)); }
    o+=((uLC[i].rgb*.35+.65)*core*4.6+uLC[i].rgb*(exp(-a*2.2)*.55+exp(-a*.6)*.14))*uLC[i].w*fall*pulse*many; }
  return o; }
vec3 air(vec3 c,vec3 p,vec3 eye){ vec3 v=p-eye; float d=length(v); return mix(uSky,c,clear(eye,v/d,d)); }
`;
// how light, how rough, how metallic, how much it glows. The order is the one in build/export.py
export const NAMES = ['body', 'accent', 'dark', 'steel', 'track', 'glass', 'lamp', 'violet', 'con', 'jacket', 'pants', 'vest', 'strip', 'skin', 'glove', 'boot', 'hat', 'cdark', 'rshell', 'rdark', 'reye', 'paper', 'red', 'led', 'shell', 'wood', 'screen', 'road', 'mark', 'tank', 'pipe', 'white'];
const STUFF = [[.17, .42, 0, 0], [.26, .36, 0, 0], [.028, .55, 0, 0], [.42, .34, 1, 0], [.16, .46, .8, 0], [.02, .07, 0, 0], [.6, .4, 0, 5], [.3, .4, 0, 0], [.22, .78, 0, 0], [.060, .80, 0, 0], [.035, .84, 0, 0], [.26, .70, 0, 0], [.62, .62, 0, 0], [.11, .58, 0, 0], [.05, .7, 0, 0], [.025, .55, 0, 0], [.70, .30, 0, 0], [.05, .78, 0, 0], [.30, .33, 0, 0], [.030, .40, .35, 0], [.010, .10, 0, 0], [.62, .86, 0, 0], [.18, .38, 0, 0], [.2, .4, 0, 2.4], [.40, .34, 0, 0], [.14, .82, 0, 0], [.05, .2, 0, .6], [.045, .66, 0, 0], [.45, .6, 0, 0], [.34, .36, .35, 0], [.34, .34, .7, 0], [.58, .6, 0, 0]];
// a little colour, because real things have it, and what kind of thing it is: 1 cloth and skin, 2 reflective tape, 3 painted steel, 4 bare worn steel
const HUE = { accent: [1.42, .98, .26, 3], body: [1, 1, 1.04, 3], dark: [1, 1, 1, 0], steel: [1, 1, 1.02, 0], track: [1.14, 1, .84, 4], con: [1.05, 1, .93, 0], jacket: [.72, .94, 1.42, 1], pants: [.92, .98, 1.12, 1], vest: [.98, 1.14, .16, 1], strip: [1, 1, 1.03, 2], skin: [2.1, 1.36, 1.04, 1], glove: [1.25, 1, .66, 1], boot: [1.35, .96, .62, 1], hat: [1.02, 1, .96, 0], cdark: [1.05, 1, .95, 1], paper: [1.05, 1, .92, 0], red: [2.6, .38, .22, 0], wood: [1.35, 1, .64, 0] };
const VERT = /* glsl */`attribute vec4 aX; varying vec3 vP,vN,vO,vD; varying float vA,vK,vSk; varying vec4 vM,vH; uniform float uLift; uniform float uLens, uLw; uniform vec2 uThin; const vec4 STUFF[${STUFF.length}]=vec4[${STUFF.length}](${STUFF.map(q => `vec4(${q.map(x => x.toFixed(3)).join()})`).join()});
const vec4 HUE[${STUFF.length}]=vec4[${STUFF.length}](${NAMES.map(n => `vec4(${(HUE[n] || [1, 1, 1, 0]).map(x => x.toFixed(3)).join()})`).join()});
void main(){ vec4 w=vec4(position,1.); vec3 n=normal; vO=position;
  #ifdef LIFT
    w.y+=floor((position.y+1.)/5.)*uLift;
  #endif
  #ifdef USE_INSTANCING
    w=instanceMatrix*w; n=mat3(instanceMatrix)*n;
  #endif
  #ifdef USE_INSTANCING
    vD=(modelMatrix*w).xyz;
  #else
    vD=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
  #endif
  vK=aX.y; vSk=aX.z; vH=HUE[int(min(aX.y,31.)+.5)]; w=modelMatrix*w; vP=w.xyz; vN=mat3(modelMatrix)*n; vA=aX.x/255.; vM=STUFF[int(min(aX.y,31.)+.5)]; if(uThin.x>=0.&&abs(aX.y-uThin.x)<.5){ float d=-(viewMatrix*w).z; w.xyz+=normalize(vN)*max(0.,.62*d/(uLens*uLw)-uThin.y); } gl_Position=projectionMatrix*viewMatrix*w; }`;
const CLIP = 'if(dot(uClip.xyz,vP)>uClip.w||dot(uClip2.xyz,vP)>uClip2.w) discard;';

/** a real thing in a dark place: { mat: surfaces, edge: the light its edges catch, depth: for the shadow, u: its own settings }
 *  o.skin: extra shader code that may change M (lightness, roughness, metal, glow), N and add to `own`; o.uniforms: what it needs */
export function ink(o = {}) {
  const u = { uClip: { value: v4(0, 0, 0, 1e6) }, uClip2: { value: v4(0, 0, 0, 1e6) }, uAmt: { value: 1 }, uTint: { value: rgb(1, 1, 1) }, uEdge: { value: o.edge ?? 0 }, uLift: { value: 0 }, uGhost: { value: 0 }, uCap: { value: v4(.62, .60, 1, 0) }, uPts: { value: v4(0, 1, 1, 0) }, uAlb: { value: .2 }, uSheen: { value: 1 }, uDirt: { value: o.dirt ?? 1 }, uHue: { value: o.hue ?? .85 }, uThin: { value: new THREE.Vector2(-1, 0) }, uLens: U.uLens, uLw: U.uLw, ...o.uniforms }, defines = { ...(o.lift && { LIFT: 1 }) }, uniforms = { ...U, ...u };
  const mat = new THREE.ShaderMaterial({ uniforms, defines, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, vertexShader: VERT, fragmentShader: COMMON + NOISE3 + SHADE + LINES + /* glsl */`
    varying vec3 vN,vO,vD; varying float vA,vK,vSk; varying vec4 vM,vH; uniform vec4 uClip,uClip2; uniform vec3 uTint; uniform float uAmt,uGhost,uDirt,uHue; uniform vec4 uCap; uniform sampler2D uSoil2; uniform vec4 uWet; ${o.head || ''}
    void main(){ ${CLIP} vec3 z=laser(vP), own=vec3(0.); vec3 g=normalize(cross(dFdx(vP),dFdy(vP))), V=normalize(cameraPosition-vP), N=normalize(vN); if(dot(g,V)<0.) g=-g; if(dot(N,g)<0.) N=-N; vec4 M=vM; float ao=mix(.12,1.,vA*vA);
      // dirt and wear, laid on from the side that faces it most
      vec3 hue=mix(vec3(1.),vH.rgb,uHue); // people are not all one colour: each person carries one of four skin tones, set when they are made
      if(abs(vK-13.)<.5){ float t=floor(vSk+.5); if(t<.5){ M.x=.27; hue=mix(vec3(1.),vec3(1.45,1.20,1.06),uHue); } else if(t<1.5){ M.x=.020; hue=mix(vec3(1.),vec3(1.70,1.20,1.),uHue); } else if(t<2.5){ M.x=.052; hue=mix(vec3(1.),vec3(1.95,1.33,1.),uHue); } else { M.x=.12; hue=mix(vec3(1.),vec3(1.85,1.48,1.10),uHue); } } vec3 w=abs(N); vec2 q=w.y>max(w.x,w.z)?vD.xz:w.x>w.z?vD.zy:vD.xy; vec4 d=texture2D(uSoil2,q*.21); float far=smoothstep(60.,8.,length(cameraPosition-vP))*uDirt; M.x*=1.+(d.w*(vH.w>2.5&&vH.w<3.5?4.:14.))*far*(1.-M.z*.5); M.x=max(M.x,.004); M.y=clamp(M.y+d.w*5.*far,.05,.95); vec3 t=w.y>max(w.x,w.z)?vec3(d.x,0.,d.y):w.x>w.z?vec3(0.,d.y,d.x):vec3(d.x,d.y,0.); N=normalize(N-t*far*mix(.02,.16,smoothstep(.5,.85,M.y)));
      float kind=vH.w, eye=length(cameraPosition-vP); if(kind>.5&&uDirt>0.){ float near1=smoothstep(34.,9.,eye);
        if(kind<1.5){ float m=smoothstep(.42,.02,vD.y)*(.55+.45*vn(vD*21.)); M.x=mix(M.x,.075,m*.75); hue=mix(hue,vec3(1.18,1.,.78),m*.75); M.y=mix(M.y,.92,m); if(M.y>.5) N=normalize(N+(vn(vD*vec3(260.,40.,260.))-.5)*.16*near1); }
        else if(kind>2.5){ // paint worn through on the edges and corners, rust and dust in the low places
          float bend=length(fwidth(normalize(vN)))/max(length(fwidth(vP)),1e-5), n=vn(vD*7.)*.6+vn(vD*31.)*.4, chip=smoothstep(18.,70.,bend)*smoothstep(.40,.62,n)*near1+smoothstep(.74,.80,vn(vD*3.1)*.5+vn(vD*17.)*.5)*near1*.8; chip=min(chip,1.); if(kind<3.5){ M=mix(M,vec4(.24,.42,.85,0.),chip*.8); hue=mix(hue,vec3(1.08,1.,.92),chip*.8); }
          float dust=smoothstep(.45,.8,vn(vD*vec3(1.7,.9,1.7)+4.)*.6+vn(vD*6.)*.25+(1.-vA)*mix(.16,.55,step(3.5,kind)))*mix(.42,.8,step(3.5,kind)); if(kind<3.5){ float run=smoothstep(.56,.80,vn(vec3(vD.x*11.,vD.y*.8,vD.z*11.))*.7+vn(vec3(vD.x*37.,vD.y*1.7,vD.z*37.))*.3)*(1.-w.y); dust=max(dust,run*.42); } M.x=mix(M.x,.085,dust*.7); M.y=mix(M.y,.88,dust); M.z*=1.-dust*.9; hue=mix(hue,vec3(1.2,1.,.76),dust*.8); } }
      { ${o.skin || ''} }
      if(abs(vK-18.)<.5||abs(vK-19.)<.5){ float rr=pow(1.-max(dot(N,V),0.),3.2); own+=vec3(.46,.36,1.15)*rr*(abs(vK-18.)<.5?.55:.26)*uAmt; }
      vec4 K=lamp(vP); float k=dot(N,K.xyz), sh=k>-.05?shadow(vP,g):0., F0=mix(.04,M.x,M.z), nv=max(dot(N,V),.02), s1=1.-M.y; vec3 alb=M.x*(1.-M.z)*hue;
      vec3 c=uSun.rgb*min(K.w,6.)*uWet.z*9.*sh*max(k,0.)*(alb*.32+ggx(N,V,K.xyz,M.y,F0)); c+=glow(vP,reflect(-V,N),mix(.06,.7,M.y))*(F0+(max(s1,F0)-F0)*pow(1.-nv,5.))*ao*mix(1.4,.5,M.y); c+=uInk*uAmb*(.45+.55*N.y)*M.x*hue*ao; { vec3 kl=normalize(normalize(V)+vec3(-.55*V.z,.62,.55*V.x)); float kd=max(dot(N,kl),0.); c+=uInk*uFace*(kind>.5?1.:.55)*(.10+kd*kd*1.1)*(M.x*hue+pow(max(dot(N,normalize(kl+V)),0.),mix(60.,8.,M.y))*.10*(1.-M.y))*ao; } c+=glow(vP,N,.9)*alb*ao*uFill*(kind<.5?.6:kind<2.5?3.2:1.7); if(kind>.5&&kind<2.5) c+=uSun.rgb*min(K.w,6.)*uWet.z*sh*pow(1.-nv,3.)*smoothstep(-.3,.3,k)*(.22+alb*2.4); if(kind>1.5&&kind<2.5) c+=uSun.rgb*min(K.w,6.)*pow(max(dot(V,K.xyz),0.),8.)*sh*2.;
      c+=(lampsOn(vP,N,V,alb,M.y,F0)+lineOn(vP,N,V,alb,M.y,F0))*mix(.3,1.,ao); c=c*uTint*uAmt*uTone.x+uInk*M.w*uAmt+own; if(uCap.w>0.&&!gl_FrontFacing){ c=uCap.rgb*uCap.w; z*=.6; }
      if(uGhost>0.) { c*=1.-uGhost; z*=1.-.6*uGhost; } gl_FragColor=vec4(air(c+z*mix(.35,1.,vA),vP,cameraPosition),1.); }` });
  // edges are bevels: they shine only where they face the light, and not in shadow
  const edge = new THREE.ShaderMaterial({ uniforms, defines, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: LIGHT + 'uniform highp sampler2DShadow uShadow; uniform mat4 uShM; uniform vec4 uShK; varying float vS;\n' + VERT.replace(/\}$/, 'float r=distance(uLamp.xyz,vP), tx=uShK.x*uShK.y*r; vec4 q=uShM*vec4(vP+normalize(vN)*tx*2.5,1.); vec3 c=q.xyz/q.w; vec2 e=abs(c.xy-.5); vS=q.w<.5||max(e.x,e.y)>.49||uShK.w<.01?1.:textureLod(uShadow,vec3(c.xy,c.z-uShK.z/(r*r)*tx*3.),0.); }'), fragmentShader: COMMON + /* glsl */`
    varying vec3 vP,vN; varying float vA,vS; varying vec4 vM; uniform vec4 uClip,uClip2,uWet; uniform vec3 uTint; uniform float uAmt,uEdge,uGhost;
    void main(){ ${CLIP} vec3 v=cameraPosition-vP; float d=length(v); vec3 V=v/d, N=normalize(vN); vec4 K=lamp(vP); vec3 H=normalize(K.xyz+V); float k=max(dot(N,K.xyz),0.)*vS, s=pow(max(dot(N,H),0.),10.)*vS; vec3 c=uSun.rgb*K.w*uWet.z*(1.0*k+2.2*s)+(lampsOn(vP,N,V,vec3(.35),.4,.04)+lineOn(vP,N,V,vec3(.35),.5,.04))*.6; gl_FragColor=vec4(c*uTint*mix(.25,1.,vA)*uEdge*uAmt*uTone.x*(1.-uGhost)*clear(cameraPosition,-V,d),1.); }` });
  const depth = new THREE.ShaderMaterial({ uniforms: u, defines, side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, vertexShader: VERT, fragmentShader: `varying vec3 vP; uniform vec4 uClip,uClip2; uniform float uGhost; void main(){ ${CLIP} if(uGhost>.6) discard; gl_FragColor=vec4(1.); }` });
  mat.userData.depth = depth; return { mat, edge: o.edge ? edge : null, depth, u, o };
}

/** settings of the laser scan (used by the point clouds) */
export const SCAN = { uScan: { value: v4(0, 0, 2, 1000) }, uLay: { value: v4(5.2, 2.1, .62, .5) }, uSweep: { value: v4(0, 0, 0, .3) }, uSweepK: { value: v4(0, 1, 0, 1.6) }, uGround: { value: v4(.9, .10, 0, 1) } };
export const SWEEP = /* glsl */`uniform vec4 uSweep, uSweepK; vec2 swept(vec3 p){ return vec2(0.,99.); }
`;

/** wet, worn earth. Where it lies lower than the water there is water, and the water mirrors the scene */
export function landMaterial(level) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, uLv: { value: level } }, side: THREE.DoubleSide,
    vertexShader: COMMON + /* glsl */`uniform vec4 uLv; varying vec3 vP; varying vec4 vG;       // cell, inner half size, centre x, centre z
      void main(){ vec2 g=position.xz*uLv.x, p=g+uLv.zw; float y=land(p), e=max(uLv.x*.8,.25); vG=vec4((land(p+vec2(e,0.))-y)/e,(land(p+vec2(0.,e))-y)/e,cleared(p),y); if(uWater.y>.5) y=max(y,uWater.x); if(max(abs(g.x),abs(g.y))<uLv.y-uLv.x*3.) y-=3.+uLv.x*3.; vP=vec3(p.x,y,p.y); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader: COMMON + SHADE + LINES + /* glsl */`uniform mat4 uReflM; uniform sampler2D uRefl,uSoil,uSoil2; uniform vec4 uWet; varying vec4 vG;
      void main(){ vec3 P=vP; vec2 p=P.xz; float c0=vG.z; vec3 E=cameraPosition-P; float dist=length(E); vec3 V=E/dist; vec4 K=lamp(P);
        // soil: two sizes of the same worn surface, turned against each other
        mat2 R=mat2(.8,.6,-.6,.8); vec4 a1=texture2D(uSoil,p/36.), a2=texture2D(uSoil2,R*p/9.7+.37); float rough=1.-c0*uWet.w; vec2 sl=(a1.xy*mix(1.,.4,c0)+transpose(R)*a2.xy*.55)*uWet.x*rough; float cav=a1.w+a2.w*.35, low=(a1.z+a2.z*.2)*rough;
        // water stands where the ground is low; the ground around it is dark and damp
        float patchy=(gn(p*.095+2.)+gn(p*.31+6.)*.62+gn(p*1.1)*.22-low*1.6)*rough, deep=uWater.x-vG.w-low*.55, water=uWater.y*smoothstep(-.006,.014,deep), damp=max(uWater.y*smoothstep(-.20,.02,deep),smoothstep(-.16,.20,patchy)), pool=max(water,smoothstep(.17,.31,patchy)*uWet.y); vec2 g=vG.xy*(1.-water); sl*=1.-pool*.985; vec2 rip=vec2(gn(p*2.3+uTime*.35),gn(p*2.3-uTime*.31+9.))*.006*water;
        float cut=1.; if(uSlab.x>0.){ float n=gn(p*.23+4.)+gn(p*.71)*.5+gn(p*2.3)*.18; pool=mix(pool,smoothstep(.10,.34,n+uSlab.z-.5),uSlab.x); sl*=mix(1.,.10,uSlab.x)*(1.-pool*.9); if(uSlab.w>0.){ vec2 j=abs(fract(p/uSlab.w+.5)-.5)*uSlab.w; float w=max(.012,dist*.0011); cut=1.-.75*uSlab.x*(1.-smoothstep(w*.5,w*1.5,min(j.x,j.y)))*.012/w*1.6; } }
        vec3 N=normalize(vec3(-g.x-sl.x+rip.x,1.,-g.y-sl.y+rip.y)); vec2 nx=dFdx(sl), ny=dFdy(sl); float al=mix(mix(.86,.50,damp),.055,pool), var=min(.5*(dot(nx,nx)+dot(ny,ny)),.12); al=sqrt(sqrt(clamp(al*al*al*al+var,.00002,1.))); float alb=mix(mix(.062,.026,damp),.006,pool)*(1.+clamp(cav*9.,-.7,.5)); if(uSlab.x>0.){ float m=1.+gn(p*.9)*.35+gn(p*7.)*.2+a2.w*8.; alb=mix(alb,uSlab.y*m*mix(1.,.45,pool)*cut,uSlab.x); al=mix(al,mix(.40,.09,pool),uSlab.x); } float occ=clamp(1.+cav*9.,.2,1.2), nv=max(dot(N,V),.02), k=max(dot(N,K.xyz),0.), sh=k>0.||pool>0.?shadow(P,normalize(vec3(-g.x,1.,-g.y))):0.; if(sh>.01&&dist<70.&&pool<.95){ float fade=smoothstep(70.,30.,dist), l=length(K.xz), up=max(K.y/l,.02), h0=low, dk=0., st=mix(.05,.16,smoothstep(4.,40.,dist))*(.7+.6*fract(h12(gl_FragCoord.xy)+uTick)); vec2 w=K.xz/l; for(int i=0;i<7;i++){ vec2 q=p+w*st; float h=(textureLod(uSoil,q/36.,1.5).z+textureLod(uSoil2,R*q/9.7+.37,1.5).z*.2)*rough*uWet.x; dk=max(dk,(h-h0*uWet.x-st*up)/(.006+st*.10)); st*=1.72; } sh*=mix(1.,1.-smoothstep(0.,1.,dk),fade); }
        vec3 rf=reflect(-V,N); rf.y=abs(rf.y); float Fe=.03+.97*pow(1.-nv,5.); vec3 c=uSun.rgb*K.w*uWet.z*26.*sh*k*(alb*.20+ggx(N,V,K.xyz,al,mix(.018,.045,max(damp,pool)))), seen=glow(P,rf,mix(.75,.05,pool));
        // in standing water: the scene itself
        if(uGloss>.001&&pool>.02){ vec4 q=uReflM*vec4(P.x,uWater.x,P.z,1.); vec2 u=q.xy/q.w+N.xz*vec2(.35,.5)*(.3+pool); vec2 b=smoothstep(vec2(0.),vec2(.004),u)*smoothstep(vec2(1.),vec2(.996),u); if(b.x*b.y>0.) seen=mix(seen,textureLod(uRefl,u,mix(3.5,.4,water)).rgb,pool*uGloss*b.x*b.y); }
        c+=seen*Fe*mix(.35*occ,1.,pool)+uInk*uAmb*alb*(.35+.65*N.y)*occ; c+=lampsOn(P,N,V,vec3(alb),al,.04)*mix(occ,1.,.4)+lineOn(P-vec3(0.,.30,0.),N,V,vec3(alb*3.2),max(al,.24),.05)*occ;
        c=c*uTone.y+laser(P)*(.25+.75*occ)*.8; gl_FragColor=vec4(air(c,P,cameraPosition),1.); }` });
}
/** the ground as the shadow map sees it */
export const landDepth = uLv => new THREE.ShaderMaterial({ uniforms: { ...U, uLv }, side: THREE.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4, vertexShader: COMMON + 'uniform vec4 uLv; void main(){ vec2 g=position.xz*uLv.x, p=g+uLv.zw; float y=land(p)-.03; if(max(abs(g.x),abs(g.y))<uLv.y-uLv.x*3.) y-=3.+uLv.x*3.; gl_Position=projectionMatrix*viewMatrix*vec4(p.x,y,p.y,1.); }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.); }' });
export function skyMaterial() {
  return new THREE.ShaderMaterial({ uniforms: U, side: THREE.BackSide, depthWrite: false, vertexShader: 'void main(){ vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }', fragmentShader: 'uniform vec3 uSky; void main(){ gl_FragColor=vec4(uSky,1.); }' });
}
/** dust and drizzle in the air, sharp only where the lens is focused; it shows only where there is light */
export function dustMaterial() {
  return new THREE.ShaderMaterial({ uniforms: { ...U, uPxl: { value: 800 }, uFocus: { value: 14 }, uDust: { value: .45 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: COMMON + /* glsl */`attribute vec4 aR; uniform float uPxl,uFocus,uDust; varying float vK; varying vec3 vC;
      void main(){ vec3 B=vec3(34.,14.,40.), p=position*B+vec3(uTime*.10*(aR.x-.3),uTime*.05*(aR.y-.5),uTime*.07*(aR.z-.5)); p=mod(p-cameraPosition+B*.5,B)-B*.5+cameraPosition; vec4 v=viewMatrix*vec4(p,1.); float d=-v.z; float r=.0025+.004*aR.w*aR.w, s=r*uPxl/d, co=abs(d-uFocus)/d*uPxl*.006; float S=max(1.5,s*2.+co); gl_PointSize=min(S,30.);
        vec3 r1=normalize(p-cameraPosition); vec4 K=lamp(p); vK=uDust*min(1.,(s*2.*s*2.+.6)/(S*S))*smoothstep(.8,3.,d)*(1.-smoothstep(12.,20.,d))*step(land(p.xz)+.1,p.y); vC=lit(p)+uSun.rgb*K.w*phase(dot(r1,K.xyz),.8)*3.; gl_Position=projectionMatrix*v; }`,
    fragmentShader: 'varying float vK; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*vK*.5*(1.-smoothstep(.6,1.,d)),1.); }' });
}
/** a drawn path of light; it never gets thinner than a pixel */
export function glowLine(points, r = .02, seg = 200, closed = false, col = [.36, .22, 1]) {
  const c = points.getPoint ? points : new THREE.CatmullRomCurve3(points, closed, 'centripetal'), g = new THREE.TubeGeometry(c, seg, r, 5, closed);
  const m = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uMist: U.uMist, uB: { value: 1 }, uA: { value: 0 }, uK: { value: 1 }, uC: { value: rgb(...col) }, uHot: { value: .45 }, uFlow: { value: v3(0, 0, 0) }, uDash: { value: v3(0, 0, 0) }, uTip: { value: 3 }, uTail: { value: 0 }, uMin: { value: .0007 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying float vS,vZ; uniform float uMin; void main(){ vS=uv.x; vec4 p=modelViewMatrix*vec4(position,1.); vZ=-p.z; p.xyz+=normalize(normalMatrix*normal)*max(0.,vZ*uMin-${r.toFixed(4)}); gl_Position=projectionMatrix*p; }`,
    fragmentShader: `varying float vS,vZ; uniform float uTime,uB,uA,uK,uHot,uTip,uTail; uniform vec4 uMist; uniform vec3 uC,uFlow,uDash; void main(){ float on=step(vS,uB)*smoothstep(uA,uA+.02,vS+1e-4), tip=exp(-pow((uB-vS)/.006,2.))*step(uB,.999); float d=uDash.x>0.?smoothstep(uDash.y-.06,uDash.y+.06,abs(fract(vS*uDash.x)-.5)*2.):1.; float k=fract(vS*uFlow.x-uTime*uFlow.y); float p=uFlow.x>0.?.25+uFlow.z*smoothstep(1.,.97,k)*exp(-(1.-k)*7.):1.; on*=mix(1.,.10+.90*pow(clamp(vS/max(uB,.001),0.,1.),2.2),uTail); if(on*d<.003) discard; gl_FragColor=vec4((mix(uC,vec3(1.),uHot)*on*d*p*2.2+uTip*tip)*uK*exp(-vZ*uMist.x*.6),1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(1); o.renderOrder = 40; o.u = m.uniforms; o.curve = c; return o;
}

/** where something heavy touches the earth it is dark: soft patches laid on the ground under feet and tracks. list: [x, z, half width, half length], in the thing's own directions */
const TOUCH = new THREE.ShaderMaterial({ uniforms: { uMist: U.uMist, uHaze: U.uHaze, uFog: U.uFog }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendEquation: THREE.AddEquation,
  vertexShader: 'varying vec2 vU; varying vec3 vP; attribute float aS; varying float vS; void main(){ vU=uv*2.-1.; vS=aS; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec2 vU; varying vec3 vP; varying float vS; uniform vec4 uMist; void main(){ vec2 a=abs(vU); float d=length(max(a-vec2(.45),0.))/.55, k=(1.-smoothstep(0.,1.,d))*vS*exp(-distance(cameraPosition,vP)*uMist.x); gl_FragColor=vec4(vec3(1.-k),1.); }' });
export function touch(list, y = .02) { const P = [], W = [], S = [], I = []; list.forEach(([x, z, a, b, s = .8], i) => { for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { P.push(x + (u * 2 - 1) * a, y, z + (v * 2 - 1) * b); W.push(u, v); S.push(s); } I.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(W, 2)); g.setAttribute('aS', new THREE.Float32BufferAttribute(S, 1)); g.setIndex(I); const m = new THREE.Mesh(g, TOUCH); m.renderOrder = 5; m.userData.touch = 1; return m; }
