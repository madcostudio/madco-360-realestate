/* Walk through rendered pictures: each surface is painted from the nearest 360 renders that can really see it. No libraries. */
const VS=`#version 300 es
precision highp float;in vec3 a;uniform vec3 lo,sz;uniform mat4 pv;out vec3 P;invariant gl_Position;void main(){P=lo+a*sz;gl_Position=pv*vec4(P,1.);}`;
const DEPTH_FS=`#version 300 es
precision highp float;in vec3 P;uniform vec3 c;out vec4 o;void main(){o=vec4(length(P-c));}`;
const CLIP=`uniform float rise,mixv;uniform vec4 hbox;float n2(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}
bool home(vec3 p){return p.z>.004&&p.x>hbox.x&&p.x<hbox.y&&p.y>hbox.z&&p.y<hbox.w;}
float top(vec3 p){return rise-.05*n2(p.xy*14.)-.05*n2(p.yx*37.);}`;
const PRE_FS=`#version 300 es
precision highp float;in vec3 P;${CLIP}out vec4 o;void main(){if(home(P)&&P.z>top(P))discard;o=vec4(0);}`;
const FS=T=>`#version 300 es
precision highp float;precision highp samplerCube;
${T.sky?'in vec2 q;uniform mat4 inv;uniform vec4 dome;':'in vec3 P;'}uniform vec3 cam;uniform vec3 C[4];uniform float G[4];uniform float full[4];uniform float sketch;uniform sampler2D t0,t1,t2,t3;uniform samplerCube d0,d1,d2,d3;uniform float gain,isHouse;${CLIP}out vec4 o;
const float PI=3.14159265;
vec3 eq(sampler2D t,vec3 d){vec2 uv=vec2(.5+atan(d.x,d.y)/(2.*PI),acos(clamp(d.z,-1.,1.))/PI);vec2 gx=dFdx(uv),gy=dFdy(uv);gx.x-=round(gx.x);gy.x-=round(gy.x);return textureGrad(t,uv,gx*.75,gy*.75).rgb;}
float see(samplerCube t,vec3 d,float r){float b=.018+r*.012;vec3 u=normalize(cross(d,vec3(.31,.17,.93)))*${T.e},v=cross(d,u);
 float z=texture(t,d).r;${T.phone?'z=min(z,texture(t,d+u).r);z=min(z,texture(t,d-u).r);':'z=min(z,min(min(texture(t,d+u).r,texture(t,d-u).r),min(texture(t,d+v).r,texture(t,d-v).r)));'}
 return 1.-smoothstep(b,b*2.6,r-z);}
void add(sampler2D t,samplerCube z,int i,vec3 p,vec3 e,float rc,inout vec4 s,inout vec4 f,inout float sh){if(G[i]<=.001)return;vec3 v=p-C[i];float r=length(v);v/=r;float a=1.-dot(v,e);vec3 c=eq(t,v);
 float far=length(cam-C[i]);float w=G[i]*(.02+.98*full[i])/${T.sky?'pow(far+.15,5.)':'pow(a*6.+max(0.,r/rc-1.)*.35+.012*r+.02*far+.004,3.)'};float k=see(z,v,r);s+=vec4(c,1.)*w*k;sh+=w*k*full[i];f+=vec4(c,1.)*G[i]/(.05+r*r+a*20.);}
void main(){${T.sky?`vec4 h=inv*vec4(q,1.,1.);vec3 e=normalize(h.xyz/h.w-cam);vec3 m=dome.xyz;vec3 oc=cam-m;float b=dot(oc,e);vec3 P=cam+e*(-b+sqrt(max(0.,b*b-dot(oc,oc)+dome.w*dome.w)));`:`vec3 e=normalize(P-cam);if(isHouse>.5&&home(P)&&P.z>top(P))discard;`}
 float rc=length(P-cam);vec4 s=vec4(0),f=vec4(0);float sh=0.;add(t0,d0,0,P,e,rc,s,f,sh);add(t1,d1,1,P,e,rc,s,f,sh);add(t2,d2,2,P,e,rc,s,f,sh);add(t3,d3,3,P,e,rc,s,f,sh);
 float seen=clamp(s.a*4.,0.,1.);vec3 lost=f.rgb/max(f.a,1e-6);
 ${T.sky?'':'if(isHouse>.5&&mixv<1.)lost=mix(vec3(.50,.30,.20),lost,mixv*mixv);'}
 vec3 c=mix(lost,s.rgb/max(s.a,1e-6),seen);float al=1.;
 ${T.sky?'':`float q=sh/max(s.a,1e-6);if(q<.995&&seen>.01&&sketch>.01){vec3 n=abs(normalize(cross(dFdx(P),dFdy(P))));vec3 g=abs(fract(P/.6+.5)-.5)*.6,w=fwidth(P)*1.1+.0035;vec3 l=(1.-smoothstep(w,w*2.,g))*step(n,vec3(.7));float ln=max(l.x,max(l.y,l.z));
 float y=dot(c,vec3(.3,.59,.11));vec3 d=mix(${T.cool?'vec3(.045,.07,.105)+vec3(.42,.48,.55)*y':'vec3(.17,.075,.045)+vec3(.62,.47,.36)*y'},vec3(.96,.88,.76),ln*.75*exp(-rc*.06));float h=.5*n2(P.xy*22.+P.z*31.)+.5*n2(P.yz*7.+P.x*9.),t=smoothstep(h*.75,h*.75+.25,q);c=mix(c,mix(d,c,t)+vec3(.9,.42,.16)*.35*t*(1.-t),sketch);}`}
 ${T.sky?'al=isHouse>.5?mixv:1.;':`if(isHouse>.5&&mixv<1.){if(home(P)){float g=top(P)-P.z;c=mix(c,vec3(1.,.93,.80),smoothstep(.09,.0,g));c+=vec3(.9,.42,.16)*.35*smoothstep(.55,.0,g);}else al=mixv;}`}
 o=vec4(c*gain,al);}`;
