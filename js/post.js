// What a lens does: glow, focus, a little colour at the edges, film grain.
import * as THREE from 'three';
import { U, MIST, LIGHT, NOISE3, SPOTS, SEGS } from './ink.js';
export { MIST };

const VS = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); tri.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
export class Pass { constructor(fs, uniforms = {}, o = {}) { this.u = uniforms; this.m = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms, depthTest: false, depthWrite: false, ...o }); this.q = new THREE.Mesh(tri, this.m); this.q.frustumCulled = false; }
  run(r, to) { r.setRenderTarget(to); r.render(this.q, cam); } }
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });

export class Post {
  constructor(r, q) {
    this.r = r; this.q = q; const t = () => ({ value: null }), n = x => ({ value: x });
    this.down = new Pass(`varying vec2 vU; uniform sampler2D t; uniform vec2 px; uniform float first; vec3 s(float x,float y){ vec3 c=texture2D(t,vU+px*vec2(x,y)).rgb; return first>.5?min(c,vec3(38.)):c; } float k(vec3 c){ return first>.5?1./(1.+max(c.r,max(c.g,c.b))*.5):1.; }
      void main(){ vec3 a=s(-2.,2.),b=s(0.,2.),c=s(2.,2.),d=s(-2.,0.),e=s(0.,0.),f=s(2.,0.),g=s(-2.,-2.),h=s(0.,-2.),i=s(2.,-2.),j=s(-1.,1.),l=s(1.,1.),m=s(-1.,-1.),n=s(1.,-1.);
        vec3 A=(j+l+m+n)*.25,B=(a+b+d+e)*.25,C=(b+c+e+f)*.25,D=(d+e+g+h)*.25,E=(e+f+h+i)*.25; float wa=k(A)*.5,wb=k(B)*.125,wc=k(C)*.125,wd=k(D)*.125,we=k(E)*.125; gl_FragColor=vec4((A*wa+B*wb+C*wc+D*wd+E*we)/(wa+wb+wc+wd+we),1.); }`, { t: t(), px: n(new THREE.Vector2()), first: n(0) });
    this.up = new Pass(`varying vec2 vU; uniform sampler2D t, p; uniform vec2 px; uniform float r; vec3 s(float x,float y){ return texture2D(t,vU+px*vec2(x,y)).rgb; }
      void main(){ vec3 c=s(-1.,1.)+s(1.,1.)+s(-1.,-1.)+s(1.,-1.)+2.*(s(0.,1.)+s(0.,-1.)+s(-1.,0.)+s(1.,0.))+4.*s(0.,0.); gl_FragColor=vec4(mix(texture2D(p,vU).rgb,c/16.,r),1.); }`, { t: t(), p: t(), px: n(new THREE.Vector2()), r: n(.7) });
    this.dof = new Pass(`varying vec2 vU; uniform sampler2D t, z; uniform vec2 px; uniform vec4 f; uniform vec2 nf;
      float lin(vec2 u){ float d=texture2D(z,u).r; return nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); } float coc(float d){ return clamp((d-f.x)/d*f.y,-1.,1.); }
      void main(){ float c0=coc(lin(vU)), a0=abs(c0); vec3 s=min(texture2D(t,vU).rgb,vec3(60.)); float w=1.; vec3 a=s; float mx=a0; vec2 b=mod(floor(gl_FragCoord.xy),4.); float e=(b.x*4.+b.y)/16.;
        for(int i=1;i<TAPS;i++){ float q=sqrt((float(i)-.5+e)/float(TAPS)), g=float(i)*2.39996323+e*6.2831853; vec2 u=vU+vec2(cos(g),sin(g))*q*f.z*px; float c=coc(lin(u)), ac=abs(c); float k=c<c0?ac:min(ac,a0*1.4); float m=smoothstep(q-.12,q+.12,k); a+=min(texture2D(t,u).rgb,vec3(60.))*m; w+=m; mx=max(mx,c<c0?ac*step(q,ac):0.); }
        gl_FragColor=vec4(a/w,mx); }`, { t: t(), z: t(), px: n(new THREE.Vector2()), f: n(new THREE.Vector4(10, 1, 14, 0)), nf: n(new THREE.Vector2(.1, 900)) }, { defines: { TAPS: q.taps || 36 } });
    this.fill = new Pass(`varying vec2 vU; uniform sampler2D t; uniform vec2 px; void main(){ vec4 s=vec4(0.); float w=0.; for(int y=0;y<2;y++) for(int x=0;x<2;x++){ vec4 c=texture2D(t,vU+px*(vec2(x,y)*2.-.5)); float k=.04+c.a; s+=vec4(c.rgb*k,c.a); w+=k; } gl_FragColor=vec4(s.rgb/w,s.a*.25); }`, { t: t(), px: n(new THREE.Vector2()) });
    // light in the mist. The big lamp: steps are spread by the angle they take up around it, and at each step the shadow map says whether the light gets there. Small lamps and the violet line: worked out in one go
    this.fog = new Pass(`varying vec2 vU; uniform sampler2D z; uniform highp sampler2DShadow uShadow; uniform mat4 uShM, inv; uniform vec3 eye, fwd; uniform vec2 nf; uniform vec4 uShK; uniform float tick, lineK;` + LIGHT + NOISE3 + `
      float open(vec3 p){ if(uShK.w<.01) return 1.; vec4 q=uShM*vec4(p,1.); if(q.w<.5) return 1.; vec3 c=q.xyz/q.w; vec2 e=abs(c.xy-.5); if(max(e.x,e.y)>.497||c.z>1.) return 1.; return textureLod(uShadow,vec3(c.xy,c.z-uShK.z/(q.w*q.w)*.05),0.); }
      float dens(vec3 p){ float w=1.; if(uMist.w>0.){ float n=vn(p*vec3(.050,.12,.050)+vec3(uTime*.10,-uTime*.02,uTime*.05))*.65+vn(p*vec3(.16,.34,.16)-vec3(uTime*.13,0.,0.))*.35; w=mix(1.,smoothstep(.22,.78,n)*1.9,uMist.w); } if(uClear.w>0.){ float a=smoothstep(uClear.y*1.25,uClear.y*.75,abs(p.x)-max(0.,p.y-5.)*.25)*smoothstep(uClear.x-14.,uClear.x+14.,p.z); w*=mix(1.,uClear.z,a*uClear.w); } return uMist.x*exp(-max(p.y-uHaze.w,0.)*uMist.y)*w; }
      void main(){ float d=texture2D(z,vU).r, L=nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); vec4 q=inv*vec4(vU*2.-1.,1.,1.); vec3 r=normalize(q.xyz/q.w-eye), sum=vec3(0.); float far=min(L/max(dot(r,fwd),.05),uMist.z), j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+tick);
        vec3 o=uLamp.xyz-eye; float tp=dot(o,r), h=sqrt(max(dot(o,o)-tp*tp,0.)+.12), a=atan(-tp,h), b=atan(far-tp,h);
        // two ways of choosing the steps, weighed together: close around the lamp, and close to the eye where the mist is thick
        float sg=max(uMist.x,.6/far), E=exp(-sg*far); const float N=float(STEPS/2);
        for(int i=0;i<STEPS;i++){ bool odd=(i&1)==1; float u=(float(i>>1)+(odd?j:fract(j+.5)))/N, t=odd?-log(1.-u*(1.-E))/sg:tp+h*tan(mix(a,b,u)), x=(t-tp)/h, rr=h*h*(1.+x*x), w=1./(N*(1./((b-a)*h*(1.+x*x))+sg*exp(-sg*t)/(1.-E))); vec3 p=eye+r*t; sum+=dens(p)*phase(x/sqrt(1.+x*x)*-1.,uSun.w)*beam(normalize(uLamp.xyz-p))*open(p)*clear(eye,r,t)/rr*w; } sum*=uSun.rgb*uLamp.w*uLamp.w;
        sum+=uHaze.rgb*(1.-clear(eye,r,far));
        for(int i=0;i<SPOTN;i++){ float k=uSpotC[i].w; if(k<.001) continue; vec3 l=uSpot[i].xyz, w=eye-l; float rr=uSpot[i].w, p0=dot(r,w), h1=sqrt(max(dot(w,w)-p0*p0,0.)+rr*rr*.0025+.0004), m=clamp(-p0,0.,far), g=(atan((far+p0)/h1)-atan(p0/h1))/h1; sum+=uSpotC[i].rgb*k*rr*rr*g*dens(l)*.16*clear(eye,r,m)*(uSpotD[i].w<-1.?1.:.6); }
        for(int i=0;i<SEGN;i++){ float k=uSegC[i].w; if(k<.001) continue; vec3 A=uSegA[i].xyz, u=uSegB[i].xyz-A, w=eye-A; float len=length(u); if(len<.05) continue; u/=len; float bb=dot(r,u), dd=dot(r,w), e=dot(u,w), s=clamp((e-bb*dd)/max(1.-bb*bb,1e-4),0.,len), t=clamp(dot(A+u*s-eye,r),0.,far); s=clamp(dot(eye+r*t-A,u),0.,len); float x=length(eye+r*t-A-u*s); sum+=uSegC[i].rgb*k*uMist.x*lineK*clear(eye,r,t)/(x*x*1.6+x*.35+.08+t*.004); }
        gl_FragColor=vec4(sum,L); }`, { ...U, z: t(), inv: n(new THREE.Matrix4()), eye: n(new THREE.Vector3()), fwd: n(new THREE.Vector3()), nf: n(new THREE.Vector2(.1, 900)), tick: n(0), lineK: n(.35) }, { defines: { STEPS: q.fog || 24, SPOTN: SPOTS, SEGN: SEGS } });
    // lay the mist over the picture without crossing outlines, and draw the violet line itself: one stroke, always the same width, hidden only by what stands in front of it
    this.join = new Pass(`varying vec2 vU; uniform sampler2D t, f, z; uniform vec2 px, nf, res; uniform vec4 lnA[SEGN], lnB[SEGN]; uniform vec3 lnC; uniform float lw;
      void main(){ vec3 c=texture2D(t,vU).rgb; float d=texture2D(z,vU).r, L=nf.x*nf.y/(nf.y-d*(nf.y-nf.x)); vec2 g=vU/px-.5, i=floor(g); vec4 a=vec4(0.); for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ vec2 o=i+vec2(x,y); vec4 s=texture2D(f,(o+.5)*px); vec2 k=abs(o-g); float w=max(0.,2.-k.x)*max(0.,2.-k.y)/(1e-3+abs(s.a-L)/L*24.+.04); a+=vec4(s.rgb,1.)*w; } c+=a.rgb/max(a.a,1e-5);
        vec2 p=gl_FragCoord.xy; float core=0., h1=0., h2=0.; for(int i=0;i<SEGN;i++){ if(lnA[i].w<=0.) continue; vec2 e=lnB[i].xy-lnA[i].xy; float s=clamp(dot(p-lnA[i].xy,e)/max(dot(e,e),1e-3),0.,1.), x=length(p-lnA[i].xy-e*s)/lw, zz=1./mix(1./lnA[i].z,1./lnB[i].z,s), see=smoothstep(-.02,.0,(L-zz)/zz+.012), w=clamp(5.5/zz,1.25,3.2), k=mix(lnA[i].w,lnB[i].w,s); core=max(core,k*see*(1.-smoothstep(w-.7,w+.7,x))); h1=max(h1,k*exp(-x*x/30.)*(.03+.97*see)); h2=max(h2,k*exp(-x/9.)*(.07+.93*see)); }
        c+=vec3(1.)*core*7.+lnC*(h1*1.0+h2*.22); gl_FragColor=vec4(c,1.); }`, { t: t(), f: t(), z: t(), px: n(new THREE.Vector2()), nf: n(new THREE.Vector2(.1, 900)), res: n(new THREE.Vector2()), lw: n(1), lnC: n(new THREE.Color(.36, .20, 1)), lnA: { value: Array.from({ length: SEGS }, () => new THREE.Vector4(0, 0, 1, 0)) }, lnB: { value: Array.from({ length: SEGS }, () => new THREE.Vector4(0, 0, 1, 0)) } }, { defines: { SEGN: SEGS } });
    this.out = new Pass(`varying vec2 vU; uniform sampler2D t, b, d; uniform vec2 res; uniform float time, bloom, dofOn, expo, fade, ca, sat, toe; uniform vec3 tint; uniform vec4 wipe;
      #include <common>
      #include <tonemapping_pars_fragment>
      vec3 look(vec2 u){ vec3 c=texture2D(t,u).rgb; if(dofOn>.5){ vec4 q=texture2D(d,u); c=mix(c,q.rgb,smoothstep(.16,.42,q.a)); } return c; }
      float hash(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      void main(){ vec2 e=vU-.5; float r2=dot(e,e); vec3 c=look(vU); if(ca>0.){ vec2 o=e*r2*ca; c.r=look(vU+o).r; c.b=look(vU-o).b; }
        c=mix(c,texture2D(b,vU).rgb,bloom); c*=expo*tint; c=c*c/(c+toe); c*=1.-.62*smoothstep(.10,.62,r2);
        c=AgXToneMapping(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,sat); c=max(c,0.); c=mix(c,c*c*(3.-2.*c),.55);
        c=pow(c,vec3(1./2.2)); float g=hash(gl_FragCoord.xy+fract(time*7.3)*917.)-.5; c+=g*mix(.040,.012,smoothstep(0.,.5,l)); c*=fade; gl_FragColor=vec4(c,1.); }`,
      { t: t(), b: t(), d: t(), res: n(new THREE.Vector2()), time: n(0), bloom: n(.11), dofOn: n(0), expo: n(1), fade: n(1), ca: n(0), toe: n(.016), sat: n(1.12), tint: n(new THREE.Vector3(1, 1, 1)), wipe: n(new THREE.Vector4()), toneMappingExposure: n(1) });
    // smooth edges, for screens where one can still see the pixels: find each step in an edge and slide along it (after FXAA by T. Lottes)
    this.aa = new Pass(`varying vec2 vU; uniform sampler2D t; uniform vec2 px; float lum(vec3 c){ return dot(c,vec3(.299,.587,.114)); } float at(vec2 u){ return lum(textureLod(t,u,0.).rgb); }
      void main(){ vec3 c=textureLod(t,vU,0.).rgb; vec2 X=vec2(px.x,0.), Y=vec2(0.,px.y); float m=lum(c), n=at(vU+Y), s=at(vU-Y), e=at(vU+X), w=at(vU-X), hi=max(m,max(max(n,s),max(e,w))), r=hi-min(m,min(min(n,s),min(e,w)));
        if(r<max(.035,hi*.11)){ gl_FragColor=vec4(c,1.); return; }
        float nw=at(vU+Y-X), ne=at(vU+Y+X), sw=at(vU-Y-X), se=at(vU-Y+X), sub=smoothstep(0.,1.,clamp(abs((2.*(n+s+e+w)+nw+ne+sw+se)/12.-m)/r,0.,1.)); sub*=sub*.7;
        bool flat_=abs(nw+ne-2.*n)+2.*abs(w+e-2.*m)+abs(sw+se-2.*s)>=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e); float a=flat_?s:w, b=flat_?n:e, ga=abs(a-m), gb=abs(b-m), g=.25*max(ga,gb); vec2 across=flat_?Y:X, along=flat_?X:Y; if(ga>=gb) across=-across; float edge=.5*(m+(ga>=gb?a:b));
        vec2 u=vU+across*.5, p=u-along, q=u+along; float dp=at(p)-edge, dq=at(q)-edge; bool fp=abs(dp)>=g, fq=abs(dq)>=g; for(int i=0;i<9&&!(fp&&fq);i++){ float k=i<2?1.:i<5?1.5:i<7?2.:4.; if(!fp){ p-=along*k; dp=at(p)-edge; fp=abs(dp)>=g; } if(!fq){ q+=along*k; dq=at(q)-edge; fq=abs(dq)>=g; } }
        float lp=length((vU-p)/px), lq=length((q-vU)/px), off=.5-min(lp,lq)/(lp+lq); if(((lp<lq?dp:dq)<0.)==(m<edge)) off=0.; gl_FragColor=vec4(textureLod(t,vU+across*max(off,sub),0.).rgb,1.); }`, { t: t(), px: n(new THREE.Vector2()) });
    // one picture melts into the next: the last one seen is kept, and fades
    this.melting = new Pass('varying vec2 vU; uniform sampler2D t, o; uniform float k; void main(){ gl_FragColor=vec4(mix(texture2D(t,vU).rgb,texture2D(o,vU).rgb,k),1.); }', { t: t(), o: t(), k: n(0) });
    // what a laser scanner makes of the picture: rows of points on everything it can reach. at: the scanner; k: how much of the picture has turned into points; far: how far the scan has come; man: people, who show in warm light
    this.scan = new Pass(`varying vec2 vU; uniform sampler2D t, z; uniform mat4 inv; uniform vec4 at; uniform float k, far, time, pr; uniform vec4 man[4]; uniform vec3 eye;
      void main(){ vec3 c=texture2D(t,vU).rgb; float d=texture2D(z,vU).r; vec4 q=inv*vec4(vU*2.-1.,d*2.-1.,1.); vec3 P=q.xyz/q.w, r=P-at.xyz; float R=length(r), away=length(P-eye); vec2 a=vec2(atan(r.x,-r.z)*220.,asin(clamp(r.y/R,-1.,1.))*300.), X=dFdx(a), Z=dFdy(a), lod=min(vec2(1.),exp2(floor(log2(vec2(.42)/(vec2(length(vec2(X.x,Z.x)),length(vec2(X.y,Z.y)))*sqrt(pr)+1e-5))))); a*=lod; mat2 J=mat2(X*lod,Z*lod); a.x+=.5*mod(floor(a.y),2.);
        vec2 id=floor(a); vec3 h=fract(sin(vec3(dot(id,vec2(12.99,78.23)),dot(id,vec2(39.35,11.13)),dot(id,vec2(73.16,52.24))))*43758.5453); float g=determinant(J), r0=(.50+.34*h.z)*sqrt(pr)*mix(1.,.72,smoothstep(12.,45.,away)); vec2 to=abs(g)>1e-7?inverse(J)*(fract(a)-.5-(h.xy-.5)*.7):vec2(9.); float dot_=(1.-smoothstep(r0-.5,r0+.6,length(to)))*step(.08,h.z)*(.55+.75*h.x)*smoothstep(-.93,-.80,r.y/R); float hit=step(d,.99999)*smoothstep(130.,40.,R)*smoothstep(far+.4,far-.4,R), front=exp(-abs(R-far)*.9)*step(d,.99999), turn=fract(atan(r.x,-r.z)/6.28318-time*.16), sweep=exp(-turn*7.);
        float warm=0.; for(int i=0;i<4;i++) if(man[i].w>0.) warm=max(warm,step(length(P.xz-man[i].xz),man[i].w)*step(man[i].y+.03,P.y)*step(P.y,man[i].y+2.1));
        vec3 near_=mix(vec3(.92,.95,1.05),vec3(.46,.40,1.05),smoothstep(5.,20.,R)), col=mix(near_,vec3(.16,.13,.62),smoothstep(18.,60.,R)); col=mix(col,vec3(1.25,.62,.20)*1.7,warm); float l=dot(c,vec3(.3,.6,.1)); vec3 p=col*dot_*(.34+2.9*min(l*5.,1.)+.8*sweep)*hit*1.7+vec3(.42,.30,1.)*front*dot_*1.6+vec3(1.25,.50,.12)*warm*(.10+1.5*min(l*4.,.5))*hit;
        gl_FragColor=vec4(mix(c,c*.10+p,k*smoothstep(far+.4,far-.4,R)),1.); }`, { t: t(), z: t(), inv: n(new THREE.Matrix4()), at: n(new THREE.Vector4()), k: n(0), far: n(0), time: n(0), pr: U.uLw, eye: n(new THREE.Vector3()), man: { value: Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)) } });
    // many pictures into one: every frame looks through a slightly different point of each pixel, and what was seen before is carried along with the camera
    this.taa = new Pass(`varying vec2 vU; uniform sampler2D t, h, z; uniform vec2 px, jit; uniform mat4 inv, now, was; uniform float on;
      vec3 T(vec3 c){ return c/(1.+max(c.r,max(c.g,c.b))); } vec3 I(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),2e-3); } vec3 Y(vec3 c){ return vec3(.25*c.r+.5*c.g+.25*c.b,.5*c.r-.5*c.b,-.25*c.r+.5*c.g-.25*c.b); } vec3 R(vec3 c){ float k=c.x-c.z; return max(vec3(k+c.y,c.x+c.z,k-c.y),0.); }
      vec3 past(vec2 u){ vec2 p=u/px, c=floor(p-.5)+.5, f=p-c, a=f*(-.5+f*(1.-.5*f)), b=1.+f*f*(-2.5+1.5*f), d=f*(.5+f*(2.-1.5*f)), e=f*f*(-.5+.5*f), m=b+d, M=(c+d/m)*px, A=(c-1.)*px, E=(c+2.)*px; vec4 s=vec4(0.); s+=vec4(texture2D(h,vec2(M.x,A.y)).rgb,1.)*m.x*a.y; s+=vec4(texture2D(h,vec2(A.x,M.y)).rgb,1.)*a.x*m.y; s+=vec4(texture2D(h,M).rgb,1.)*m.x*m.y; s+=vec4(texture2D(h,vec2(E.x,M.y)).rgb,1.)*e.x*m.y; s+=vec4(texture2D(h,vec2(M.x,E.y)).rgb,1.)*m.x*e.y; return max(s.rgb/s.a,0.); }
      void main(){ float d=1., ws=0.; vec2 at=vU; vec3 m=vec3(0.), m2=m, cur=m; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 o=vec2(x,y); vec3 c=Y(T(min(texture2D(t,vU+o*px).rgb,vec3(60.)))); m+=c; m2+=c*c; vec2 q=o+jit; float w=exp(-2.29*dot(q,q)); cur+=c*w; ws+=w; float e=texture2D(z,vU+o*px).r; if(e<d){ d=e; at=vU+o*px; } }
        cur/=ws; m/=9.; vec3 s=sqrt(max(m2/9.-m*m,0.)); vec4 P=inv*vec4(at*2.-1.,d*2.-1.,1.); P/=P.w; vec4 a=now*P, b=was*P; vec2 v=(a.xy/a.w-b.xy/b.w)*.5, u=vU-v;
        if(on<.5||b.w<=0.||any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))){ gl_FragColor=vec4(I(R(cur)),1.); return; }
        vec3 old=Y(T(past(u))), e=s*1.3+.0015, k=abs(old-m)/e; float n=max(k.x,max(k.y,k.z)); if(n>1.) old=m+(old-m)/n;
        gl_FragColor=vec4(I(R(mix(old,cur,mix(.065,.16,smoothstep(0.,14.,length(v/px)))))),1.); }`, { t: t(), h: t(), z: t(), px: n(new THREE.Vector2()), jit: n(new THREE.Vector2()), inv: n(new THREE.Matrix4()), now: n(new THREE.Matrix4()), was: n(new THREE.Matrix4()), on: n(0) });
  }
  size(w, h) {
    this.main?.dispose(); this.mips?.forEach(m => { m[0].dispose(); m[1].dispose(); }); this.half?.dispose(); this.main?.depthTexture?.dispose();
    this.main = rt(w, h, { depthBuffer: true, samples: this.q.msaa }); this.main.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); if (this.q.dof) { this.half = rt(w / 2, h / 2); this.soft?.dispose(); this.soft = rt(w / 2, h / 2); } const k = this.q.fogScale || .5; this.haze?.dispose(); this.mixed?.dispose(); this.haze = rt(w * k, h * k, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); this.mixed = rt(w, h); this.kept?.dispose(); this.kept = rt(w, h); this.spare?.dispose(); this.spare = rt(w, h); this.melt = 0;
    this.ldr?.dispose(); this.ldr = this.q.aa ? rt(w, h, { type: THREE.UnsignedByteType }) : null; this.past?.forEach(p => p.dispose()); this.past = this.q.many ? [rt(w, h), rt(w, h)] : null; this.fresh = true;
    this.mips = []; let a = w / 2, b = h / 2; for (let i = 0; i < 6 && b > 6; i++) { this.mips.push([rt(a, b), rt(a, b)]); a /= 2; b /= 2; } this.out.u.res.value.set(w, h); this.w = w; this.h = h;
  }
  /** adds mist (and the violet line) to a picture that has depth */
  haziness(from, haze, to, c, line) {
    const { fog, join, r } = this, a = fog.u, b = join.u; a.z.value = from.depthTexture; a.inv.value.copy(c.matrixWorld).multiply(c.projectionMatrixInverse); a.eye.value.setFromMatrixPosition(c.matrixWorld); a.fwd.value.set(0, 0, -1).transformDirection(c.matrixWorld); a.nf.value.set(c.near, c.far); a.tick.value = (a.tick.value + .61803399) % 1; fog.run(r, haze);
    b.t.value = from.texture; b.f.value = haze.texture; b.z.value = from.depthTexture; b.px.value.set(1 / haze.width, 1 / haze.height); b.nf.value.set(c.near, c.far); b.lw.value = Math.max(1, U.uLw.value) * (line ? 1 : this.q.mirror); this.strokes(c, to, line); join.run(r, to);
  }
  /** where the violet line falls on the screen: for each stretch [x, y, depth, strength] of both ends */
  ends(c) {
    const P = (this._p ??= [new THREE.Vector4(), new THREE.Vector4()]), n = -c.near * 1.5; return U.uSegA.value.map((a, i) => { const b = U.uSegB.value[i], k = a.w; if (k <= .001) return null; P[0].set(a.x, a.y, a.z, 1).applyMatrix4(c.matrixWorldInverse); P[1].set(b.x, b.y, b.z, 1).applyMatrix4(c.matrixWorldInverse); if (P[0].z > n && P[1].z > n) return null;
      for (const [u, v] of [[0, 1], [1, 0]]) if (P[u].z > n) P[u].lerp(P[v], (n - P[u].z) / (P[v].z - P[u].z)); if (P[0].clone().sub(P[1]).lengthSq() < 1e-6) return null; const o = []; for (const p of P) { const z = -p.z; p.w = 1; p.applyMatrix4(c.projectionMatrix); o.push(p.x / p.w, p.y / p.w, z, k); } return o; });
  }
  strokes(c, to, line) { const { lnA, lnB } = this.join.u, E = line && this.held || this.ends(c); for (let i = 0; i < SEGS; i++) { const e = E[i]; [lnA, lnB].forEach((l, j) => { if (e) l.value[i].set((e[j * 4] * .5 + .5) * to.width, (e[j * 4 + 1] * .5 + .5) * to.height, e[j * 4 + 2], e[j * 4 + 3] * (line ? 1 : .40)); else l.value[i].w = 0; }); } }
  run(time, camera, focus, aperture) {
    const r = this.r, { down, up, dof, out, mips, haze } = this; let main = this.main;
    if (!this.halves) this.haziness(main, haze, this.mixed, camera, true); main = this.mixed;
    if (this.scan.u.k.value > .002) { const u = this.scan.u; u.t.value = main.texture; u.z.value = this.main.depthTexture; u.inv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); u.eye.value.setFromMatrixPosition(camera.matrixWorld); u.time.value = time; this.scan.run(r, this.spare); main = this.spare; }
    if (this.fresh && this.melt >= 1 && this.past) { const m = this.melting; m.u.t.value = m.u.o.value = this.past[0].texture; m.u.k.value = 0; m.run(r, this.kept); }
    if (this.past) { const { taa, past } = this, u = taa.u, W = camera.matrixWorldInverse; u.t.value = main.texture; u.h.value = past[0].texture; u.z.value = this.main.depthTexture; u.px.value.set(1 / this.w, 1 / this.h); u.jit.value.copy(this.jit); u.inv.value.copy(camera.projectionMatrix).multiply(W).invert(); u.was.value.copy(u.now.value); u.now.value.copy(this.steady).multiply(W); u.on.value = this.fresh ? 0 : 1; this.fresh = false; taa.run(r, past[1]); past.reverse(); main = past[0]; }
    if (this.melt > .002 && this.past) { const m = this.melting; m.u.t.value = main.texture; m.u.o.value = this.kept.texture; m.u.k.value = Math.min(1, this.melt); m.run(r, this.mixed); main = this.mixed; }
    down.u.t.value = main.texture; down.u.px.value.set(1 / this.w, 1 / this.h); down.u.first.value = 1;
    mips.forEach((m, i) => { down.run(r, m[0]); down.u.first.value = 0; down.u.t.value = m[0].texture; down.u.px.value.set(1 / m[0].width, 1 / m[0].height); });
    let last = mips[mips.length - 1][0]; for (let i = mips.length - 2; i >= 0; i--) { up.u.t.value = last.texture; up.u.p.value = mips[i][0].texture; up.u.px.value.set(1.1 / last.width, 1.1 / last.height); up.u.r.value = .72; up.run(r, mips[i][1]); last = mips[i][1]; }
    const d = this.q.dof && aperture > .01; if (d) { dof.u.t.value = main.texture; dof.u.z.value = this.main.depthTexture; dof.u.px.value.set(1 / this.w, 1 / this.h); dof.u.f.value.set(focus, aperture, this.h * .017, 0); dof.u.nf.value.set(camera.near, camera.far); dof.run(r, this.half); this.fill.u.t.value = this.half.texture; this.fill.u.px.value.set(1 / this.half.width, 1 / this.half.height); this.fill.run(r, this.soft); out.u.d.value = this.soft.texture; }
    out.u.dofOn.value = d ? 1 : 0; out.u.t.value = main.texture; out.u.b.value = last.texture; out.u.time.value = time; if (this.ldr && !this.past && U.uLw.value < 1.65) { out.run(r, this.ldr); this.aa.u.t.value = this.ldr.texture; this.aa.u.px.value.set(1 / this.w, 1 / this.h); this.aa.run(r, null); } else out.run(r, null);
  }
}
