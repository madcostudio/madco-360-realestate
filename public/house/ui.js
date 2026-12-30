import{house,TOP}from'./engine.js';
const NAME={'Bedroom 1':'Main bedroom','Bedroom 2':'Second bedroom','Bath 2':'Bathroom',Balcony:'Veranda',Living:'Living room'};
// where you stand and what you face when you ask for a room (degrees, 0 = north, 90 = east)
const SPOT={Living:[1.9,-1.35,112],Hall:[-2.2,-3.5,150],Kitchen:[-4.3,-4.75,-118],'Bedroom 1':[.75,-5.45,122],'Bedroom 2':[-3.5,-2.3,-62],'Bath 2':[-2.0,-1.5,-20],Balcony:[5.0,-5.5,118]};
const DOORSTEP=[-2.2,-9.1],START=[-.9,-14.6],W=d=>d*Math.PI/180,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,ease=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2,near=(a,b)=>{let d=(b-a)%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d};
export async function mount(el,{base='./',embed=false,plan='https://wa.me/919997555360?text='+encodeURIComponent('Hi MAD.Co, I walked through your house. I have a floor plan.')}={}){
 const touch=matchMedia('(pointer:coarse)').matches;el.classList.add('house','start');if(embed)el.classList.add('embed');if(touch)el.classList.add('touch');
 el.innerHTML=`<canvas tabindex="0" aria-label="3D house. Use W A S D or the arrow keys to walk, drag to look around."></canvas>
 <div class="h-top"><div class="h-room" aria-live="polite"><b></b><span>MAD.Co Studio, Mangaluru</span></div><div class="h-map"></div></div>
 <div class="h-stick" aria-hidden="true"><i></i></div><div class="h-dot"></div>
 <div class="h-bottom"><p class="h-hint" role="status">Bringing the plot</p>
 <div class="h-row h-start"><button class="h-red h-come" disabled>Come in</button><a class="h-dark h-plan" target="_blank" rel="noopener">Send your floor plan</a></div>
 <div class="h-row h-later"><div class="h-switch" data-on="plan" role="group" aria-label="Show the plan or the house"><button>Plan</button><button>Built</button></div><button class="h-dark" data-tour>Show me round</button><button class="h-dark" data-sound aria-pressed="false">Sound</button><a class="h-red" target="_blank" rel="noopener">Send your floor plan</a><button class="h-dark h-leave">Back to page</button></div>
 <p class="h-small">Artist's impression, not a project for sale. Plan: Swiss Dwellings, Archilyse AG, CC BY 4.0, adapted.</p></div><div class="h-load"></div>`;
 const $=q=>el.querySelector(q),cv=$('canvas'),hint=$('.h-hint'),room=$('.h-room'),sw=$('.h-switch'),come=$('.h-come');el.querySelectorAll('a').forEach(a=>a.href=plan);
 const say=(h,ms)=>{hint.innerHTML=h;clearTimeout(say.t);if(ms)say.t=setTimeout(()=>hint.innerHTML='',ms)},help=touch?'Use the circle to walk. Drag to look. Tap the floor to go there.':'<kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> or arrow keys to walk. Drag to look, or click the floor to go there.';
 let E;try{E=await house(cv,{base,onProgress:n=>$('.h-load').style.transform=`scaleX(${n/7})`})}catch(e){console.error(e);come.remove();say('This phone or browser cannot open the walk-through. Send us your plan and we will show you.');return null}
 const v=E.v,R=E.meta.rooms,O=E.meta.openings;let mode='idle',build=null,path=null,vel=[0,0],ty=v.yaw,tp=v.pitch,spin=0,dead=false,here='',bob=0,tour=null,keys=new Set(),stick=[0,0],drag=null,t0=performance.now();
 const world=()=>v.rise>=TOP*.5?'h':'p';
 // little plan, drawn from the same numbers as the house
 const x0=-7.6,y1=.3,svg=(x,y)=>[(x-x0).toFixed(2),(y1-y).toFixed(2)];$('.h-map').innerHTML=`<svg viewBox="-.1 -.1 14.1 8.2" role="group" aria-label="Go to a room">${Object.entries(R).map(([n,r])=>{const[x,y]=svg(r[0],r[3]);return`<rect class="r ${SPOT[n]?'':'off'}" x="${x}" y="${y}" width="${(r[1]-r[0]).toFixed(2)}" height="${(r[3]-r[2]).toFixed(2)}" ${SPOT[n]?`data-r="${n}" tabindex="0" role="button" aria-label="${NAME[n]||n}"`:''}/>`}).join('')}<path id="me" d="M0 -.62L.42 .42L0 .2L-.42 .42Z"/></svg>`;
 const me=$('#me');
 // ---- sound, made on the spot, off until asked for
 let ac=null,noiseB,cr;const A={on(){ac=ac||new AudioContext();ac.resume();if(!noiseB){noiseB=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}if(!cr){cr=ac.createGain();cr.gain.value=0;cr.connect(ac.destination);for(const[f,r]of[[4300,17],[4720,13.5]]){const o=ac.createOscillator(),g=ac.createGain(),l=ac.createOscillator(),lg=ac.createGain();o.frequency.value=f;l.frequency.value=r;l.type='square';lg.gain.value=.5;g.gain.value=0;l.connect(lg).connect(g.gain);o.connect(g).connect(cr);o.start();l.start()}}},
  hit(f,q,vol,len){if(!ac||!A.live)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;s.buffer=noiseB;b.type='bandpass';b.frequency.value=f*(.9+Math.random()*.2);b.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0004,t+len);s.connect(b).connect(g).connect(ac.destination);s.start(t,Math.random());s.stop(t+len)},live:false};
 const outside=()=>!Object.values(R).some(r=>v.x>r[0]-.15&&v.x<r[1]+.15&&v.y>r[2]-.15&&v.y<r[3]+.15);
 function rise(to,done){if((to&&v.rise>=TOP)||(!to&&v.rise<=0)){done?.();return}build={from:v.rise,to:to?TOP:0,t:0,len:calm?.01:to?5.2:2.4,done};sw.dataset.on=to?'built':'plan';A.hit(70,.7,.55,to?4.6:2)}
 function unstick(){if(!E.blocked(v.x,v.y,world()))return;for(let r=.05;r<3;r+=.05)for(let a=0;a<6.28;a+=.3){const x=v.x+Math.cos(a)*r,y=v.y+Math.sin(a)*r;if(!E.blocked(x,y,world())){v.x=x;v.y=y;return}}}
 function go(to,yaw,speed=1.9,done){const p=E.route([v.x,v.y],to,world());if(!p){done?.();return false}path={p,yaw,speed,done};return true}
 const stopAuto=()=>{path=null;tour=null;$('[data-tour]').textContent='Show me round'};
 function enter(auto){if(el.classList.contains('in'))return;E.prefetch();el.classList.remove('start');el.classList.add('in');if(embed)document.documentElement.style.overflow='hidden';say(auto?'':help,7000);mode='drop';drop={t:0,from:{...v},to:auto?[-1.6,-13.4]:START,len:calm?.01:auto?3.4:1.6,auto}}
 let drop=null;
 come.onclick=()=>{enter(true);E.settle(['h-start','h-front'],3500).then(()=>mode!=='idle'&&!build&&v.rise===0&&rise(true))};
 const visit=n=>{tour=null;const f=()=>{const s=SPOT[n];go(s,W(s[2]),2.3)};if(v.rise<TOP)rise(true,f);else f()};
 $('.h-map').addEventListener('click',e=>{const n=e.target.dataset?.r;if(n)visit(n)});$('.h-map').addEventListener('keydown',e=>{const n=e.target.dataset?.r;if(n&&(e.key==='Enter'||e.key===' ')){e.preventDefault();visit(n)}});
 sw.children[0].onclick=()=>{stopAuto();rise(false,unstick)};sw.children[1].onclick=()=>{stopAuto();rise(true,unstick)};
 $('[data-tour]').onclick=e=>{if(tour){stopAuto();return}e.target.textContent='Stop';const L=['Hall','Living','Bedroom 1','Balcony','Kitchen','Bedroom 2','Bath 2'];let i=0;const next=()=>{if(!tour)return;if(i>=L.length){stopAuto();say(help,6000);return}const s=SPOT[L[i++]];go(s,W(s[2]),1.5,()=>{tour&&(tour.wait=2.6,tour.next=next)})};tour={wait:0,next};v.rise<TOP?rise(true,()=>{unstick();next()}):next()};
 $('[data-sound]').onclick=e=>{A.live=!A.live;if(A.live)A.on();else if(cr)cr.gain.value=0;e.target.setAttribute('aria-pressed',A.live);e.target.textContent=A.live?'Sound on':'Sound'};
 $('.h-leave').onclick=()=>{stopAuto();build=null;keys.clear();el.classList.remove('in');el.classList.add('start');document.documentElement.style.overflow='';Object.assign(v,{x:-.6,y:-20.6,z:5.3,yaw:0,pitch:-.33,rise:0});ty=0;tp=-.33;vel=[0,0];mode='idle';step.asked=false;here='';room.firstElementChild.textContent='';sw.dataset.on='plan';come.focus({preventScroll:true})};
 // ---- keys
 const K={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',KeyD:'r',ArrowLeft:'tl',ArrowRight:'tr',KeyR:'up',KeyF:'dn',PageUp:'up',PageDown:'dn'};
 const kd=e=>{if(e.metaKey||e.ctrlKey||e.altKey||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;const k=K[e.code];if(!k)return;if(!el.classList.contains('in')){if(embed)return;enter(false)}e.preventDefault();if('fblr'.includes(k)&&(path||tour))stopAuto();keys.add(k)},ku=e=>keys.delete(K[e.code]),clr=()=>keys.clear();
 addEventListener('keydown',kd);addEventListener('keyup',ku);addEventListener('blur',clr);
 // ---- look: drag. walk: tap the floor
 cv.addEventListener('pointerdown',e=>{if(drag)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,t:performance.now()};cv.setPointerCapture(e.pointerId);spin=0});
 cv.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const k=1.75/cv.clientHeight*(touch?1.25:1),dx=(e.clientX-drag.x)*k;ty-=dx;tp=Math.max(-1.25,Math.min(1.25,tp+(e.clientY-drag.y)*k));spin=-dx*28;drag.x=e.clientX;drag.y=e.clientY;if(path)path.free=true});
 const up=e=>{if(!drag||e.pointerId!==drag.id)return;const q=drag;drag=null;if(e.type==='pointerup'&&Math.hypot(e.clientX-q.sx,e.clientY-q.sy)<7&&performance.now()-q.t<400){if(!el.classList.contains('in')){come.click();return}const b=cv.getBoundingClientRect(),g=E.ground((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height);if(g&&Math.hypot(g[0]-v.x,g[1]-v.y)<16&&mode==='walk'){tour=null;const d=$('.h-dot');d.style.left=e.clientX-b.left+'px';d.style.top=e.clientY-b.top+'px';d.classList.remove('go');void d.offsetWidth;d.classList.add('go');go(g,null,2)}}};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 const st=$('.h-stick'),sk=st.firstElementChild;let sid=null;const sm=e=>{if(e.pointerId!==sid)return;const b=st.getBoundingClientRect();let x=(e.clientX-b.left)/b.width*2-1,y=(e.clientY-b.top)/b.height*2-1;const l=Math.max(1,Math.hypot(x,y));x/=l;y/=l;stick=[x,-y];sk.style.transform=`translate(${x*40}px,${y*40}px)`};st.addEventListener('pointerdown',e=>{sid=e.pointerId;st.setPointerCapture(sid);stopAuto();sm(e)});st.addEventListener('pointermove',sm);for(const n of['pointerup','pointercancel'])st.addEventListener(n,e=>{if(e.pointerId===sid){sid=null;stick=[0,0];sk.style.transform=''}});
 function step(dt,now){
  if(build){build.t=Math.min(1,build.t+dt/build.len);const k=build.to?1-(1-build.t)**1.7:ease(build.t);v.rise=build.from+(build.to-build.from)*k;if(build.t>=1){v.rise=build.to;const d=build.done;build=null;unstick();d?.()}}
  v.fov=null;if(mode==='idle'||mode==='drop'){const as=cv.clientWidth/cv.clientHeight,f=as<1?1.32:1.06,w=Math.min(2,Math.max(f,2*Math.atan(.71/as)));v.fov=mode==='idle'?w:w+(f-w)*ease(drop.t)}
  if(mode==='idle'){v.yaw=ty=calm?0:Math.sin((now-t0)/5200)*.05;v.pitch=tp=-.33;v.x=-.6+(calm?0:Math.sin((now-t0)/6100)*.35);return}
  if(mode==='drop'){drop.t=Math.min(1,drop.t+dt/drop.len);const k=ease(drop.t),q=drop.from;v.x=q.x+(drop.to[0]-q.x)*k;v.y=q.y+(drop.to[1]-q.y)*k;v.z=q.z+(1.55-q.z)*k;v.pitch=tp=q.pitch+(-.02-q.pitch)*k;v.yaw=ty=q.yaw*(1-k);if(drop.t>=1){mode='walk';if(drop.auto)go([-2.2,-7.2],0,2.1,()=>go(SPOT.Hall,W(SPOT.Hall[2]),1.6,()=>say(help,7000)))}return}
  let mx=(keys.has('r')?1:0)-(keys.has('l')?1:0)+stick[0],my=(keys.has('f')?1:0)-(keys.has('b')?1:0)+stick[1];const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l}
  ty+=((keys.has('tr')?1:0)-(keys.has('tl')?1:0))*1.9*dt;tp=Math.max(-1.25,Math.min(1.25,tp+((keys.has('up')?1:0)-(keys.has('dn')?1:0))*1.3*dt));
  if(!drag&&!path){ty+=spin*dt;spin*=Math.exp(-dt*5)}
  late=v.clear<.6&&(path||l>.05)?late+dt:Math.max(0,late-dt*3);const go_=late>2.5?1:v.clear;let sp=2.1*(.25+.75*go_),tx=(Math.cos(v.yaw)*mx+Math.sin(v.yaw)*my)*sp,tyv=(-Math.sin(v.yaw)*mx+Math.cos(v.yaw)*my)*sp;
  if(path){const g=path.p[0],dx=g?g[0]-v.x:0,dy=g?g[1]-v.y:0,d=Math.hypot(dx,dy);if(!g||d<(path.p.length>1?.16:.07)){path.p.shift();if(!path.p.length){const q=path;path=null;if(q.yaw!=null&&!q.free)turn={to:q.yaw};q.done?.()}}else{const last=path.p.length===1?Math.min(1,.25+d*1.1):1,s=path.speed*last*(.12+.88*go_);tx=dx/d*s;tyv=dy/d*s;if(!path.free&&d>.1)ty+=near(ty,Math.atan2(dx,dy))*(1-Math.exp(-dt*2.6));if(!path.free)tp+=(-.04-tp)*(1-Math.exp(-dt*2))}}
  else if(turn){if(drag||keys.size||l>.05)turn=null;else{const d=near(ty,turn.to);ty+=d*(1-Math.exp(-dt*2.4));if(Math.abs(d)<.01)turn=null}}
  if(tour&&tour.wait>0&&!path){tour.wait-=dt;if(tour.wait<=0)tour.next()}
  const kv=1-Math.exp(-dt*(path?14:9));vel[0]+=(tx-vel[0])*kv;vel[1]+=(tyv-vel[1])*kv;const w=world(),nx=v.x+vel[0]*dt,ny=v.y+vel[1]*dt;let moved=0;
  if(!E.blocked(nx,v.y,w)){moved+=Math.abs(nx-v.x);v.x=nx}else vel[0]=0;if(!E.blocked(v.x,ny,w)){moved+=Math.abs(ny-v.y);v.y=ny}else vel[1]=0;
  const b0=Math.floor(bob);bob+=moved*1.45;if(Math.floor(bob)>b0)outside()||w==='p'?A.hit(900,.8,.16,.13):A.hit(1900,1.6,.09,.07);
  v.z+=((calm?1.55:1.55+Math.sin(bob*Math.PI*2)*.011*Math.min(1,Math.hypot(...vel)))-v.z)*(1-Math.exp(-dt*12));
  const s=1-Math.exp(-dt*18);v.yaw+=(ty-v.yaw)*s;v.pitch+=(tp-v.pitch)*s;
  // step over the chalk where the front door will be and the house answers
  if(!build&&v.rise===0&&w==='p'&&!step.asked&&v.x>-7.4&&v.x<6.2&&v.y>-8.6&&v.y<.2){step.asked=true;rise(true)}
 }
 let turn=null,last=0,raf=0,late=0;
 function label(){let n='Outside',r=null;if(v.rise>TOP*.6||mode==='walk')for(const[k,q]of Object.entries(R))if(v.x>=q[0]-.1&&v.x<=q[1]+.1&&v.y>=q[2]-.1&&v.y<=q[3]+.1){n=k;r=q;break}const id=n+(v.rise>=TOP);if(id!==here&&el.classList.contains('in')){const same=here.replace(/true|false/,'')===n;here=id;room.firstElementChild.textContent=NAME[n]||n;room.lastElementChild.textContent=r?`${(r[1]-r[0]).toFixed(2)} × ${(r[3]-r[2]).toFixed(2)} m, as drawn`:'MAD.Co Studio, Mangaluru';if(!same){room.classList.remove('swap');void room.offsetWidth;room.classList.add('swap')}el.querySelectorAll('.r').forEach(e=>e.classList.toggle('on',e.dataset.r===n))}
  const[x,y]=svg(v.x,v.y);me.setAttribute('transform',`translate(${Math.max(0,Math.min(13.9,x))} ${Math.max(0,Math.min(8,y))}) rotate(${(v.yaw*180/Math.PI).toFixed(1)})`)}
 const frame=now=>{if(dead)return;raf=requestAnimationFrame(frame);if(!seen){last=0;return}const dt=Math.min(.05,(now-last)/1000||.016);last=now;step(dt,now);if(cr&&A.live)cr.gain.value+=((outside()?.016:.003)-cr.gain.value)*.05;E.draw(now,dt);label()};
 let seen=true;new IntersectionObserver(([e])=>seen=e.isIntersecting).observe(el);
 raf=requestAnimationFrame(frame);el.classList.add('ready');come.disabled=false;say(touch||embed?'':'or walk in yourself with <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd>');
 return{E,v,step,go,visit,rise,enter,get mode(){return mode},stop(){dead=true;cancelAnimationFrame(raf);E.stop();removeEventListener('keydown',kd);removeEventListener('keyup',ku);removeEventListener('blur',clr)}}
}