const QVS=`#version 300 es
in vec2 a;out vec2 q;void main(){q=a;gl_Position=vec4(a,.99999,1.);}`;
const DVS=`#version 300 es
precision highp float;in vec4 a;uniform mat4 pv;uniform float rise,time,k;out float A;void main(){float l=fract(time*.35*(.5+a.w)+a.w*7.);vec3 p=vec3(a.xy+vec2(sin(a.w*90.+time),cos(a.w*70.+time))*.25*l,max(.02,rise)-.1+l*.7*a.z);gl_Position=pv*vec4(p,1.);gl_PointSize=k*(.5+a.w)/gl_Position.w;A=(1.-l)*l*2.4;}`;
const DFS=`#version 300 es
precision highp float;in float A;uniform float amt;out vec4 o;void main(){float d=length(gl_PointCoord-.5);o=vec4(1.,.88,.72,smoothstep(.5,.05,d)*A*amt*.5);}`;

const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
const persp=(fy,as,n,f)=>{const t=1/Math.tan(fy/2),o=new Float32Array(16);o[0]=t/as;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o};
const look=(e,f,u)=>{const l=Math.hypot(...f);f=f.map(v=>v/l);let s=[f[1]*u[2]-f[2]*u[1],f[2]*u[0]-f[0]*u[2],f[0]*u[1]-f[1]*u[0]];const m=Math.hypot(...s);s=s.map(v=>v/m);const w=[s[1]*f[2]-s[2]*f[1],s[2]*f[0]-s[0]*f[2],s[0]*f[1]-s[1]*f[0]],d=(a)=>-(a[0]*e[0]+a[1]*e[1]+a[2]*e[2]);return new Float32Array([s[0],w[0],-f[0],0,s[1],w[1],-f[1],0,s[2],w[2],-f[2],0,d(s),d(w),-d(f),1])};
function invert(m){const o=new Float32Array(16),a=m,b=[a[0]*a[5]-a[1]*a[4],a[0]*a[6]-a[2]*a[4],a[0]*a[7]-a[3]*a[4],a[1]*a[6]-a[2]*a[5],a[1]*a[7]-a[3]*a[5],a[2]*a[7]-a[3]*a[6],a[8]*a[13]-a[9]*a[12],a[8]*a[14]-a[10]*a[12],a[8]*a[15]-a[11]*a[12],a[9]*a[14]-a[10]*a[13],a[9]*a[15]-a[11]*a[13],a[10]*a[15]-a[11]*a[14]],d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);
o[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;o[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;o[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;o[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;o[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;o[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;o[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;o[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;o[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;o[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;o[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;o[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;o[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;o[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;o[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;o[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return o}
export const TOP=3.5;

export async function house(canvas,{base='./',plot=true,phone=matchMedia('(pointer:coarse)').matches||innerWidth<760||navigator.maxTouchPoints>1&&/Mac/.test(navigator.platform),onProgress=()=>{}}={}){
 const gl=canvas.getContext('webgl2',{antialias:!phone,alpha:false,powerPreference:'high-performance'});if(!gl)throw Error('no webgl2');
 const flt=gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float');if(!flt)throw Error('no float targets');
 const big=!phone&&gl.getParameter(gl.MAX_TEXTURE_SIZE)>=6144&&!(navigator.connection?.downlink<8)?6144:4096,FACE=phone?Math.min(innerWidth,innerHeight)>700?512:384:768,KEEP=phone?6:9;
 const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=gl.getActiveUniform(p,i).name.replace('[0]','');u[k]=gl.getUniformLocation(p,k)}return{p,u}};
 const o={phone,cool:!plot,e:phone?'.0060':'.0034'},pDepth=prog(VS,DEPTH_FS),pPre=prog(VS,PRE_FS),pMain=prog(VS,FS(o)),pSky=prog(QVS,FS({...o,sky:1})),pDust=prog(DVS,DFS);
 for(const P of[pMain,pSky]){gl.useProgram(P.p);for(let i=0;i<4;i++){gl.uniform1i(P.u['t'+i],i);gl.uniform1i(P.u['d'+i],4+i)}}
 const get=async(f,t)=>{for(let i=0;;i++){try{const r=await fetch(base+f);if(!r.ok)throw Error(f+' '+r.status);return await r[t]()}catch(e){if(i>1)throw e;await new Promise(r=>setTimeout(r,500*(i+1)))}}};
 let done=0;const tick=x=>{onProgress(++done);return x};
 const[meta,hb,pb]=await Promise.all([get('geo.json','json').then(tick),get('h.bin','arrayBuffer').then(tick),plot?get('p.bin','arrayBuffer').then(tick):0]);
 const HB=meta.box||[-8,6.95,-9.95,.95],DM=meta.dome||[-.2,-5.8,0,22],only=!meta.p;
 const LO=meta.lo,SZ=meta.hi.map((v,i)=>v-LO[i]);
 const mesh=(buf,[nv,nt])=>{const vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Uint16Array(buf,0,nv*3),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.UNSIGNED_SHORT,true,0,0);const at=nv*6+(nv*6%4?2:0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(buf,at,nt*3),gl.STATIC_DRAW);gl.bindVertexArray(null);return{vao,n:nt*3}};
 const M={h:mesh(hb,meta.h),p:only?null:mesh(pb,meta.p)};
 const quad=gl.createVertexArray();gl.bindVertexArray(quad);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
 // chalk dust that lifts off the wall lines while the house rises
 const dv=[],R=Object.values(meta.rooms);for(let i=0;i<900;i++){const r=R[i%R.length],s=Math.random(),e=i%4;dv.push(e<2?r[e]:r[0]+(r[1]-r[0])*s,e<2?r[2]+(r[3]-r[2])*s:r[e],Math.random(),Math.random())}
 const dust=gl.createVertexArray();gl.bindVertexArray(dust);gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(dv),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0);gl.bindVertexArray(null);

 const S=Object.entries(meta.shots).map(([id,c])=>({id,c,w:id[0],tiny:null,full:null,cube:null,used:0,busy:false}));
 const fb=gl.createFramebuffer(),rb=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,FACE,FACE);
 const DIR=[[[1,0,0],[0,-1,0]],[[-1,0,0],[0,-1,0]],[[0,1,0],[0,0,1]],[[0,-1,0],[0,0,-1]],[[0,0,1],[0,-1,0]],[[0,0,-1],[0,-1,0]]];
 function seeFrom(s){const c=s.cube=gl.createTexture();gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_CUBE_MAP,c);gl.texStorage2D(gl.TEXTURE_CUBE_MAP,1,gl.R16F,FACE,FACE);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_CUBE_MAP,k,v);
  gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);gl.viewport(0,0,FACE,FACE);gl.useProgram(pDepth.p);gl.uniform3fv(pDepth.u.lo,LO);gl.uniform3fv(pDepth.u.sz,SZ);gl.uniform3fv(pDepth.u.c,s.c);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.disable(gl.BLEND);gl.colorMask(true,true,true,true);gl.bindVertexArray(M[s.w].vao);const pr=persp(Math.PI/2,1,.04,90);
  DIR.forEach(([f,u],i)=>{gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_CUBE_MAP_POSITIVE_X+i,c,0);gl.clearColor(999,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(pDepth.u.pv,false,mul(pr,look(s.c,f,u)));gl.drawElements(gl.TRIANGLES,M[s.w].n,gl.UNSIGNED_INT,0)});gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
 // big pictures: unpacked in a worker, then handed to the graphics chip a strip per frame, so nothing hitches
 let dead=false,wk=null,nth=0,line=Promise.resolve();const wait=new Map(),lost=()=>{wk=null;for(const f of wait.values())f(null);wait.clear()};try{wk=new Worker(URL.createObjectURL(new Blob(['onmessage=async e=>{try{const b=await createImageBitmap(e.data[1]);postMessage([e.data[0],b],[b])}catch(x){postMessage([e.data[0],null])}}'],{type:'text/javascript'})));wk.onmessage=e=>{wait.get(e.data[0])?.(e.data[1]);wait.delete(e.data[0])};wk.onerror=lost}catch{wk=null}
 const unpack=async b=>(wk&&await new Promise(r=>{wait.set(++nth,r);wk.postMessage([nth,b])}))||createImageBitmap(b),beat=()=>new Promise(r=>{const t=setTimeout(r,120);requestAnimationFrame(()=>{clearTimeout(t);r()})});
 const tex=im=>line=line.catch(()=>{}).then(async()=>{const W=im.width,H=im.height,t=gl.createTexture(),row=W>2000?Math.ceil(H/(phone?16:12)):H,on=()=>{gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,t)};on();gl.texStorage2D(gl.TEXTURE_2D,Math.floor(Math.log2(W))+1,gl.RGBA8,W,H);
  for(let y=0;y<H&&!dead;y+=row){if(y)await beat();on();gl.pixelStorei(gl.UNPACK_SKIP_ROWS,y);gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,W,Math.min(row,H-y),gl.RGBA,gl.UNSIGNED_BYTE,im);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,0)}
  if(row<H)await beat();on();gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);im.close?.();return t});
 const file=s=>s.req||(s.req=get(`p/${s.id}-${big}.webp`,'blob').catch(e=>{s.req=null;throw e})),pic=async(s,w)=>tex(await unpack(await(w===big?file(s):get(`p/${s.id}-${w}.webp`,'blob'))));
 // once someone walks in, bring the rest quietly, nearest first, so a room is there before they are
 let ahead=0;function prefetch(){if(ahead)return;ahead=3;const next=async()=>{const s=S.filter(s=>!s.req&&!s.asked).sort((a,b)=>(a.w==='p')-(b.w==='p')||Math.hypot(a.c[0]-v.x,a.c[1]-v.y)-Math.hypot(b.c[0]-v.x,b.c[1]-v.y))[0];if(!s||dead)return;s.asked=true;try{await file(s)}catch(e){console.warn(e)}return next()};for(let i=0;i<3;i++)next()}
 let loading=0;
 // the few big pictures that fit in memory: one that is still wished for or on screen is never thrown out, except for the very nearest
 async function want(s,must){if(s.full||s.busy||loading>1)return;const f=S.filter(q=>q.full);let out=null;if(f.length+loading>=KEEP){out=f.filter(q=>(must||q.used<s.used||!s.used)&&!slots.some(k=>k.s===q)).sort((a,b)=>a.used-b.used)[0];if(!out)return}
  s.busy=true;loading++;try{const t=await pic(s,big);if(dead)return;if(out?.full&&!slots.some(k=>k.s===out)){gl.deleteTexture(out.full);out.full=null}s.full=t;s.age=0}catch(e){s.fail=(s.fail||0)+1;console.warn(e)}finally{loading--;if((s.fail||0)<4)s.busy=false}}
 // walls block the choice of pictures, so a room is never painted from next door
 const solids=meta.solid,free=[...R,...Object.values(meta.openings).filter(q=>q.kind==='door').map(q=>q.box)],inside=(x,y)=>solids?solids.some(q=>x>q[0]&&x<q[1]&&y>q[2]&&y<q[3]):x>-7.42&&x<6.25&&y>-7.75&&y<.25&&!(x<-1.63&&y<-6.2);
 const solid=(x,y)=>inside(x,y)&&!free.some(r=>x>=r[0]-.03&&x<=r[1]+.03&&y>=r[2]-.03&&y<=r[3]+.03);
 const wallsBetween=(a,b)=>{const d=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(d/.12);let c=0;for(let i=1;i<n;i++)if(solid(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))c++;return c};
 const slots=['h','p'].flatMap(w=>[0,1,2,3].map(()=>({w,s:null,g:0})));let lastPick=0;
 const far=(s,c,w)=>Math.hypot(s.c[0]-c[0],s.c[1]-c[1],(s.c[2]-c[2])*1.4)+(w==='h'&&wallsBetween(c,s.c)?5:0),nearest=(c,w,x)=>S.filter(s=>s.w===w&&s.tiny).map(s=>[far(s,c,w)+(s.full?0:x),s]).sort((a,b)=>a[0]-b[0]).slice(0,4).map(q=>q[1]);
 function pick(cam,w,dt,now){const wish=nearest(cam,w,0),soon=nearest([cam[0]+trail[0]*1.3,cam[1]+trail[1]*1.3,cam[2]],w,0).slice(0,2),list=nearest(cam,w,4);
  const mine=slots.filter(k=>k.w===w);for(const k of mine)if(!k.s||!list.includes(k.s)){k.g-=dt*4;if(k.g<=0||!k.s){const n=list.find(s=>!mine.some(q=>q.s===s));k.s=n||k.s;k.g=0}}else k.g=Math.min(1,k.g+dt*4);
  let b=0;const need=[...new Set([wish[0],soon[0],...wish.slice(1,phone?3:4),...(phone?[]:soon)])].filter(Boolean);for(const s of need)s.used=now;need.forEach((s,i)=>want(s,!i));for(const s of list){if(!s.cube&&b++<1)seeFrom(s);if(s.full&&s.cube&&s.age<1)s.age=Math.min(1,s.age+dt*1.7)}
  v.clear+=((wish.slice(0,2).some(s=>s.full)?1:0)-v.clear)*(1-Math.exp(-dt*5));return mine}
 const trail=[0,0,0,0],v={x:-.6,y:-20.6,z:5.3,yaw:0,pitch:-.33,rise:only?TOP:0,gain:1,fov:null,clear:1,...meta.start};/* the pictures hold about 1.2 dots per screen point, so a sharper canvas only costs time */let scale=Math.min(devicePixelRatio||1,phone?1.3:1.5),slow=0,was='';
 function draw(now,dt){const w=Math.round(canvas.clientWidth*scale),h=Math.round(canvas.clientHeight*scale);if(!w||!h)return;if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const real=now-(draw.t||now);draw.t=now;if(real>26&&real<400)slow+=Math.min(12,real/26);else slow=Math.max(0,slow-.5);if(slow>14&&scale>.7){scale*=.85;slow=0}
  if(dt>0){const k=1-Math.exp(-dt*4);for(const[i,n]of[[0,'x'],[1,'y']]){trail[i]+=(Math.max(-3,Math.min(3,(v[n]-(trail[i+2]||v[n]))/dt))-trail[i])*k;trail[i+2]=v[n]}}
  const cam=[v.x,v.y,v.z],f=[Math.sin(v.yaw)*Math.cos(v.pitch),Math.cos(v.yaw)*Math.cos(v.pitch),Math.sin(v.pitch)],as=w/h,fy=v.fov||(as<1?1.32:1.06),pv=mul(persp(fy,as,.05,90),look(cam,f,[0,0,1])),iv=invert(pv);draw.pv=pv;draw.f=f;draw.fy=fy;draw.as=as;
  const m=Math.min(1,Math.max(0,v.rise/TOP)),worlds=m<=0?['p']:m>=1?['h']:['p','h'];const act={};for(const q of slots)if(!worlds.includes(q.w)){q.s=null;q.g=0}for(const k of worlds)act[k]=pick(cam,k,dt,now);if(m<=0)for(const s of S.filter(s=>s.id==='h-high'||s.id==='h-start'))want(s);
  // nothing moved and nothing is fading: keep the last picture
  const is=[...cam,v.yaw,v.pitch,v.rise,v.gain,fy].map(n=>n.toFixed(5))+'|'+w+'|'+h+'|'+slots.map(q=>q.s?[q.s.id,q.g.toFixed(3),q.s.age||0,!!q.s.cube,!!q.s.full]:0);if(is===was&&(m<=0||m>=1))return;was=is;draw.n=(draw.n||0)+1;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clearColor(.03,.02,.02,1);gl.depthMask(true);gl.colorMask(true,true,true,true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);
  worlds.forEach((k,i)=>{const H=k==='h'?1:0,part=worlds.length>1&&H;if(i)gl.clear(gl.DEPTH_BUFFER_BIT);act[k].forEach((q,j)=>{gl.activeTexture(gl.TEXTURE0+j);gl.bindTexture(gl.TEXTURE_2D,q.s?(q.s.full&&q.s.age>=.0?q.s.full:q.s.tiny):null);gl.activeTexture(gl.TEXTURE4+j);gl.bindTexture(gl.TEXTURE_CUBE_MAP,q.s?.cube||null)});
   const C=act[k].flatMap(q=>q.s?q.s.c:[0,0,0]),G=act[k].map(q=>q.s?.cube?Math.max(0,q.g):0),F=act[k].map(q=>q.s?.full?q.s.age*q.s.age*(3-2*q.s.age):0),sk=1-Math.max(0,...act[k].map((q,i)=>Math.min(1,Math.max(0,(F[i]-.5)*2)))),common=P=>{gl.useProgram(P.p);gl.uniform1f(P.u.sketch,sk);gl.uniform3fv(P.u.cam,cam);gl.uniform3fv(P.u.C,C);gl.uniform1fv(P.u.G,G);gl.uniform1fv(P.u.full,F);gl.uniform1f(P.u.gain,v.gain);gl.uniform1f(P.u.isHouse,H);gl.uniform1f(P.u.rise,v.rise);gl.uniform4fv(P.u.hbox,HB);gl.uniform1f(P.u.mixv,part?m:1)};
   if(part){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA)}else gl.disable(gl.BLEND);
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LESS);gl.depthMask(true);gl.colorMask(false,false,false,false);gl.bindVertexArray(M[k].vao);gl.useProgram(pPre.p);gl.uniform3fv(pPre.u.lo,LO);gl.uniform3fv(pPre.u.sz,SZ);gl.uniformMatrix4fv(pPre.u.pv,false,pv);gl.uniform1f(pPre.u.rise,H?v.rise:99);gl.uniform4fv(pPre.u.hbox,HB);gl.drawElements(gl.TRIANGLES,M[k].n,gl.UNSIGNED_INT,0);
   gl.colorMask(true,true,true,true);gl.depthMask(false);gl.depthFunc(gl.EQUAL);common(pMain);gl.uniform3fv(pMain.u.lo,LO);gl.uniform3fv(pMain.u.sz,SZ);gl.uniformMatrix4fv(pMain.u.pv,false,pv);gl.drawElements(gl.TRIANGLES,M[k].n,gl.UNSIGNED_INT,0);
   if(part)return;/* half-built: the plot's own sky shows, the house pictures have a roof there */gl.depthFunc(gl.LEQUAL);common(pSky);gl.uniform4fv(pSky.u.dome,DM);gl.uniformMatrix4fv(pSky.u.inv,false,iv);gl.bindVertexArray(quad);gl.drawArrays(gl.TRIANGLES,0,3)});
  if(m>0&&m<1){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.useProgram(pDust.p);gl.uniformMatrix4fv(pDust.u.pv,false,pv);gl.uniform1f(pDust.u.rise,v.rise);gl.uniform1f(pDust.u.time,now/1000);gl.uniform1f(pDust.u.k,h*.09);gl.uniform1f(pDust.u.amt,Math.sin(Math.PI*m)**.5);gl.bindVertexArray(dust);gl.drawArrays(gl.POINTS,0,900)}}
 // small pictures first, so every spot has something real to show at once
 const first=meta.first||['p-high','p-start','p-front','p-in-hall'];await Promise.all(first.map(id=>{const s=S.find(q=>q.id===id);return pic(s,1024).then(t=>{s.tiny=t;tick()})}));
 (async()=>{for(const s of S)if(!s.tiny&&!dead)try{s.tiny=await pic(s,1024)}catch(e){console.warn(e)}})();
 const [X0,Y0,g,gx,gy]=meta.grid,bits=k=>{const b=atob(meta[k+'walk']),n=new Uint8Array(gx*gy);for(let i=0;i<n.length;i++)n[i]=b.charCodeAt(i>>3)>>(7-(i&7))&1;return n},grid={h:bits('h'),p:only?null:bits('p')};
 const blocked=(x,y,w)=>{const i=Math.floor((x-X0)/g),j=Math.floor((y-Y0)/g);return i<0||j<0||i>=gx||j>=gy||!!grid[w][j*gx+i]};
 const clear=(a,b,w)=>{const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.04);for(let i=0;i<=n;i++)if(blocked(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n,w))return false;return true};
 function route(a,b,w){const G=grid[w],id=p=>Math.floor((p[1]-Y0)/g)*gx+Math.floor((p[0]-X0)/g),near=p=>{let i=id(p);if(!G[i])return i;for(let r=1;r<30;r++)for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const k=i+dy*gx+dx;if(G[k]===0)return k}return -1},s=near(b),t=near(a);if(s<0||t<0)return null;const D=new Int32Array(gx*gy).fill(-1),q=new Int32Array(gx*gy);let h=0,n=0;q[n++]=s;D[s]=s;const N=[1,-1,gx,-gx,gx+1,gx-1,-gx+1,-gx-1];while(h<n){const c=q[h++];if(c===t)break;for(const d of N){const k=c+d;if(D[k]===-1&&!G[k]&&(Math.abs(d)===1||Math.abs(d)===gx||(!G[c+(d>0?gx:-gx)]&&!G[k-(d>0?gx:-gx)]))){D[k]=c;q[n++]=k}}}if(D[t]<0)return null;const P=[];for(let c=t;;c=D[c]){P.push([X0+(c%gx+.5)*g,Y0+(Math.floor(c/gx)+.5)*g]);if(c===s)break}const out=[];let i=0;while(i<P.length-1){let j=Math.min(P.length-1,i+160);while(j>i+1&&!clear(P[i],P[j],w))j--;out.push(P[j]);i=j}return out}
 const ground=(px,py)=>{const x=px*2-1,y=1-py*2,t=Math.tan(draw.fy/2),f=draw.f,r=[Math.cos(v.yaw),-Math.sin(v.yaw),0],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],d=[0,1,2].map(i=>f[i]+r[i]*x*t*draw.as+u[i]*y*t);return d[2]<-.03?[v.x-d[0]/d[2]*v.z,v.y-d[1]/d[2]*v.z]:null};
 const settle=(ids,ms)=>new Promise(r=>{const t=performance.now(),f=()=>{const q=ids.map(i=>S.find(s=>s.id===i)).filter(Boolean);q.forEach(want);q.every(s=>s.full)||dead||performance.now()-t>ms?r():setTimeout(f,60)};f()});
 return{v,draw,meta,prefetch,settle,blocked,route,ground,ready:id=>!!S.find(s=>s.id===id)?.full,shots:S,slots,get scale(){return scale},stop(){dead=true;wk?.terminate();gl.getExtension('WEBGL_lose_context')?.loseContext()}};
}
