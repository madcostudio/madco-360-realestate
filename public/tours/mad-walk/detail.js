// Detail and life for the tower scene. Everything is drawn by code: no photos, no downloaded models.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/addons/BufferGeometryUtils.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), col = new THREE.Color();
let seed = 91; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];

/* Surfaces: patterns worked out per pixel from real positions in metres */
const noise = `
varying vec3 dP,dL,dN,dS;varying float dI;uniform float uNight,uT;uniform vec3 uTop,uHor,uSunC,uSun;
float dh(vec2 p){p=fract(p*vec2(.1031,.1030)+p.yx*.013);p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
float dn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(dh(i),dh(i+vec2(1,0)),f.x),mix(dh(i+vec2(0,1)),dh(i+vec2(1,1)),f.x),f.y);}
float df(vec2 p){return dn(p)*.55+dn(p*2.3+7.1)*.3+dn(p*5.1+3.7)*.15;}
vec2 dw(){vec3 a=abs(dN);return a.x>max(a.y,a.z)?dP.zy:a.z>a.y?dP.xy:dP.xz;}
vec3 skyr(vec3 r){float y=max(r.y,0.);vec3 k=mix(uHor,uTop,pow(y,.48));float s=max(dot(r,uSun),0.);k+=uSunC*(pow(s,7.)*.3+pow(s,240.)*4.)*(1.-uNight);
k+=vec3(1.,.42,.2)*exp(-y*7.)*uNight*(1.-uNight)*2.*(.3+.7*max(dot(normalize(r.xz+1e-4),normalize(uSun.xz)),0.));if(r.y>.02){float q=df(r.xz/(r.y+.16)*1.5+uT*.004);k=mix(k,mix(uHor*1.2+uSunC*.12*(1.-uNight),vec3(1.)*(1.-uNight),.35),smoothstep(.48,.72,q)*.6*(1.-uNight*.7));}
float az=atan(r.z,r.x)*9.,ht=.02+.17*pow(dh(vec2(floor(az),3.)),2.)+.05*dh(vec2(floor(az*2.7),5.));float b=1.-smoothstep(ht-.004,ht+.004,r.y);vec3 bc=uHor*(.3+.22*dh(vec2(floor(az),9.)))+uSunC*.04*(1.-uNight);bc+=vec3(1.,.65,.3)*uNight*.35*step(.72,dh(floor(vec2(az*9.,r.y*90.))));return mix(k,bc,b*.9);}
float box2(vec2 p,vec2 a,vec2 b,float e){vec2 s=smoothstep(a-e,a+e,p)*(1.-smoothstep(b-e,b+e,p));return s.x*s.y;}`;
export function surface(mat, key, body, U) {
  mat.onBeforeCompile = s => {
    s.uniforms.uNight = U.night; s.uniforms.uT = U.t; s.uniforms.uTop = U.top; s.uniforms.uHor = U.hor; s.uniforms.uSunC = U.sunCol; s.uniforms.uSun = U.sun;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 dP,dL,dN,dS;varying float dI;uniform float uT;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      ${mat.userData.move || ''}
      vec4 dq=vec4(transformed,1.);dS=vec3(1.);dI=0.;dN=normal;
      #ifdef USE_INSTANCING
      dS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));dI=fract(instanceMatrix[3].x*.317+instanceMatrix[3].z*.173);dq=instanceMatrix*dq;
      #endif
      dL=position*dS;dP=(modelMatrix*dq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + noise)
      .replace('#include <color_fragment>', `#include <color_fragment>
      float rg=1.,bh=0.,far=length(vViewPosition),near=1.-smoothstep(45.,170.,far);vec3 em=vec3(0.);{vec3 c=diffuseColor.rgb;${body} diffuseColor.rgb=c;}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*rg,.03,1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 gr=sign(dt)*(dFdx(bh)*r1+dFdy(bh)*r2);normal=normalize(abs(dt)*normal-gr*near+normal*1e-9);}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=em;');
  };
  mat.customProgramCacheKey = () => 'detail-' + key; mat.needsUpdate = true; return mat;
}
const grain = 'float g1=df(dw()*.35),g2=dn(dw()*9.);';
export const looks = {
  deck: `${grain}c*=.93+.09*g1;if(dN.y>.7){vec2 k=dP.xz/.6,q=fract(k);float j=min(smoothstep(0.,.04,q.x)*smoothstep(1.,.96,q.x),smoothstep(0.,.04,q.y)*smoothstep(1.,.96,q.y));c*=vec3(.8,.77,.71)*mix(1.,mix(.78,1.,j)*(.94+.1*dh(floor(k))),near);}
    if(dN.y<-.7){vec2 q=(fract(dP.xz/2.4)-.5)*2.4;float l=length(q);c*=.94;em=vec3(1.,.72,.42)*uNight*(smoothstep(.13,.09,l)*3.5+exp(-l*1.5)*.34+.05);}
    else em=vec3(1.,.7,.42)*uNight*.012;rg=dN.y>.7?1.7:1.;`,
  curtain: `bool sd=abs(dN.x)>.5;vec3 vd=normalize(dP-cameraPosition);float y=mod(dL.y,3.3),cw=4.4,aw=sd?dP.z:dP.x,al=aw/cw,id=floor(al),fl=floor((dP.y-7.)/3.3+.02),face=(sd?1.:2.)*sign(dN.x+dN.z)*7.;
    float r=dh(vec2(id*3.7+fl*11.3+40.,face+20.)),r2=fract(r*17.3),ra=sd?vd.z:vd.x,din=max(-dot(vd,dN),.02),px=fract(al)*cw,ts=(ra>0.?cw-px:px)/max(abs(ra),1e-4),ty=(vd.y>0.?2.95-y:y)/max(abs(vd.y),1e-4),tb=5./din,tt=min(min(ts,ty),tb);
    vec3 hp=vec3(px+ra*tt,y+vd.y*tt,din*tt),tone=mix(vec3(.62,.57,.5),mix(vec3(.5,.55,.55),vec3(.6,.42,.3),step(.6,r2)),step(.45,r)),ic;
    if(tt==ty)ic=vd.y>0.?vec3(.82,.79,.74):vec3(.34,.23,.15);else ic=tone;if(tt==tb){vec2 p=vec2(hp.x/cw,hp.y);ic=mix(ic,tone*.35,box2(p,vec2(.3,1.2),vec2(.62,2.),.02));ic=mix(ic,vec3(.2,.16,.13),box2(p,vec2(.16,-.1),vec2(.8,.75),.02));}
    float on=step(.36,fract(r*7.7)),lamp=exp(-length(hp-vec3(cw*.5,2.6,2.3))*.55);vec3 inn=ic*((uHor*.5+uTop*.2)*exp(-hp.z*.38)*.55+vec3(1.,.6,.26)*(.34+2.6*lamp)*on*uNight*1.7+vec3(.5,.6,.8)*.012);
    float s=px/cw,op=.05+.2*r2,cu=(step(s,op)+step(1.-op,s))*step(.25,r);vec3 cc=vec3(.86,.83,.76)*(.7+.3*sin(aw*17.));inn=mix(inn,cc*((uHor+uTop)*.24+vec3(1.,.58,.25)*on*uNight*.8),cu*.85);
    vec2 pn=floor(vec2(aw/1.5,fl));vec3 nn=normalize(dN+(sd?vec3(0,dh(pn)-.5,dh(pn+9.)-.5):vec3(dh(pn+9.)-.5,dh(pn)-.5,0))*.02),rr=reflect(vd,nn);vec3 ev=skyr(rr);float sof=rr.y>0.?(2.98-y)*length(rr.xz)/max(rr.y,.001):99.;ev=mix(uHor*.34+vec3(1.,.7,.4)*uNight*.16,ev,smoothstep(2.4,3.4,sof));
    float F=mix(.42,.17,uNight)+.6*pow(1.-max(dot(-vd,nn),0.),4.);em=inn*mix(vec3(.42,.62,.72),vec3(1.),uNight)*(1.-F)+ev*F*mix(vec3(.5,.82,1.08),vec3(.8,.92,1.05),uNight);c=vec3(.015);`,
  office: `if(abs(dN.y)<.5){vec3 vd=normalize(dP-cameraPosition);float aw=abs(dN.x)>.5?dL.z:dL.x,fy=dL.y/3.5,fx=aw/1.6;vec2 id=floor(vec2(fx,fy));float r=dh(id+dI*70.+dN.xz*13.);vec3 nn=normalize(dN+(vec3(r,fract(r*7.),fract(r*13.))-.5)*.03),ev=skyr(reflect(vd,nn));float F=.38+.6*pow(1.-max(dot(-vd,nn),0.),4.);
    float ln=max(1.-smoothstep(.0,.03+far*.0002,min(fract(fx),1.-fract(fx))),1.-smoothstep(.03,.09,fract(fy)));em=ev*F*mix(vec3(1.),c*2.6,.5)*(1.-ln*.55)+vec3(1.,.7,.38)*uNight*step(.62,fract(r*5.7))*(.2+.5*r)*(1.-ln);em=mix(em,vec3(0.),step(dS.y-1.4,dL.y)*.6);c*=.12+.25*ln;}`,
  city: `float sx=dP.x>20.?abs(mod(dP.x-48.+31.,62.)-31.):abs(dP.x+50.),sz=abs(mod(dP.z-46.+42.,84.)-42.),s=min(sx,sz),a=df(dP.xz*.02),b=df(dP.xz*.16),f=dn(dP.xz*9.);
    vec3 gr=mix(vec3(.13,.19,.06),vec3(.25,.29,.11),a)*(.75+.4*b+.3*(f-.5)*near),pv=vec3(.27,.26,.24)*(.75+.35*b),tr=vec3(.085,.09,.095)*(.75+.5*b);c=mix(gr,pv,smoothstep(.5,.56,df(dP.xz*.045+3.)));
    float inb=step(dP.x,860.)*step(abs(dP.z),760.);c=mix(c,vec3(.33,.315,.29)*(.8+.3*b),inb*(1.-smoothstep(6.9,7.1,s)));c=mix(c,tr,inb*(1.-smoothstep(4.4,4.6,s)));float al=sx<sz?dP.z:dP.x;c=mix(c,vec3(.62),inb*(1.-smoothstep(.07,.1+far*.0006,s))*step(.55,fract(al/9.))*(1.-step(4.6,max(-sx,0.))));
    em=vec3(1.,.6,.28)*uNight*inb*.05*(1.-smoothstep(2.,9.,s))*(.4+.8*exp(-pow(abs(fract(al/26.)-.5)*5.,2.)));`,
  plaster: `${grain} vec2 w=dw();float y=dP.y>7.?mod(dP.y-7.,3.3):2.;c*=vec3(.86,.845,.81)*(.88+.17*g1)+.05*(g2-.5)*near;
    float streak=dn(vec2(w.x*3.1,floor((dP.y-7.)/3.3)*7.))*dn(vec2(w.x*9.,dP.y*.25));c*=1.-.2*smoothstep(.28,.75,streak)*smoothstep(.2,3.,y);
    c*=1.-.34*smoothstep(2.35,3.05,y)*step(abs(dN.y),.5);c=mix(c,c*vec3(.86,.8,.7),.3*(1.-smoothstep(0.,.5,y))*step(abs(dN.y),.5));bh=.012*g2;`,
  slab: `${grain} c*=.86+.16*g1;c*=1.-.12*dn(vec2(dw().x*4.,3.));bh=.008*g2;`,
  terracotta: `${grain} vec2 w=dw();vec2 k=fract(vec2(w.x/.6+.5*step(.5,fract(w.y/.6)),w.y/.3));float j=min(smoothstep(0.,.05,k.x)*smoothstep(1.,.95,k.x),smoothstep(0.,.09,k.y)*smoothstep(1.,.91,k.y));
    float id=dh(floor(vec2(w.x/.6+.5*step(.5,fract(w.y/.6)),w.y/.3)));c=mix(c,vec3(.36,.17,.1),.35);c*=mix(1.,(.8+.38*id)*mix(.62,1.,j),near)*(.88+.2*g1);bh=.02*j;`,
  glass: `vec2 a=abs(dP.xz);bool sd=abs(dN.x)>.5;float p=sd?a.y:a.x-2.5,lo=sd?(p<5.5?.45:6.1):(p<3.?1.4:4.6),hi=sd?(p<5.5?5.:9.4):(p<3.?2.2:7.),s=clamp((p-lo)/(hi-lo),0.,1.);
    if(dP.y>7.){float fl=floor((dP.y-7.)/3.3),r=dh(vec2(fl*3.7+lo*11.,sign(dP.x)*5.+sign(dP.z)*9.+(sd?0.:40.))),open=.1+.32*r;float cu=step(s,open)+step(1.-open,s);
    float fold=.72+.28*sin(s*(hi-lo)*30.+sin(dP.y*2.)*.4);vec3 cc=mix(vec3(.75,.7,.6),mix(vec3(.55,.35,.24),vec3(.42,.56,.57),step(.5,r)),step(.62,fract(r*7.)));
    c=mix(c*(.45+.5*r),cc*fold*.55,cu*.75);rg=1.+cu*2.4;}`,
  home: `float al=abs(dN.x)>.5?dL.z:dL.x,wd=abs(dN.x)>.5?dS.z:dS.x,tall=step(14.,dS.y);${grain}c*=.66+.2*g1;c*=1.-.25*smoothstep(1.2,0.,dL.y)*dn(dw()*vec2(1.5,3.));
    if(abs(dN.y)<.5){float cw=mix(2.7,3.4,tall),n=max(1.,floor((wd-.8)/cw)),x=(al+n*cw*.5)/cw,fx=fract(x),fy=fract(dL.y/3.05),fl=floor(dL.y/3.05),id=floor(x),ok=step(0.,x)*step(x,n)*step((fl+.9)*3.05,dS.y);
    float r=dh(vec2(id+dI*97.,fl+dI*31.+(abs(dN.x)>.5?17.:3.)*sign(dN.x+dN.z)));float e=.012+far*.0004;vec2 p=vec2(fx,fy),A=mix(vec2(.3,.3),vec2(.18,.26),tall),B=mix(vec2(.7,.72),vec2(.82,.8),tall);
    if(fl<.5&&r>.8){A=vec2(.36,.0);B=vec2(.64,.7);}
    float fr=box2(p,A-vec2(.035,.03),B+vec2(.035,.03),e)*ok,gl=box2(p,A,B,e)*ok,mu=1.-smoothstep(.008,.02,abs(fx-.5));vec3 dk=mix(vec3(.05,.08,.09),vec3(.2,.27,.29),r*(.4+.6*fy));if(fl<.5&&r>.8)dk=vec3(.22,.11,.05);
    float sh=box2(p,vec2(A.x-.08,B.y+.05),vec2(B.x+.08,B.y+.1),e)*ok;c=mix(c,vec3(.82,.79,.72),fr);c=mix(c,mix(dk,vec3(.6),mu*near*.8),gl);c=mix(c,vec3(.45,.4,.35),sh);c*=1.-.3*box2(p,vec2(A.x-.06,A.y-.2),vec2(B.x+.06,A.y-.03),.05)*ok*dn(vec2(al*7.,1.));
    rg=mix(1.,.2,gl*step(r,.8));{vec3 vd=normalize(dP-cameraPosition);float F=.12+.75*pow(1.-max(dot(-vd,dN),0.),4.);em=skyr(reflect(vd,dN))*gl*F*step(r,.8);}em+=vec3(1.,.62,.27)*gl*step(.52,fract(r*5.3))*step(r,.8)*uNight*(.35+.5*r);bh=.05*(1.-fr)*near;
    float bl=tall*box2(vec2(fx,fy),vec2(.05,.0),vec2(.95,.16),e)*ok;c=mix(c,c*.72,bl);}`,
  tiles: `c=mix(c,vec3(dot(c,vec3(.4,.4,.2)))*vec3(1.25,.95,.75),.32);if(dS.y>1.){float al=abs(dN.x)>abs(dN.z)?dL.z:dL.x,rw=dL.y*7.5,id=dh(vec2(floor(rw),floor(al/.42)+dI*50.));float ff=1.-smoothstep(60.,210.,far);
    c*=(.8+.35*df(dP.xz*.6))*mix(1.,.72+.42*id,ff);float ed=smoothstep(0.,.35,fract(rw));c*=mix(1.,.55+.45*ed,ff);bh=(.05*fract(rw)+.035*abs(sin(al*7.5)))*ff;c=mix(c,vec3(.2,.21,.15),.35*smoothstep(.55,.8,df(dP.xz*.9+9.)));}
    else{c*=.7+.35*df(dP.xz*.4);}`,
  grass: `float a=df(dP.xz*.018),b=df(dP.xz*.16),d=dn(dP.xz*2.6),f=dn(dP.xz*11.);c=mix(vec3(.17,.235,.075),vec3(.33,.37,.13),a);c=mix(c,vec3(.43,.35,.2),smoothstep(.52,.78,b)*.75);c*=.72+.4*b+.28*(d-.5)+.35*(f-.5)*near;bh=.05*f+.05*d;`,
  sand: `float a=df(dP.xz*vec2(.09,.03)),r=sin(dP.x*5.+dn(dP.xz*.6)*7.);c*=.82+.26*a+.05*r*near+.1*(dn(dP.xz*9.)-.5)*near;c=mix(c,c*vec3(.55,.5,.45),1.-smoothstep(-147.5,-141.5,dP.x+2.*dn(vec2(dP.z*.1,uT*.12))));bh=.02*r;`,
  tar: `float a=df(dP.xz*.13),f=dn(dP.xz*16.);c*=.68+.5*a+.3*(f-.5)*near;c=mix(c,c*.62,smoothstep(.62,.68,dn(dP.xz*.22+4.)));rg=.85+.2*a;bh=.01*f;`,
  paving: `vec2 k=dP.xz/.9;k.x+=.5*step(1.,mod(k.y,2.));vec2 q=fract(k);float j=min(min(smoothstep(0.,.05,q.x),smoothstep(1.,.95,q.x)),min(smoothstep(0.,.05,q.y),smoothstep(1.,.95,q.y))),id=dh(floor(k));
    c*=mix(1.,(.84+.24*id)*mix(.6,1.,j),near)*(.78+.32*df(dP.xz*.16));c=mix(c,vec3(.5,.29,.2),.55*step(.72,dn(floor(k/4.)*3.1))*near);bh=.015*j;`,
  water: `float a=dn(dP.xz*1.6+uT*.7),b=dn(dP.xz*1.9-uT*.6),w=1.-smoothstep(.0,.13,abs(a-b));c=mix(c*.8,vec3(.62,.93,.92),w*.55);bh=.05*a;em=vec3(.05,.42,.45)*uNight*(.5+w);`,
  leaves: `c*=.62+.75*dn(dP.xz*1.7+dP.y*1.3)*(.65+.35*dI)+.12;c=mix(c,c*vec3(1.5,1.25,.6),step(.82,dI)*.5);`,
  bark: `c*=.65+.6*dn(vec2(dL.x*6.,dP.y*5.));bh=.03*sin(dP.y*16.);`,
  concrete: `${grain} c*=.46+.3*g1+.1*(g2-.5);`,
  cloth: `vec2 k=dw()*190.;c*=.93+.09*df(dw()*2.4)+.07*sin(k.x)*sin(k.y)*(1.-smoothstep(2.,7.,far));bh=.0012*sin(k.x)*sin(k.y)*(1.-smoothstep(1.5,5.,far));`,
  wood: `vec2 w=dw();if(abs(dN.y)>.5)w=dP.zx;float g=dn(vec2(w.x*2.2,w.y*42.)+dn(w*3.)*2.),r=dn(vec2(w.x*.9,w.y*9.));c*=.74+.26*g+.2*r;rg=.85+.3*g;`,
  marble: `vec2 w=dw();float v=abs(df(w*1.5+df(w*3.1)*1.6)-.5);c*=.95+.06*dn(w*2.);c=mix(c,c*vec3(.6,.6,.62),(1.-smoothstep(0.,.045,v))*.5);`,
  paint: `${grain} float fy=mod(dP.y-7.,3.3);c*=.955+.06*g1;if(abs(dN.y)<.5)c*=1.-.2*smoothstep(.55,0.,fy)-.17*smoothstep(2.3,2.95,fy);bh=.0008*dn(dw()*60.);`
};

const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
export const frond = () => canvasTex(128, 512, (g, w, h) => { g.strokeStyle = '#c3cf8d'; g.lineWidth = 7; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); for (let y = 6; y < h; y += 9) for (const s of [-1, 1]) { g.strokeStyle = `hsl(${74 + rnd() * 26},${30 + rnd() * 18}%,${58 + rnd() * 24}%)`; g.lineWidth = 5.5; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * w * .3, y - 6, w / 2 + s * w * .5, y - 26 - rnd() * 14); g.stroke(); } });
const clump = () => canvasTex(256, 256, (g, w) => { for (let i = 0; i < 520; i++) { const a = rnd() * 7, r = Math.sqrt(rnd()) * w * .43, x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r, s = 6 + rnd() * 9; g.save(); g.translate(x, y); g.rotate(rnd() * 7); g.fillStyle = `hsl(${72 + rnd() * 38},${28 + rnd() * 22}%,${42 + rnd() * 42}%)`; g.beginPath(); g.ellipse(0, 0, s, s * .42, 0, 0, 7); g.fill(); g.restore(); } });
export const room = () => canvasTex(256, 192, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff'); q.addColorStop(.7, '#cbb9a4'); q.addColorStop(1, '#6d5a4a'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  const l = g.createRadialGradient(w * .62, h * .2, 2, w * .62, h * .2, w * .5); l.addColorStop(0, '#fff'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
  g.fillStyle = '#8d7763'; g.fillRect(w * .3, h * .3, 34, 26); g.fillStyle = '#4a3b30'; g.fillRect(w * .26, h * .74, w * .42, h * .26); g.fillRect(w * .26, h * .62, 16, 60);
  for (const s of [0, 1]) for (let i = 0; i < 11; i++) { g.fillStyle = i % 2 ? 'rgba(150,120,92,.95)' : 'rgba(205,172,134,.95)'; g.fillRect(s ? w - 5 - i * 5 : i * 5, 0, 5, h); } });

/* Small coloured parts joined into one shape */
function kit() {
  const list = []; const add = (g, c) => { const n = g.index ? g.toNonIndexed() : g, k = n.attributes.position.count, a = new Float32Array(k * 3); col.set(c); for (let i = 0; i < k; i++) col.toArray(a, i * 3); n.setAttribute('color', new THREE.BufferAttribute(a, 3)); n.deleteAttribute('uv'); list.push(n); return n; };
  return { add, box: (c, w, h, d, x, y, z, ry = 0) => add(new THREE.BoxGeometry(w, h, d).rotateY(ry).translate(x, y, z), c), cyl: (c, r0, r1, h, x, y, z, n = 10) => add(new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z), c), done: () => mergeGeometries(list) };
}

export function addDetail({ scene, U, T, land, small, calm, N, floorY, H, W, D, CORE, flats, homes, name }) {
  const lite = small.matches, painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), painted2 = new THREE.MeshStandardMaterial({ color: '#6b5844', roughness: 1 });
const { levels, bodies, roof } = T;
  for (const [k, m] of Object.entries(land)) surface(m, k, looks[k], U);
  const inst = (g, m, n, cast = true) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; scene.add(o); return o; };
  const flat = (w, d, m, x, y, z) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), m); o.position.set(x, y, z); o.receiveShadow = true; scene.add(o); return o; };

  /* Lived-in decks: chairs, tables, plants */
  const kinds = [0, 1, 2, 3].map(() => { const k = kit(), X = CORE + W;
    for (const q of flats) for (const [x, z, on] of [[X + 1.15, 2.4, 1], [X + 1.1, 7.8, rnd() > .4], [5.6, D + 1, rnd() > .3], [10.6, D + 1, rnd() > .5]]) { if (!on) continue; const px = q.sx * x, pz = q.sz * z, side = x > X, c = pick(['#8a6a4a', '#d9d5ca', '#3c4447', '#b98d5e']);
      for (const s of [-.75, .75]) { const a = side ? [0, s] : [s, 0]; k.box(c, .55, .07, .55, px + a[0], .4, pz + a[1]); k.box(c, side ? .07 : .55, .42, side ? .55 : .07, px + a[0] - (side ? q.sx * .26 : 0), .64, pz + a[1] - (side ? 0 : q.sz * .26)); k.box('#2c3234', .4, .36, .4, px + a[0], .2, pz + a[1]); }
      k.cyl('#e9e6de', .26, .26, .035, px, .48, pz, 16); k.cyl('#2c3234', .03, .03, .46, px, .24, pz, 6);
      const v = side ? [0, 1.7] : [1.7, 0], s = .7 + rnd() * .5; k.cyl(pick(['#e9e6de', '#3c4447', '#b5714f']), .2 * s, .15 * s, .4 * s, px + v[0], .2 * s, pz + v[1], 12); for (let j = 0; j < 8; j++) k.add(new THREE.ConeGeometry(.06 * s, 1 * s, 4).translate(0, .5 * s, 0).rotateZ((rnd() - .5) * 1.4).rotateY(rnd() * 7).translate(px + v[0], .36 * s, pz + v[1]), pick(['#4c7a3a', '#6a9147', '#36602f'])); }
    return k.done(); });
  bodies.forEach((g, i) => { const o = new THREE.Mesh(kinds[(i * 7 + 3) % 4], painted); o.castShadow = o.receiveShadow = true; g.add(o); });
  { const k = kit(); k.cyl('#c9cdcd', .05, .09, 8, 2, 8.6, 0, 6); const o = new THREE.Mesh(k.done(), painted); o.castShadow = true; roof.add(o); }
  const lampM = new THREE.MeshBasicMaterial({ color: '#000' }), beacon = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#f22' })); beacon.position.set(2, 12.7, 0); roof.add(beacon);

  /* Entrance: name, planters, paths */
  { const t = canvasTex(1024, 128, (g, w, h) => { g.fillStyle = '#fff'; g.font = '600 84px Instrument, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '14px'; g.fillText(name.toUpperCase(), w / 2, h / 2); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(11, 1.37), new THREE.MeshBasicMaterial({ map: t, transparent: true, color: '#ffe9cf' })); s.position.set(20.6, 7.75, 0); s.rotation.y = Math.PI / 2; scene.add(s);
    const k = kit(); for (const z of [-7.5, 7.5]) { k.box('#cfc8b8', 6, .7, 1.6, 21, .35, z); for (let i = 0; i < 9; i++) k.add(new THREE.IcosahedronGeometry(.45 + rnd() * .25, 1).translate(18.4 + i * .66, 1, z + (rnd() - .5) * .6), pick(['#4c7a3a', '#6a9147', '#36602f', '#b2476a'])); }
    for (let i = 0; i < 6; i++) { const z = -8.5 + i * 3.2; k.box('#e9e4d8', .75, .12, 1.9, -18.7, .42, z); k.add(new THREE.BoxGeometry(.75, .1, .8).rotateX(-.7).translate(-18.7, .68, z - 1.05), '#e9e4d8'); k.box('#8c6b48', .6, .34, 1.7, -18.7, .2, z); if (i % 2) { k.cyl('#e9e4d8', .035, .035, 2.6, -17.6, 1.3, z, 6); k.add(new THREE.ConeGeometry(1.5, .55, 10).translate(-17.6, 2.7, z), pick(['#c8462c', '#f0e6d2', '#2f7f87'])); } }
    const o = new THREE.Mesh(k.done(), painted); o.castShadow = o.receiveShadow = true; scene.add(o); }
  const white = new THREE.MeshStandardMaterial({ color: '#d9d6cb', roughness: .9 }), kerb = surface(new THREE.MeshStandardMaterial({ color: '#b9b3a5', roughness: .9 }), 'paving', looks.paving, U);
  { const g = []; for (let z = -560; z < 560; z += 9) g.push(new THREE.PlaneGeometry(.16, 3.6).rotateX(-Math.PI / 2).translate(48, .035, z)); for (let x = -104; x < 40; x += 8) g.push(new THREE.PlaneGeometry(3.2, .14).rotateX(-Math.PI / 2).translate(x, .045, 46)); for (let i = 0; i < 9; i++) g.push(new THREE.PlaneGeometry(.55, 3).rotateX(-Math.PI / 2).translate(44.2 + i * .95, .04, 38.6)); for (const s of [-4.2, 4.2]) g.push(new THREE.PlaneGeometry(.12, 1120).rotateX(-Math.PI / 2).translate(48 + s, .034, 0)); const o = new THREE.Mesh(mergeGeometries(g), white); o.receiveShadow = true; scene.add(o); }
  for (const x of [41.9, 54.1]) flat(2.4, 1100, kerb, x, .05, 0); flat(146, 1.7, kerb, -33, .05, 41.2);

  /* Trees, hedges and bushes made of leaf cards */
  const leafT = clump(), wind = a => `transformed.x+=sin(uT*1.3+instanceMatrix[3].x*.7+position.y*.6)*${a}*smoothstep(1.,7.,position.y);transformed.z+=cos(uT*1.05+instanceMatrix[3].z*.6+position.x)*${a}*smoothstep(1.,7.,position.y);`;
  const crown = (cards, r, y0, h) => { const g = []; for (let i = 0; i < cards; i++) { const a = rnd() * 7, e = Math.acos(rnd() * 1.5 - .5), c = V(Math.cos(a) * Math.sin(e) * r * .72, y0 + h * .5 + Math.cos(e) * h * .42, Math.sin(a) * Math.sin(e) * r * .72), s = r * (.95 + rnd() * .55), p = new THREE.PlaneGeometry(s, s).rotateX(rnd() * 3).rotateY(rnd() * 7).translate(c.x, c.y, c.z), n = p.attributes.normal, q = p.attributes.position; for (let j = 0; j < 4; j++) { const d = V(q.getX(j), (q.getY(j) - y0 - h * .35) * 1.2, q.getZ(j)).normalize(); n.setXYZ(j, d.x, d.y, d.z); } g.push(p); } return mergeGeometries(g); };
  const leafM = sway => { const m = new THREE.MeshStandardMaterial({ map: leafT, alphaTest: .45, side: 2, color: '#86a35c', roughness: .9 }); if (sway) m.userData.move = wind(sway); return surface(m, 'leaves' + sway, looks.leaves, U); };
  const street = (x, z) => Math.min(x > 20 ? Math.abs(((x - 17) % 62 + 62) % 62 - 31) : Math.abs(x + 50), Math.abs(((z - 4) % 84 + 84) % 84 - 42));
  const clear = (x, z, r = 3) => street(x, z) > 5.2 && !((Math.abs(x) < 38 && Math.abs(z - 2) < 36) || Math.abs(x - 48) < 7 + r || Math.abs(x + 112) < 5 + r || (Math.abs(z - 46) < 5 + r && x < 56 && x > -116)) && !homes.some(h => Math.hypot(h[0] - x, h[1] - z) < h[2] + r * .7);
  const trees = lite ? 340 : 780, treeI = inst(crown(lite ? 13 : 20, 3.1, 2.6, 5.2), leafM('.16'), trees), boleI = inst(new THREE.CylinderGeometry(.16, .32, 4.4, 7).translate(0, 2.2, 0), surface(new THREE.MeshStandardMaterial({ color: '#6b5844', roughness: 1 }), 'bark', looks.bark, U), trees);
  for (let i = 0; i < trees; i++) { let x, z, n = 0; do { x = -98 + Math.pow(rnd(), 1.35) * 520; z = (rnd() - .5) * 760; if (i % 4) { const e = rnd() > .5 ? 6 : -6; if (rnd() > .45) x = (rnd() > .3 ? 48 + Math.floor(Math.pow(rnd(), 1.6) * 7) * 62 : -50) + e; else z = 46 + Math.floor((rnd() - .5) * 8) * 84 + e; } } while (!clear(x, z, .2) && n++ < 40); if (n > 40) x = -4000; const s = .6 + rnd() * .85; Q.setFromAxisAngle(UP, rnd() * 7); M4.compose(V(x, 0, z), Q, V(s, s * (.85 + rnd() * .4), s)); treeI.setMatrixAt(i, M4); boleI.setMatrixAt(i, M4); treeI.setColorAt(i, col.setHSL(.2 + rnd() * .1, .28 + rnd() * .2, .5 + rnd() * .26)); }
  const bush = [], put = (x, z, s) => bush.push([x, z, s]);
  for (let x = -32; x <= 32; x += 1.5) put(x, -27.2, .9); for (let z = -26; z <= 31; z += 1.5) put(-32.4, z, .9); for (let x = -32; x < 32; x += 1.5) if (Math.abs(x - 22) > 5) put(x, 32.3, .8); for (let z = -26; z <= 32; z += 1.5) if (Math.abs(z) > 8) put(33.2, z, .8); for (let i = 0; i < (lite ? 260 : 620); i++) { let x, z, n = 0; do { x = -100 + rnd() * 330; z = (rnd() - .5) * 460; } while (!clear(x, z, 1) && n++ < 20); put(x, z, .5 + rnd() * .9); }
  const bushI = inst(crown(8, 1.25, 0, 1.5), leafM('.0'), bush.length, !lite); bush.forEach(([x, z, s], i) => { Q.setFromAxisAngle(UP, rnd() * 7); bushI.setMatrixAt(i, M4.compose(V(x, -.1, z), Q, V(s, s * (.8 + rnd() * .4), s))); bushI.setColorAt(i, col.setHSL(rnd() > .93 ? .15 : .2 + rnd() * .1, .3 + rnd() * .25, .48 + rnd() * .25)); });

  /* Garden floors */
  { const crownG = crown(lite ? 9 : 14, 1.15, 1.05, 2.1), stem = new THREE.CylinderGeometry(.05, .08, 1.5, 6).translate(0, .75, 0), hedge = crown(5, .62, 0, .8), lm = leafM('.0'); for (const g of T.gardens) for (const [geo, m, pts, s0] of [[crownG, lm, g.trees, 1], [stem, painted2, g.trees, 1], [hedge, lm, g.hedge, 1]]) { const o = new THREE.InstancedMesh(geo, m, pts.length); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; pts.forEach(([x, z], i) => { const s = s0 * (.8 + (i * 37 % 11) / 18); Q.setFromAxisAngle(UP, i * 2.4); o.setMatrixAt(i, M4.compose(V(x, g.y, z), Q, V(s, s, s))); if (geo !== stem) o.setColorAt(i, col.setHSL(.2 + (i * 17 % 10) / 110, .32, .52 + (i * 7 % 9) / 40)); }); g.to.add(o); } }

  /* Rooftop tanks on houses, compound walls */
  { const low = homes.filter(h => h[3] > 14 || h[4] > .5).slice(0, 220), k = kit(); k.cyl('#e4e4df', .62, .66, 1.15, 0, .85, 0, 14); k.box('#b9bcba', 1.5, .8, 1, 2.2, .4, .3); k.box('#9da19f', 1, .7, .8, -2, .35, -1.4); k.box('#9b9a93', 1.3, .28, 1.3, 0, .14, 0); const t = inst(k.done(), painted, low.length, false); low.forEach((h, i) => t.setMatrixAt(i, M4.compose(V(h[0] + (h[3] > 14 ? 2.5 : h[2] * .55), h[3] > 14 ? h[3] + .4 : 0, h[1] + (h[3] > 14 ? 1.5 : h[2] * .5)), Q.identity(), V(1, 1, 1))));
  }

  /* Street lights */
  const poles = []; for (let z = -260; z <= 260; z += 26) poles.push([53, z, Math.PI]); for (let x = -96; x < 40; x += 24) poles.push([x, 42.2, -Math.PI / 2]);
  { const k = kit(); k.cyl('#5b6264', .07, .11, 7.4, 0, 3.7, 0, 7); k.box('#5b6264', 2, .08, .08, 1, 7.35, 0); const p = inst(k.done(), painted, poles.length, !lite), h = inst(new THREE.BoxGeometry(.8, .1, .3).translate(1.8, 7.28, 0), lampM, poles.length, false);
    const gt = canvasTex(128, 128, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,190,110,.9)'); r.addColorStop(.4, 'rgba(255,170,90,.32)'); r.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
    var poolM = new THREE.MeshBasicMaterial({ map: gt, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, fog: false }); const l = inst(new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2).translate(3, .09, 0), poolM, poles.length, false); l.receiveShadow = false;
    poles.forEach(([x, z, a], i) => { Q.setFromAxisAngle(UP, a); M4.compose(V(x, 0, z), Q, V(1, 1, 1)); p.setMatrixAt(i, M4); h.setMatrixAt(i, M4); l.setMatrixAt(i, M4); }); }

  /* Cars */
  const cars = []; for (let i = 0; i < (lite ? 12 : 20); i++) cars.push({ road: 0, dir: i % 2 ? 1 : -1, at: rnd() * 700, v: 8 + rnd() * 5 }); for (let i = 0; i < 5; i++) cars.push({ road: 1, dir: i % 2 ? 1 : -1, at: rnd() * 150, v: 6 + rnd() * 3 }); for (let i = 0; i < 9; i++) if (i !== 4) cars.push({ x: 28.6, z: -24 + i * 3.1 + (i > 4 ? 16 : 0), a: Math.PI / 2 }); for (let i = 0; i < 6; i++) cars.push({ x: -8 + i * 3.2, z: 27.4, a: 0 });
  const side = new THREE.Shape(); [[-2.05, .32], [-2.08, .78], [-1.95, .92], [-1.45, .97], [-.85, 1.44], [.55, 1.48], [1.2, 1.02], [1.95, .88], [2.1, .7], [2.08, .32]].forEach(([x, y], i) => i ? side.lineTo(x, y) : side.moveTo(x, y));
  const bodyG = new THREE.ExtrudeGeometry(side, { depth: 1.56, bevelEnabled: true, bevelSize: .06, bevelThickness: .08, bevelSegments: 2 }).translate(0, 0, -.78).rotateY(-Math.PI / 2), trim = kit();
  { const win = new THREE.Shape(); [[-1.28, 1.0], [-.82, 1.36], [.5, 1.39], [1.02, 1.02]].forEach(([x, y], i) => i ? win.lineTo(x, y) : win.moveTo(x, y)); trim.add(new THREE.ExtrudeGeometry(win, { depth: 1.76, bevelEnabled: false }).translate(0, 0, -.88).rotateY(-Math.PI / 2), '#131b1f'); for (const z of [-1.3, 1.32]) for (const x of [-.8, .8]) trim.add(new THREE.CylinderGeometry(.33, .33, .22, 14).rotateZ(Math.PI / 2).translate(x, .33, z), '#15181a'); trim.add(new THREE.BoxGeometry(1.4, .34, .5).rotateX(.62).translate(0, 1.24, .96), '#131b1f'); trim.add(new THREE.BoxGeometry(1.4, .3, .5).rotateX(-.68).translate(0, 1.23, -1.2), '#131b1f'); }
  const bodyI = inst(bodyG, new THREE.MeshStandardMaterial({ roughness: .28, metalness: .45 }), cars.length, false), trimI = inst(trim.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3 }), cars.length, false);
  const two = (z, w) => mergeGeometries([-.58, .58].map(x => new THREE.BoxGeometry(w, .14, .06).translate(x, .74, z))), headM = new THREE.MeshBasicMaterial(), tailM = new THREE.MeshBasicMaterial(), headI = inst(two(2.14, .34), headM, cars.length, false), tailI = inst(two(-2.14, .3), tailM, cars.length, false), shadeI = inst(new THREE.PlaneGeometry(2.3, 4.7).rotateX(-Math.PI / 2).translate(0, .07, 0), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: .32, depthWrite: false }), cars.length, false); shadeI.receiveShadow = false;
  for (const o of [trimI, headI, tailI, shadeI]) o.instanceMatrix = bodyI.instanceMatrix; bodyI.instanceMatrix.setUsage(THREE.DynamicDrawUsage); cars.forEach((c, i) => bodyI.setColorAt(i, col.set(pick(['#f1f1ee', '#f1f1ee', '#c9cdd0', '#8f9599', '#23282c', '#a3271d', '#28476b', '#d8cdb5']))));

  /* Light trails on the main road after dark */
  const trailM = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, uniforms: { t: U.t, n: U.night }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 w;uniform float t,n;float h(float x){return fract(sin(x*91.7)*4375.5);}void main(){float x=w.x-48.,d=x<0.?1.:-1.,l=floor(abs(x)*3.2),a=0.;float e=1.-abs(fract(abs(x)*3.2)-.5)*2.;for(int i=0;i<3;i++){float k=fract((w.z*d*.0032)-t*(.03+.02*h(l+float(i)*7.))+h(l*3.+float(i)));a+=smoothstep(.0,.35,k)*smoothstep(.55,.4,k)*.5;}vec3 c=x<0.?vec3(1.,.86,.62):vec3(1.,.12,.06);gl_FragColor=vec4(c*a*pow(e,3.)*n*1.3*step(.9,abs(x)),1.);
  #include <colorspace_fragment>
  }` }); { const o = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1000).rotateX(-Math.PI / 2), trailM); o.position.set(48, .5, 0); scene.add(o); }

  /* People */
  const folk = []; for (let i = 0; i < (lite ? 26 : 54); i++) { const w = i % 6; folk.push(w < 2 ? { x: 41.9 + (w ? 12.2 : 0), z: (rnd() - .5) * 200, dx: 0, v: (rnd() > .5 ? 1 : -1) * (1 + rnd() * .4), r: 100 } : w === 2 ? { x: -138 + rnd() * 6, z: (rnd() - .5) * 220, dx: 0, v: (rnd() > .5 ? 1 : -1) * .9, r: 110 } : w === 3 ? { x: (rnd() - .5) * 90 - 30, z: 41.2, dx: 1, v: (rnd() > .5 ? 1 : -1) * 1.1, r: 45 } : i % 3 ? { x: 41.9, z: (rnd() - .5) * 200, dx: 0, v: rnd() > .5 ? 1.1 : -1.1, r: 100 } : { x: 25.5 + rnd() * 1.6, z: -20 + rnd() * 46, dx: 0, v: rnd() > .4 ? (rnd() > .5 ? 1 : -1) * .9 : 0, r: 9 }); folk[i].o = folk[i].dx ? folk[i].x : folk[i].z; folk[i].p = rnd() * 60; folk[i].s = .92 + rnd() * .14; }
  const k1 = kit(), torso = mergeGeometries([new THREE.CapsuleGeometry(.17, .42, 3, 9).scale(1.15, 1, .75).translate(0, 1.15, 0), ...[-.25, .25].map(x => new THREE.CapsuleGeometry(.05, .44, 2, 6).rotateZ(x * .5).translate(x, 1.08, 0))]);
  k1.add(new THREE.SphereGeometry(.12, 12, 9).translate(0, 1.6, .01), '#9a6a48'); k1.add(new THREE.SphereGeometry(.13, 12, 8).translate(0, 1.64, -.025), '#17120f'); for (const x of [-.09, .09]) { k1.cyl('#2c3642', .085, .06, .82, x, .45, 0, 7); k1.box('#1c1a18', .09, .07, .24, x, .035, .04); }
  const torsoI = inst(torso, new THREE.MeshStandardMaterial({ roughness: .95 }), folk.length, false), bodyP = inst(k1.done(), painted, folk.length, false); bodyP.instanceMatrix = torsoI.instanceMatrix; torsoI.instanceMatrix.setUsage(THREE.DynamicDrawUsage); folk.forEach((f, i) => torsoI.setColorAt(i, col.set(pick(['#c8462c', '#f0ece2', '#2f6f7a', '#e0a93f', '#6b3f6e', '#4b7a4a', '#3a5a8c', '#d98ba0']))));

  /* Boats on the sea and pulled up on the sand */
  const hull = new THREE.CylinderGeometry(1, .55, 1.1, 14, 1).scale(1.1, 1, 4.2).translate(0, .3, 0), bk = kit(); bk.add(hull, '#2d6f8c'); bk.add(new THREE.CylinderGeometry(1.03, 1.01, .16, 14).scale(1.1, 1, 4.2).translate(0, .86, 0), '#f0e6d2'); bk.add(new THREE.CylinderGeometry(.86, .86, .05, 14).scale(1.1, 1, 4.2).translate(0, .93, 0), '#7d5636'); bk.box('#e8e2d2', 1.1, 1.1, 1.5, 0, 1.4, -1.5); bk.box('#c8462c', 1.4, .1, 1.9, 0, 2, -1.5); bk.cyl('#5b4632', .04, .05, 3, 0, 2.2, .6, 6);
  const boats = [[-139, 70, 1.2, 0], [-137, 78, 1.35, 0], [-140, -64, 1.1, 0], [-230, 40, .4, 1], [-310, -90, 2, 1], [-420, 150, 1, 1], [-270, -190, .2, 1], [-520, 20, 2.6, 1], [-360, 260, .7, 1]], boatI = inst(bk.done(), painted, boats.length, false);

  /* Birds */
  const wing = new THREE.BufferGeometry(); wing.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .35, 0, 0, -.35, 1.3, 0, -.25, 0, 0, .35, -1.3, 0, -.25, 0, 0, -.35]), 3)); wing.computeVertexNormals();
  const birdM = new THREE.MeshBasicMaterial({ color: '#2a3036', side: 2 }); birdM.onBeforeCompile = s => { s.uniforms.uT = U.t; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=abs(position.x)*sin(uT*7.+instanceMatrix[3].x*.4)*.55;'); };
  const birds = Array.from({ length: 16 }, (_, i) => ({ r: 62 + rnd() * 30, h: 52 + rnd() * 26, p: i * .11 + rnd() * .2, g: i % 2 })), birdI = inst(wing, birdM, birds.length, false);

  const E = new THREE.Euler();
  function tick(t) {
    cars.forEach((c, i) => { if (c.road === undefined) { Q.setFromAxisAngle(UP, c.a); M4.compose(V(c.x, .02, c.z), Q, V(1, 1, 1)); } else if (c.road === 0) { const z = ((c.at + t * c.v) % 700) - 350; Q.setFromAxisAngle(UP, c.dir > 0 ? 0 : Math.PI); M4.compose(V(48 - c.dir * 2.2, .02, z * c.dir), Q, V(1, 1, 1)); } else { const x = ((c.at + t * c.v) % 150) - 107; Q.setFromAxisAngle(UP, c.dir > 0 ? Math.PI / 2 : -Math.PI / 2); M4.compose(V(c.dir > 0 ? x : -64 - x, .03, 46 + c.dir * 1.7), Q, V(1, 1, 1)); } bodyI.setMatrixAt(i, M4); }); bodyI.instanceMatrix.needsUpdate = true;
    folk.forEach((f, i) => { let x = f.x, z = f.z, a = f.p, y = 0; if (f.v) { const span = f.r * 2, s = (((t + f.p) * Math.abs(f.v)) % (span * 2)), back = s > span, d = (back ? span * 2 - s : s) - f.r, sg = back ? -1 : 1; if (f.dx) x = f.x * .2 + d - 20; else z = f.o * .1 + d; a = f.dx ? sg * Math.PI / 2 : sg > 0 ? 0 : Math.PI; y = Math.abs(Math.sin((t + f.p) * 5.6)) * .045; } E.set(0, a, f.v ? Math.sin((t + f.p) * 5.6) * .035 : 0); torsoI.setMatrixAt(i, M4.compose(V(x, y + .06, z), Q.setFromEuler(E), V(f.s, f.s, f.s))); }); torsoI.instanceMatrix.needsUpdate = true;
    boats.forEach(([x, z, a, sea], i) => { E.set(sea ? Math.sin(t * .8 + i) * .05 : 0, a, sea ? Math.sin(t * .6 + i * 2) * .07 : .12); boatI.setMatrixAt(i, M4.compose(V(x, sea ? -.5 + Math.sin(t * .9 + i) * .16 : .25, z), Q.setFromEuler(E), V(sea ? 1.7 : 1, sea ? 1.7 : 1, sea ? 1.7 : 1))); }); boatI.instanceMatrix.needsUpdate = true;
    birds.forEach((b, i) => { const a = b.p + t * .11 * (b.g ? 1 : .8) + b.g * 2.4; E.set(0, -a, .25); birdI.setMatrixAt(i, M4.compose(V(Math.cos(a) * b.r - 30, b.h + Math.sin(t * .4 + i) * 2, Math.sin(a) * b.r), Q.setFromEuler(E), V(.8, .8, .8))); }); birdI.instanceMatrix.needsUpdate = true;
    beacon.visible = t % 1.6 < .9;
  }
  function night(n) { lampM.color.setRGB(.42 + 1.9 * n, .42 + 1.2 * n, .4 + .55 * n); poolM.opacity = n * .62; headM.color.setRGB(.75 + 1.6 * n, .75 + 1.4 * n, .72 + 1.05 * n); tailM.color.setRGB(.35 + 1.3 * n, .02, .02); beacon.material.color.setRGB(.5 + 1.6 * n, .05, .05); }
  tick(0); return { tick, night };
}
