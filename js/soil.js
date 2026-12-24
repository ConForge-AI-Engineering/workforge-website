// The surface of the ground, baked once on the graphics chip: worn soil, clods, stones and wheel tracks, 36 metres to a tile.
import * as THREE from 'three';
import { Pass } from './post.js';

const NOISE = /* glsl */`
vec2 hp(vec2 i,float per){ i=mod(i,per); vec3 q=fract(vec3(i.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float pn(vec2 p,float per){ vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(dot(hp(i,per)*2.-1.,f),dot(hp(i+vec2(1,0),per)*2.-1.,f-vec2(1,0)),u.x),mix(dot(hp(i+vec2(0,1),per)*2.-1.,f-vec2(0,1)),dot(hp(i+1.,per)*2.-1.,f-1.),u.x),u.y); }
// stones: distance to the nearest of a set of scattered centres, and that centre's own number
vec2 cell(vec2 p,float per){ vec2 i=floor(p),f=fract(p); vec2 b=vec2(9.,0.); for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y), h=hp(i+o,per), r=o+.15+.7*h-f; float d=dot(r,r); if(d<b.x) b=vec2(d,fract(h.x*7.3+h.y*3.1)); } return vec2(sqrt(b.x),b.y); }
`;
const HEIGHT = 'varying vec2 vU; uniform float marks;' + NOISE + /* glsl */`
// one pair of wheel or crawler tracks running up the tile
float track(vec2 m,float at,float bend,float seed,float gauge,float wide,float bar,out float rim){ float x=m.x-at-bend*sin(6.28318*(m.y/36.+seed))-bend*.4*sin(12.5664*(m.y/36.+seed*1.7)); x=mod(x+18.,36.)-18.; float d=abs(abs(x)-gauge)/wide, in1=1.-smoothstep(.82,1.,d); rim=smoothstep(1.5,1.08,d)*smoothstep(.95,1.1,d); float side=sign(abs(x)-gauge), t=m.y/bar+side*(abs(abs(x)-gauge)/bar)*.9; float tread=smoothstep(.22,.44,abs(fract(t)-.5)), wear=smoothstep(-.25,.35,pn(m/36.*vec2(21.,17.)+seed*9.,63.)+pn(m/36.*51.,51.)*.5); in1*=mix(.35,1.,smoothstep(-.3,.1,pn(m/36.*vec2(5.,9.)+seed*5.,45.))); rim*=in1>.0?1.:wear; return -in1*(.052-.026*tread*wear); }
void main(){ vec2 u=vU, m=u*36.; vec2 w=vec2(pn(u*9.+3.1,9.),pn(u*9.+7.7,9.))*.05; vec2 q=u+w; float h=0.;
  h+=pn(q*7.,7.)*.150+pn(q*15.+2.,15.)*.085+pn(q*31.+5.,31.)*.046+pn(u*63.+1.,63.)*.026+pn(u*127.+9.,127.)*.013+pn(u*251.,251.)*.0065;
  float r1=1.-abs(pn(q*11.+4.,11.))*2.4, r2=1.-abs(pn(q*24.+8.,24.))*2.4; h+=.055*pow(max(r1,0.),4.)+.030*pow(max(r2,0.),4.);
  vec2 c1=cell(u*76.,76.), c2=cell(u*190.,190.), c3=cell(u*410.,410.); float rough=smoothstep(-.12,.22,pn(u*13.+1.3,13.));
  float tr=0., rim=0., a,b; a=track(m,6.,1.6,.13,1.15,.34,.21,b); tr+=a; rim=max(rim,b); a=track(m,19.5,2.3,.58,1.0,.30,.17,b); tr=min(tr,a); rim=max(rim,b); a=track(m,29.,1.1,.86,1.35,.46,.24,b); tr=min(tr,a); rim=max(rim,b);
  tr*=marks; rim*=marks; float worn=smoothstep(-.02,-.055,tr); h=mix(h,h*.55,worn)+tr+rim*.030*(.6+.8*c2.y);
  float k=(1.-worn)*rough; h+=k*(.050*step(.45,c1.y)*smoothstep(.42,.10,c1.x)+.022*step(.35,c2.y)*smoothstep(.45,.08,c2.x))+(1.-worn*.7)*.008*smoothstep(.5,.05,c3.x);
  gl_FragColor=vec4(h,worn,0.,1.); }`;
const SLOPE = /* glsl */`varying vec2 vU; uniform sampler2D t; uniform float px; void main(){ float e=px, m=e*36.*2.; float l=texture2D(t,vU-vec2(e,0.)).r, r=texture2D(t,vU+vec2(e,0.)).r, d=texture2D(t,vU-vec2(0.,e)).r, u=texture2D(t,vU+vec2(0.,e)).r; vec4 c=texture2D(t,vU); float s=0.; for(int i=0;i<16;i++){ float a=float(i)*2.39996, q=sqrt((float(i)+.5)/16.)*.0105; s+=texture2D(t,vU+vec2(cos(a),sin(a))*q).r; } gl_FragColor=vec4((r-l)/m,(u-d)/m,c.r,(c.r-s/16.)); }`;

/** gives a texture: slope x, slope z, height, how much it stands out of (or sinks into) its surroundings */
export function soil(r, size = 2048, marks = 1) {
  const o = { type: THREE.HalfFloatType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }, a = new THREE.WebGLRenderTarget(size, size, { ...o, type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), b = new THREE.WebGLRenderTarget(size, size, { ...o, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: Math.min(8, r.capabilities.getMaxAnisotropy()) });
  new Pass(HEIGHT, { marks: { value: marks } }).run(r, a); new Pass(SLOPE, { t: { value: a.texture }, px: { value: 1 / size } }).run(r, b); r.setRenderTarget(null); a.dispose(); return b.texture;
}
