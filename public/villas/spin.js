// A building you turn with a finger, by day or at dusk. Tap a home to choose it. Pictures and numbers: build/tower.py, build/villas.py, build/spin.py
const T=2*Math.PI,ease=(a,b,d,k)=>a+(b-a)*(1-Math.exp(-d*k)),near=(a,b)=>{let d=(b-a)%T;if(d>Math.PI)d-=T;if(d<-Math.PI)d+=T;return d};
export async function spin(el,{base,label,choose,onWalk,plan,start='dusk',embed=true}){
 const m=await(await fetch(base+'spin.json')).json(),phone=Math.min(innerWidth,screen.width)<760,dir=phone?'s':'l',step=phone?2:1,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,W=phone?1280:1920,H=W*m.asp,f=m.f*W;
 el.classList.add('spin');if(!document.querySelector('link[data-spin]')){const l=document.createElement('link');l.rel='stylesheet';l.href=new URL('spin.css',import.meta.url).href;l.dataset.spin='';document.head.append(l);await new Promise(r=>{l.onload=l.onerror=r})}el.innerHTML=`<canvas tabindex="0" role="img" aria-label="The building. Drag or use the left and right arrow keys to turn it, tap a home to choose it."></canvas><div class="s-panel"><div class="s-card" aria-live="polite"></div><div class="s-bar">${choose||''}<div class="s-light" role="group" aria-label="Time of day"><button data-l="day">Day</button><button data-l="dusk">Evening</button></div></div></div>`;
 const $=q=>el.querySelector(q),cv=$('canvas'),c2=cv.getContext('2d'),card=$('.s-card'),pics={day:[],dusk:[]};let mood=start,mix=mood==='dusk'?1:0,a=m.hero*T/m.n,va=0,to=null,pick=null,hot=null,drag=null,idle=!calm,seen=true,dirty=true,view={s:1,x:0,y:0},dead=false,last=0,raf=0;
 const load=(q,i)=>pics[q][i]||(pics[q][i]=new Promise(r=>{const im=new Image();im.onload=()=>{im.decode().catch(()=>{}).then(()=>{pics[q][i].im=im;dirty=true;r(im)})};im.onerror=()=>{pics[q][i]=null;r(null)};im.src=`${base}${dir}/${q}-${String(i).padStart(2,'0')}.webp`}));
 const order=()=>{const o=[],h=Math.round(a/T*m.n/step)*step%m.n;for(const k of[8,4,2,1])for(let i=0;i<m.n;i+=k*step){const j=(h+i)%m.n;if(!o.includes(j))o.push(j)}return o};
 async function all(q){const o=order();let i=0;await Promise.all(Array.from({length:4},async()=>{while(i<o.length&&!dead)await load(q,o[i++])}))}
 const best=(q,i)=>{for(let d=0;d<=m.n/2;d++)for(const s of[1,-1]){const p=pics[q][((i+d*s)%m.n+m.n)%m.n];if(p?.im)return{im:p.im,i:((i+d*s)%m.n+m.n)%m.n}}return null};
 // the camera of build/spin.py
 function cam(i){const t=T*i/m.n,p=[m.c[0]+m.r*Math.cos(t),m.c[1]+m.r*Math.sin(t),m.h],l=[m.c[0]-p[0],m.c[1]-p[1],m.c[2]-p[2]],n=Math.hypot(...l),F=l.map(v=>v/n),q=Math.hypot(F[0],F[1]),R=[F[1]/q,-F[0]/q,0],U=[R[1]*F[2]-R[2]*F[1],R[2]*F[0]-R[0]*F[2],R[0]*F[1]-R[1]*F[0]];return{p,F,R,U}}
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],proj=(C,v)=>{const d=[v[0]-C.p[0],v[1]-C.p[1],v[2]-C.p[2]],z=dot(d,C.F);return[W/2+f*dot(d,C.R)/z,H/2-f*dot(d,C.U)/z]};
 let shown=m.hero;
 function hit(px,py){const C=cam(shown),u=(px-view.x)/view.s-W/2,w=H/2-(py-view.y)/view.s,d=[0,1,2].map(k=>C.F[k]*f+C.R[k]*u+C.U[k]*w);let b=null,bt=1e9;for(const c of m.cells){let t0=0,t1=1e9;for(let k=0;k<3;k++){const p=(c.b[k*2]-C.p[k])/d[k],q=(c.b[k*2+1]-C.p[k])/d[k];t0=Math.max(t0,Math.min(p,q));t1=Math.min(t1,Math.max(p,q))}if(t0<t1&&t0<bt){bt=t0;b=c}}return b}
 function shape(c,fill,line,w){const C=cam(shown),[x0,x1,y0,y1,z0,z1]=c.b,X=C.p[0]>x1?x1:C.p[0]<x0?x0:null,Y=C.p[1]>y1?y1:C.p[1]<y0?y0:null,F=[];const mid=m.cells.some(q=>q.floor!=null);
  if(X!=null&&(!mid||(X===x0)===(x0<m.c[0]-1)))F.push([[X,y0,z0],[X,y1,z0],[X,y1,z1],[X,y0,z1]]);if(Y!=null&&(!mid||(Y===y0)===(y0<m.c[1]-1)))F.push([[x0,Y,z0],[x1,Y,z0],[x1,Y,z1],[x0,Y,z1]]);if(!mid)F.push([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]);
  c2.lineJoin='round';for(const q of F){c2.beginPath();q.forEach((v,i)=>{const[x,y]=proj(C,v);c2[i?'lineTo':'moveTo'](x,y)});c2.closePath();c2.fillStyle=fill;c2.fill();c2.lineWidth=w;c2.strokeStyle=line;c2.stroke()}}
 function draw(){const r=Math.min(1.5,devicePixelRatio||1),w=cv.clientWidth,h=cv.clientHeight;if(cv.width!==Math.round(w*r)||cv.height!==Math.round(h*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}
  const tall=w/h<.9,s=(tall?Math.max(w/(W*(m.crop||.46)),0):Math.max(w/W,h/H));view={s,x:(w-W*s)/2,y:tall?0:(h-H*s)*(h>H*s?0:.12)};
  const i=((Math.round(a/T*m.n/step)*step)%m.n+m.n)%m.n,A=best(mix<.5?'day':'dusk',i);if(!A)return;shown=A.i;c2.setTransform(r,0,0,r,0,0);c2.clearRect(0,0,w,h);c2.setTransform(r*s,0,0,r*s,r*view.x,r*view.y);c2.imageSmoothingQuality='high';c2.drawImage(A.im,0,0,W,H);
  if(mix>0&&mix<1){const B=pics[mix<.5?'dusk':'day'][A.i]?.im;if(B){c2.globalAlpha=mix<.5?mix:1-mix;c2.drawImage(B,0,0,W,H);c2.globalAlpha=1}}
  if(hot&&hot!==pick)shape(hot,'rgba(255,255,255,.16)','rgba(255,255,255,.9)',2/s);if(pick)shape(pick,'rgba(235,163,42,.38)','#ffc65c',3/s)}
 function show(){const l=pick&&label(pick);card.innerHTML=l?`<b>${l.name}</b><p>${l.text}</p><div>${l.walk&&onWalk?`<button class="h-red" data-walk>${l.walk}</button>`:''}<a class="h-dark" href="${plan}" target="_blank" rel="noopener">Send your floor plan</a></div>`:'';el.classList.toggle('picked',!!l);el.dispatchEvent(new CustomEvent('pick',{detail:pick}));dirty=true}
 function select(id,turn=true){pick=m.cells.find(c=>c.id===id)||null;idle=false;if(pick&&turn)to=Math.atan2((pick.b[2]+pick.b[3])/2-m.c[1],(pick.b[0]+pick.b[1])/2-m.c[0]);show()}
 async function light(q){mood=q;el.querySelectorAll('[data-l]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.l===q));await load(q,shown);all(q)}
 const at=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
 cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,sx:e.clientX,moved:0};to=null;idle=false;va=0;cv.setPointerCapture(e.pointerId)});
 cv.addEventListener('pointermove',e=>{if(drag){const d=(e.clientX-drag.x)/cv.clientWidth*(phone?2.6:3.4);a-=d;va=-d*40;drag.moved+=Math.abs(e.clientX-drag.x)+Math.abs(e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;dirty=true}else if(e.pointerType==='mouse'){const q=hit(...at(e));if(q!==hot){hot=q;cv.style.cursor=q?'pointer':'grab';dirty=true}}});
 const up=e=>{if(!drag)return;const q=drag;drag=null;if(e.type==='pointerup'&&q.moved<8){const c=hit(...at(e));select(c?.id,false)}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);cv.addEventListener('pointerleave',()=>{hot=null;dirty=true});
 cv.addEventListener('keydown',e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k){e.preventDefault();idle=false;to=a+k*T/m.n*4}});
 el.addEventListener('click',e=>{if(e.target.dataset.l)light(e.target.dataset.l);if('walk'in e.target.dataset)onWalk(pick)});
 const frame=now=>{if(dead)return;raf=requestAnimationFrame(frame);if(!seen){last=0;return}const dt=Math.min(.05,(now-last)/1000||.016);last=now;
  if(to!=null){const d=near(a,to);a+=d*(1-Math.exp(-dt*3.2));dirty=true;if(Math.abs(d)<.01)to=null}else if(!drag&&Math.abs(va)>.01){a+=va*dt;va*=Math.exp(-dt*3.5);dirty=true}else if(idle&&pics[mood].filter(p=>p?.im).length>m.n/step*.9){idle=false;to=a+.7}
  const g=mood==='dusk'?1:0;if(mix!==g&&pics[mood][shown]?.im){mix=calm?g:Math.abs(g-mix)<.01?g:ease(mix,g,dt,4);dirty=true}
  if(dirty){dirty=false;draw()}};
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;dirty=true}).observe(el);new ResizeObserver(()=>{dirty=true}).observe(cv);
 await light(start);raf=requestAnimationFrame(frame);el.classList.add('ready');
 return{select,light,meta:m,hit,cam,proj,get pick(){return pick},get shown(){return shown},get view(){return view},stop(){dead=true;cancelAnimationFrame(raf)}}
}
