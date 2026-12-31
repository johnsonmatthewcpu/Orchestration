'use strict';
/* Glimmerwild engine. Sections: helpers, art, state, sound, input, interface, world, battle, menus, start. */

/* ---------- helpers ---------- */
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k); // Object.hasOwn needs iOS 15.4
const $=id=>document.getElementById(id), cv=$('cv'), g=cv.getContext('2d'), ui=$('ui'), screenEl=$('screen');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const rnd=n=>Math.random()*n, ri=(a,b)=>a+Math.floor(rnd(b-a+1)), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), pick=a=>a[ri(0,a.length-1)];
let FAST=1; // divides every wait; raise it to speed the game up
const wait=ms=>new Promise(r=>setTimeout(r,ms/FAST));
const tween=(ms,fn)=>new Promise(r=>{const t0=performance.now();ms/=FAST;const f=t=>{const k=clamp((t-t0)/ms,0,1);fn(k);k<1?requestAnimationFrame(f):r()};requestAnimationFrame(f)});
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rgb=h=>{h=h.slice(1);if(h.length===3)h=[...h].map(c=>c+c).join('');return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16))};
const tint=([r,gg,b],k)=>k>0?[r+(255-r)*k,gg+(250-gg)*k,b+(225-b)*k]:[r*(1+k)+20*-k,gg*(1+k),b*(1+k)+30*-k];
const noise=(x,y,s=0)=>{const n=Math.sin(x*127.1+y*311.7+s*74.7)*43758.5453;return n-Math.floor(n)};
let W=208,H=240;

/* ---------- art ---------- */
const sprites={};
function sprite(id,size){ // turns a creature's shapes into a shaded, outlined pixel sprite
  const key=id+size; if(sprites[key])return sprites[key];
  const c=mk(size,size),x=c.getContext('2d'),im=x.createImageData(size,size),D=im.data,k=48/size;
  const on=new Uint8Array(size*size),put=(px,py,col)=>{if(px<0||py<0||px>=size||py>=size)return;const i=py*size+px;on[i]=1;D.set([col[0],col[1],col[2],255],i*4)};
  const each=fn=>{for(let py=0;py<size;py++)for(let px=0;px<size;px++)fn(px,py,(px+.5)*k,(py+.5)*k)};
  for(const s of DEX[id].a){
    if(s.eye){const r=s.eye;each((px,py,u,v)=>{const dx=(u-s.x)/r,dy=(v-s.y)/(r*1.15);if(dx*dx+dy*dy<1){const h=(u-s.x+r*.35)**2+(v-s.y+r*.45)**2<(r*.38)**2;put(px,py,h?[255,255,255]:[38,22,44])}});continue}
    const base=rgb(s.c);
    if(s.pts){const p=s.pts;let y0=99,y1=-9,x0=99,x1=-9;for(let i=0;i<p.length;i+=2){x0=Math.min(x0,p[i]);x1=Math.max(x1,p[i]);y0=Math.min(y0,p[i+1]);y1=Math.max(y1,p[i+1])}
      const inside=(u,v)=>{let r=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>v)!==(p[j+1]>v)&&u<(p[j]-p[i])*(v-p[i+1])/(p[j+1]-p[i+1])+p[i])r=!r;return r};
      each((px,py,u,v)=>{if(!inside(u,v))return;const l=(v-y0)/(y1-y0||1)+(u-x0)/(x1-x0||1)*.5,edge=!inside(u+k,v)||!inside(u,v+k);put(px,py,tint(base,edge?-.32:l<.45?.16:l>1.05?-.16:0))})}
    else{const co=Math.cos(s.r),si=Math.sin(s.r);each((px,py,u,v)=>{const a=u-s.x,b=v-s.y,dx=(a*co+b*si)/s.rx,dy=(-a*si+b*co)/s.ry,d=dx*dx+dy*dy;if(d>=1)return;const l=a/s.rx*.55+b/s.ry*.85,big=s.rx*s.ry>12;put(px,py,tint(base,!big?0:l>.72?-.3:l>.38?-.15:l<-.5?.24:0))})}
  }
  for(let py=0;py<size;py++)for(let px=0;px<size;px++){const i=py*size+px;if(!on[i]&&((px&&on[i-1])||(px<size-1&&on[i+1])||(py&&on[i-size])||(py<size-1&&on[i+size])))D.set([42,27,46,255],i*4)}
  x.putImageData(im,0,0);return sprites[key]=c;
}
const icons={};const icon=id=>icons[id]||(icons[id]=sprite(id,48).toDataURL());

const tiles={};
function tile(ch,v){ // 16x16 ground tiles, drawn once per variant
  const key=ch+v;if(tiles[key])return tiles[key];
  const c=mk(16,16),x=c.getContext('2d'),R=(col,a,b,w,h)=>{x.fillStyle=col;x.fillRect(a,b,w,h)},dots=(col,n,s,w=1,h=1)=>{for(let i=0;i<n;i++)R(col,Math.floor(noise(i,v,s)*15),Math.floor(noise(v,i,s+9)*15),w,h)};
  const grass=()=>{R('#6fae5c',0,0,16,16);dots('#82bf68',5,1,2,1);dots('#5c9a50',5,2,1,2)};
  if('.,FD#:'.includes(ch)||/[RH]/.test(ch))grass();
  if(ch===','){for(const[a,b,q]of[[3,4,'#f7d35c'],[10,9,'#f3f0e0'],[6,12,'#f08a78']]){R(q,a,b-1,1,3);R(q,a-1,b,3,1);R('#fff',a,b,1,1)}}
  if(ch===':'){R('#4b8f4c',0,0,16,16);for(let i=0;i<4;i++)for(let j=0;j<2;j++){const a=i*4+(j?2:0),b=j*8+1;R('#3a7843',a,b+3,3,5);R('#79bd5f',a,b,1,6);R('#64a955',a+2,b+1,1,6)}}
  if(ch==='='){R('#dcbf8c',0,0,16,16);dots('#cbab76',6,3,2,1);dots('#ebd3a4',5,4,2,1)}
  if(ch==='S'){R('#ecd6a0',0,0,16,16);dots('#d9bd82',5,5);dots('#f7e8c0',5,6)}
  if(ch==='~'){R('#3a86c4',0,0,16,16);const o=v%4*4;R('#6db4e0',o%16,4,5,1);R('#6db4e0',(o+9)%16,11,4,1);R('#2f74b0',(o+5)%16,7,5,1)}
  if(ch==='B'){R('#a9784c',0,0,16,16);for(let i=0;i<4;i++){R('#7d5433',0,i*4+3,16,1);R('#c0905e',0,i*4,16,1)}}
  if(ch==='_'){R('#8b7a86',0,0,16,16);dots('#7b6b78',6,7,2,1);dots('#9a8a94',5,8,2,1)}
  if(ch==='r'){R('#5d4e62',0,0,16,16);R('#8a788c',1,1,13,8);R('#a390a2',2,1,9,2);R('#6d5c72',1,9,14,5);R('#4a3c50',0,14,16,2);R('#4a3c50',5+v%5,5,1,6);dots('#a390a2',3,9)}
  if(ch==='R'){for(let j=0;j<4;j++){R(j%2?'#c4523a':'#d3634a',0,j*4,16,4);for(let i=0;i<3;i++)R('#9c3a2a',i*6+(j%2?3:0),j*4,1,4);R('#9c3a2a',0,j*4+3,16,1)}}
  if(ch==='H'||ch==='D'){R('#f0dcb4',0,0,16,16);R('#8a5a3b',0,0,16,2);R('#8a5a3b',0,14,16,2);R('#8a5a3b',0,0,1,16);if(ch==='H'){R('#8a5a3b',4,4,8,8);R('#ffd978',5,5,6,6);R('#8a5a3b',8,5,1,6);R('#8a5a3b',5,8,6,1)}else{R('#6b3b2a',3,3,10,13);R('#8a5238',4,4,8,12);R('#ffd978',10,10,1,2)}}
  return tiles[key]=c;
}
let treeArt;
function tree(){if(treeArt)return treeArt;const c=mk(20,28),x=c.getContext('2d');const B=(col,a,b,r)=>{x.fillStyle=col;for(let j=-r;j<=r;j++){const w=Math.floor(Math.sqrt(r*r-j*j));x.fillRect(a-w,b+j,w*2+1,1)}};
  x.fillStyle='#5b3a30';x.fillRect(8,20,5,7);x.fillStyle='#7a5040';x.fillRect(8,20,2,7);
  B('#1f4a3c',10,14,9);B('#2c6448',10,12,8);B('#1f4a3c',10,7,7);B('#2c6448',10,6,6);B('#3f8255',8,4,3);B('#3f8255',6,12,3);return treeArt=c}
function person(x0,y0,l,dir,step){ // 16x20 villager drawn from rectangles
  const R=(c,a,b,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x0)+a,Math.round(y0)+b,w,h)},o='#2a1b2e',dk=`rgb(${tint(rgb(l.shirt),-.3).map(Math.round)})`;
  g.fillStyle='#0003';g.beginPath();g.ellipse(x0+8,y0+19,6,2,0,0,7);g.fill();
  const a=step===1?1:0,b=step===2?1:0;
  R(o,4,14,4,5-a);R(o,8,14,4,5-b);R('#4a3a5c',5,14,2,4-a);R('#4a3a5c',9,14,2,4-b);
  R(o,2,8,12,7);R(l.shirt,3,9,10,5);R(dk,3,12,10,2);
  if(l.scarf){R(l.scarf,4,9,8,2)}
  R(l.skin,2,12+a,2,2);R(l.skin,12,12+b,2,2);
  R(o,2,0,12,10);R(l.skin,3,3,10,6);R(l.hair,3,1,10,3);
  if(dir==='up')R(l.hair,3,1,10,7);
  else if(dir==='down'){R(l.hair,3,3,2,3);R(l.hair,11,3,2,3);R(o,5,5,1,2);R(o,10,5,1,2)}
  else{const L=dir==='left';R(l.hair,L?7:3,2,6,6);R(o,L?4:11,5,1,2)}
}
const HERO=()=>({hair:'#3a2433',shirt:'#f2b632',skin:'#d99a6c',scarf:'#d8482f'});
function lamp(x,y,s=1){const R=(c,a,b,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x+a*s),Math.round(y+b*s),Math.ceil(w*s),Math.ceil(h*s))};R('#2a1b2e',-4,-5,8,10);R('#ffe08a',-3,-3,6,6);R('#fff8dc',-1,-2,2,4);R('#d8482f',-3,-5,6,2);R('#d8482f',-3,3,6,2);R('#2a1b2e',-2,-7,4,2)}

/* ---------- state ---------- */
const SAVE='glimmerwild.save.1';
let S=null;
const need=l=>Math.floor(.8*l**3);
function maxhp(m){return Math.floor(DEX[m.sp].st[0]*2*m.lv/100)+m.lv+12}
const stat=(m,i)=>Math.floor(DEX[m.sp].st[i]*2*m.lv/100)+5;
function make(sp,lv){const m={sp,lv,xp:need(lv),mv:[],st:null,slp:0};for(const[l,id]of Object.entries(DEX[sp].mv))if(+l<=lv)m.mv.push({id,pp:MOVES[id].pp});m.mv=m.mv.slice(-4);m.hp=maxhp(m);return m}
const newGame=()=>({v:1,map:'fern',x:10,y:6,dir:'up',party:[],box:[],bag:{lantern:5,balm:3},money:300,flags:{},seen:{},caught:{},home:['fern',14,6],sound:true});
const heal=m=>{m.hp=maxhp(m);m.st=null;m.slp=0;m.mv.forEach(v=>v.pp=MOVES[v.id].pp)};
const alive=()=>S.party.filter(m=>m.hp>0);
function valid(d){ // rebuilds a save from known fields only, so a damaged or edited code can't break the game
  if(!d||d.v!==1||!MAPS[d.map]||!Array.isArray(d.party))return null;
  const n=(v,a,b)=>clamp(Math.floor(+v)||0,a,b),mon=m=>{if(!m||!has(DEX,m.sp))return null;const r=make(m.sp,n(m.lv,1,50));r.xp=n(m.xp,need(r.lv),need(r.lv+1)-1);const mv=(m.mv||[]).filter(v=>v&&has(MOVES,v.id)).slice(0,4).map(v=>({id:v.id,pp:n(v.pp,0,MOVES[v.id].pp)}));if(mv.length)r.mv=mv;r.hp=n(m.hp,0,maxhp(r));r.st=['burn','sleep','shock'].includes(m.st)?m.st:null;r.slp=n(m.slp,0,3);return r};
  const s=newGame(),keys=(o,ok)=>Object.fromEntries(Object.keys(o||{}).filter(ok).map(k=>[k,1])),spot=(m,x,y)=>MAPS[m]&&walkable(m,n(x,0,99),n(y,0,99));
  s.party=d.party.slice(0,6).map(mon).filter(Boolean);s.box=(d.box||[]).slice(0,200).map(mon).filter(Boolean);s.money=n(d.money,0,999999);
  s.bag={};for(const k in ITEMS)if(d.bag?.[k])s.bag[k]=n(d.bag[k],0,99);
  s.flags=keys(d.flags,()=>true);s.seen=keys(d.seen,k=>has(DEX,k));s.caught=keys(d.caught,k=>has(DEX,k));s.sound=d.sound!==false;
  if(Array.isArray(d.home)&&spot(...d.home))s.home=[d.home[0],n(d.home[1],0,99),n(d.home[2],0,99)];
  if(spot(d.map,d.x,d.y)){s.map=d.map;s.x=n(d.x,0,99);s.y=n(d.y,0,99)}else[s.map,s.x,s.y]=s.home;
  s.dir=['up','down','left','right'].includes(d.dir)?d.dir:'down';if(s.party.length&&!s.party.some(m=>m.hp>0))s.party.forEach(heal);return s}
const save=()=>{try{localStorage.setItem(SAVE,JSON.stringify(S));return true}catch{return false}};
const load=()=>{try{return valid(JSON.parse(localStorage.getItem(SAVE)))}catch{return null}};
const goal=()=>!S.party.length?'Talk to Elder Orla by the big tree in Fernhollow.':!S.flags.sigil1?'Head east to Siltmere and beat Warden Maren on the pier.':!S.flags.sigil2?'Go north into Cinder Hollow and beat Warden Brann.':!S.flags.champ?'Climb Lantern Peak and outshine Keeper Sol.':!S.flags.legend?'Something golden waits at the very top of the Peak.':`Complete the Glimmerdex: ${Object.keys(S.caught).length} of ${Object.keys(DEX).length}.`;

/* ---------- sound ---------- */
let ac,music,song='',beat=0,nextT=0;
const SONGS={ // semitones from A3, - is a rest; second row is the bass
  town:[260,'7 - 11 - 14 - 11 - 9 - 7 - 4 - - - 5 - 9 - 12 - 9 - 7 - 4 - 2 - - -','-17 - - - -10 - - - -12 - - - -5 - - -'],
  wild:[190,'2 - 5 9 - 7 5 - 4 - 0 4 - 7 - - 2 - 5 9 - 12 9 - 7 5 4 - 2 - - -','-10 - -10 - -3 - - - -12 - -12 - -5 - - -'],
  cave:[300,'0 - - 3 - - 7 - 6 - - 3 - - - - 0 - - 3 - - 8 - 7 - - - - - - -','-12 - - - - - - - -13 - - - - - - -'],
  battle:[125,'9 12 9 16 - 12 14 - 9 12 9 17 - 16 12 - 7 11 7 14 - 11 12 - 7 11 14 16 14 11 7 -','-12 - 0 - -12 - 0 - -14 - -2 - -14 - -2 -'],
};
function note(f,t,d,v=.05,type='square',to){const o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d)}
function wake(){try{ac??=new(window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume();music??=setInterval(tick,60)}catch{}}
const ST=n=>220*2**(n/12);
function tick(){if(!S?.sound||!SONGS[song]||ac.state!=='running'||document.hidden){nextT=0;return}
  const[ms,a,b]=SONGS[song],A=a.split(' '),Bs=b.split(' ');if(nextT<ac.currentTime)nextT=ac.currentTime+.05;
  while(nextT<ac.currentTime+.2){const p=A[beat%A.length],q=Bs[beat%Bs.length];if(p!=='-')note(ST(+p),nextT,ms/520,.022);if(q!=='-')note(ST(+q),nextT,ms/420,.05,'triangle');nextT+=ms/1000;beat++}}
const play=s=>{if(song!==s){song=s;beat=0}};
const SFX={ok:[520,.06,700],back:[420,.07,300],bump:[140,.08,90],hit:[260,.16,60],big:[420,.26,50],weak:[170,.12,90],heal:[440,.35,990],throw:[300,.3,800],shake:[240,.09,190],catch:[520,.5,1320],level:[660,.4,1320],faint:[330,.55,60],alert:[880,.2,990]};
function sfx(n){if(!ac||!S?.sound||ac.state!=='running')return;const[f,d,to]=SFX[n];note(f,ac.currentTime,d,.07,n==='hit'||n==='big'?'sawtooth':'square',to)}

/* ---------- input ---------- */
const held=new Set(),layers=[]; // the top layer receives key presses
const KEYS={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Enter:'a',Space:'a',KeyZ:'a',KeyE:'a',KeyX:'b',Escape:'b',Backspace:'b',ShiftLeft:'b',ShiftRight:'b',KeyM:'m'};
function press(k){wake();held.add(k);const t=layers[layers.length-1];if(t)t(k);else if(!busy)worldKey(k)}
const release=k=>held.delete(k);
addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA'||e.metaKey||e.ctrlKey)return;const k=KEYS[e.code];if(!k)return;e.preventDefault();if(e.repeat&&!(layers.length&&/up|down|left|right/.test(k)))return;press(k)});
addEventListener('keyup',e=>{const k=KEYS[e.code];if(k)release(k)});
addEventListener('blur',()=>held.clear());
document.addEventListener('visibilitychange',()=>{held.clear();if(document.hidden&&S?.party.length)save()});
document.addEventListener('contextmenu',e=>{if(e.target.tagName!=='TEXTAREA')e.preventDefault()});
document.addEventListener('gesturestart',e=>e.preventDefault());
document.addEventListener('dblclick',e=>e.preventDefault());
{ const pad=$('dpad');let cur=null,id=null;
  const set=d=>{if(d===cur)return;if(cur){release(cur);pad.querySelector('.'+cur[0]).classList.remove('on')}cur=d;if(d){pad.querySelector('.'+d[0]).classList.add('on');press(d)}};
  const read=e=>{const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;if(Math.hypot(x,y)<12)return;set(Math.abs(x)>Math.abs(y)?x<0?'left':'right':y<0?'up':'down')};
  pad.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;try{pad.setPointerCapture(id)}catch{}read(e)});
  pad.addEventListener('pointermove',e=>{if(e.pointerId===id)read(e)});
  for(const n of['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(n,e=>{if(e.pointerId===id){id=null;set(null)}});
  for(const[b,k]of[['bA','a'],['bB','b'],['bM','m']]){const el=$(b);el.addEventListener('pointerdown',e=>{e.preventDefault();el.classList.add('on');press(k)});for(const n of['pointerup','pointercancel','pointerleave'])el.addEventListener(n,()=>{el.classList.remove('on');release(k)})}
  addEventListener('pointerup',wake);addEventListener('touchend',wake); // iOS only unlocks sound when a touch ends
}

/* ---------- interface ---------- */
const el=(cls,html='')=>{const d=document.createElement('div');d.className=cls;d.innerHTML=html;ui.append(d);return d};
const tag=t=>`<span class="tag" style="--c:${TYPES[t]}">${t}</span>`;
function bar(m){const p=Math.ceil(m.hp/maxhp(m)*100);return`<div class="bar"><i class="${p<=20?'low':p<=50?'mid':''}" style="width:${p}%"></i></div>`}
let boxEl=null;
const closeBox=()=>{boxEl?.remove();boxEl=null};
function say(text,{who='',auto=false,keep=false}={}){ // types text into the message box; auto moves on by itself
  return new Promise(res=>{
    boxEl??=el('box');const box=boxEl;box.className='box';box.innerHTML=(who?`<b>${who}</b>`:'')+'<span></span>';const sp=box.lastChild;let i=0,done=false,timer;
    const end=()=>{clearInterval(iv);clearTimeout(timer);layers.splice(layers.indexOf(key),1);box.onclick=null;if(!keep)closeBox();res()};
    const full=()=>{sp.textContent=text;done=true;clearInterval(iv);if(auto)timer=setTimeout(end,850/FAST);else box.classList.add('ready')};
    const iv=setInterval(()=>{i+=2;i>=text.length?full():sp.textContent=text.slice(0,i)},24/FAST);
    const key=k=>{if(k!=='a'&&k!=='b')return;if(!done)full();else end()};
    layers.push(key);box.onclick=()=>key('a');
  });
}
const talk=async(lines,who)=>{for(let i=0;i<lines.length;i++)await say(lines[i],{who,keep:i<lines.length-1})};
/* items: [{label|html, off, color}]. Resolves with the index, or -1 when cancelled. */
function menu(items,{cls='menu',cols=1,cancel=true,start=0,title,side='',top='',back='Back'}={}){
  return new Promise(res=>{
    const isFull=cls==='full',root=el(cls),list=isFull?document.createElement('div'):root;let sel=clamp(start,0,items.length-1);
    if(isFull){root.innerHTML=(title?`<h2>${title}<span>${side}</span></h2>`:'')+(top?`<div class="top">${top}</div>`:'');list.className='list';const sc=document.createElement('div');sc.className='scroll';if(top)sc.append(root.querySelector('.top'));sc.append(list);root.append(sc)}
    const bs=items.map((it,i)=>{const b=document.createElement('button');b.innerHTML=it.html??it.label;if(it.off)b.disabled=true;if(it.color)b.style.setProperty('--c',it.color);b.onclick=()=>{sel=i;finish(i)};list.append(b);return b});
    if(cancel&&back){const b=document.createElement('button');b.className='back';b.textContent=back;b.onclick=()=>finish(-1);root.append(b)}
    const show=()=>bs.forEach((b,i)=>{b.classList.toggle('sel',i===sel);if(i===sel&&isFull)b.scrollIntoView({block:'nearest'})});
    const finish=i=>{if(i>=0&&items[i].off){sfx('bump');return}sfx(i<0?'back':'ok');layers.splice(layers.indexOf(key),1);root.remove();res(i)};
    const key=k=>{const n=items.length;if(k==='a')return n?finish(sel):cancel&&finish(-1);if(k==='b')return cancel&&finish(-1);if(k==='m'||!n)return;
      const d=k==='up'?-cols:k==='down'?cols:cols>1?k==='left'?-1:1:0;const t=cols>1?sel+d:(sel+d+n)%n;if(t>=0&&t<n)sel=t;show()};
    layers.push(key);show();
  });
}
const ask=async(q,opts=['Yes','No'])=>{await say(q,{keep:true,auto:true});const r=await menu(opts.map(label=>({label})),{back:''});closeBox();return r};
const monRow=m=>`<img src="${icon(m.sp)}" alt=""><span class="g">${DEX[m.sp].n} <small style="display:inline">Lv ${m.lv}${m.st?' · '+m.st:''}</small>${bar(m)}<small>${m.hp?`${m.hp} / ${maxhp(m)} HP`:'Fainted'}</small></span>`;

/* ---------- world ---------- */
let busy=true,mode='title',mv=null,fade=0,wipe=0,clock=0,bang=null,stepN=0;
const tileAt=(map,x,y)=>MAPS[map].rows[y]?.[x]??'#';
const entAt=(map,x,y)=>{const c=tileAt(map,x,y),e=MAPS[map].ents[c];if(!e)return null;if(e.hideIf&&S?.flags[e.hideIf]||e.item&&S?.flags[`i.${map}.${c}`])return null;return{...e,key:c,x,y}};
function walkable(map,x,y){const c=tileAt(map,x,y);if(MAPS[map].ents[c]){const e=entAt(map,x,y);return!e||!!e.exit}return'.,:=_SB'.includes(c)}
const DIRS={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},OPP={up:'down',down:'up',left:'right',right:'left'};
function findEnt(map,key){const r=MAPS[map].rows;for(let y=0;y<r.length;y++){const x=r[y].indexOf(key);if(x>=0)return[x,y]}}
const allEnts=map=>Object.keys(MAPS[map].ents).map(k=>{const[x,y]=findEnt(map,k);return entAt(map,x,y)}).filter(Boolean);
const facing={}; // people turn towards you while talking

function worldKey(k){
  if(k==='m'){run(pauseMenu);return}
  if(k==='a'&&!mv){const[dx,dy]=DIRS[S.dir],x=S.x+dx,y=S.y+dy,e=entAt(S.map,x,y),c=tileAt(S.map,x,y);
    if(e&&!e.exit)run(()=>interact(e));else if(c==='F')run(hearth);else if(c==='D')run(()=>say(pick(['Someone waves from the window. They look busy.','It smells like soup in there. Not your soup.','Locked, but politely.'])));else if(c==='~')run(()=>say('The water holds the last of the light.'))}
}
async function run(fn){if(busy)return;busy=true;try{await fn()}finally{closeBox();busy=false;if(S.party.length)save()}}
function tryStep(){
  const d=['up','down','left','right'].filter(k=>held.has(k)).pop();if(!d)return;S.dir=d;const[dx,dy]=DIRS[d],x=S.x+dx,y=S.y+dy,e=entAt(S.map,x,y);
  if(e?.exit&&e.need&&!S.flags[e.need]){held.clear();run(()=>say(e.no));return}
  if(!walkable(S.map,x,y))return;
  mv={x0:S.x,y0:S.y,t:0,ms:held.has('b')?115:190};S.x=x;S.y=y;stepN++;
}
async function arrive(){
  const e=entAt(S.map,S.x,S.y);
  if(e?.exit){const[m,k]=e.exit.split('.');await run(async()=>{await tween(220,t=>fade=t);const[x,y]=findEnt(m,k),r=MAPS[m].rows;S.map=m;
    const d=x===0?'right':x===r[0].length-1?'left':y===0?'down':'up';S.dir=d;S.x=x+DIRS[d][0];S.y=y+DIRS[d][1];enter();await tween(220,t=>fade=1-t)});return}
  for(const t of allEnts(S.map)){ // trainers challenge you when you cross their line of sight
    if(!t.team||t.boss||S.flags[`t.${S.map}.${t.key}`])continue;const[dx,dy]=DIRS[t.dir];
    for(let i=1;i<=4;i++){const x=t.x+dx*i,y=t.y+dy*i;if(x===S.x&&y===S.y){held.clear();await run(async()=>{bang=t;sfx('alert');await wait(550);bang=null;await fight(t)});return}if(!walkable(S.map,x,y))break}}
  const c=tileAt(S.map,S.x,S.y),w=MAPS[S.map].wild;
  if(w&&alive().length&&(c===':'&&Math.random()<.13||c==='_'&&Math.random()<.055)){let r=rnd(w.reduce((a,b)=>a+b[3],0)),k=w[0];for(const o of w){if((r-=o[3])<0){k=o;break}}held.clear();await run(()=>battle([make(k[0],ri(k[1],k[2]))]))}
}
function enter(){play({fern:'town',silt:'town',cave:'cave'}[S.map]||'wild');ui.querySelector('.banner')?.remove();const b=el('banner',MAPS[S.map].name);setTimeout(()=>b.remove(),2400)}
async function interact(e){
  const id=`${S.map}.${e.key}`;
  if(e.item){S.flags['i.'+id]=1;S.bag[e.item]=(S.bag[e.item]||0)+e.n;sfx('heal');return say(`You found ${e.n} × ${ITEMS[e.item].n}!`)}
  if(e.sign)return say(e.sign);
  facing[id]=OPP[S.dir];
  if(e.talk==='orla')await orla();else if(e.talk==='shop')await shop();else if(e.talk==='legend')await legend();
  else if(e.team){if(S.flags['t.'+id])await talk(e.after,e.npc);else await fight({...e})}
  else await talk(e.say,e.npc);
  delete facing[id];
}
async function fight(t){
  await talk(t.say,t.npc);
  const r=await battle(t.team.map(a=>make(...a)),t);if(r!=='win')return;
  S.flags[`t.${S.map}.${t.key}`]=1;S.money+=t.pay;if(t.win)await talk(t.win,t.npc);
  if(t.boss){S.flags[t.boss]=1;sfx('catch');if(t.boss==='champ')await talk(['You outshone the Keeper of the Peak. Lanterns are being lit in every village below.','The path to the summit is open.']);else await say(`You earned the ${t.boss==='sigil1'?'Tide':'Cinder'} sigil! The way north is open.`)}
}
async function orla(){
  const who='Elder Orla';
  if(S.party.length)return talk(S.flags.legend?['The Aurelume came down with you. I\u2019ve waited sixty years to say this: told you so.']:['How is that light of yours? '+goal()],who);
  await talk(['There you are. The dusk has lasted nine days now, and the glimmers are restless.','They\u2019re living lights. Carry one kindly and it will carry you. Which of these three has been staring at you?'],who);
  const ids=['cindkit','puddlet','sproutle'];
  for(;;){const i=await menu(ids.map(id=>({html:`<img src="${icon(id)}" alt=""><span class="g">${DEX[id].n} ${DEX[id].t.map(tag).join('')}<small>${DEX[id].d}</small></span>`})),{cls:'full',title:'Choose your first glimmer',cancel:false});
    if(await ask(`Take ${DEX[ids[i]].n} with you?`)===0){S.party.push(make(ids[i],5));S.seen[ids[i]]=S.caught[ids[i]]=S.flags.starter=1;sfx('catch');await say(`${DEX[ids[i]].n} hops into your lantern light!`);break}}
  await talk(['Two Wardens keep the way to Lantern Peak. Earn their sigils, then ask Keeper Sol why the sun is late.','Take these lanterns too. Weaken a wild glimmer first, then open one near it.'],who);
}
async function hearth(){
  S.party.forEach(heal);S.home=[S.map,S.x,S.y];sfx('heal');await say('You rest by the hearthfire. Everyone is fully healed.');
  while(S.box.length){const i=await menu(S.box.map(m=>({html:monRow(m)})),{cls:'full',title:'Stored glimmers',side:`${S.party.length}/6 with you`,top:'<p>Pick one to bring along.</p>',back:'Leave the fire'});if(i<0)return;
    if(S.party.length<6)S.party.push(S.box.splice(i,1)[0]);else{const j=await menu(S.party.map(m=>({html:monRow(m)})),{cls:'full',title:'Swap with whom?'});if(j>=0){const o=S.party[j];S.party[j]=S.box[i];S.box[i]=o}}S.box.forEach(heal);S.party.forEach(heal)}
}
async function shop(){
  await say('Lanterns, balms, moral support! The support is free.',{who:'Peddler Fenn'});let at=0;const ids=Object.keys(ITEMS);
  for(;;){at=await menu(ids.map(k=>({off:S.money<ITEMS[k].cost||(S.bag[k]||0)>=99,html:`<span class="g">${ITEMS[k].n}<small>${ITEMS[k].d} You have ${S.bag[k]||0}.</small></span><b>${ITEMS[k].cost}</b>`})),{cls:'full',title:'Fenn\u2019s stall',side:`${S.money} coins`,start:at});if(at<0)return;S.money-=ITEMS[ids[at]].cost;S.bag[ids[at]]=(S.bag[ids[at]]||0)+1;sfx('heal')}
}
async function legend(){
  await say('The light unfolds. It has a face, and it seems pleased to see you.');const r=await battle([make('aurelume',22)],{wildBoss:1});
  if(r==='caught'){S.flags.legend=1;await talk(['The first light settles into your lantern as if it had always lived there.','Far below, for the first time in nine days, the sun comes up.','Thank you for playing Glimmerwild! The Glimmerdex is still waiting to be finished.'])}
  else if(r!=='lost')await say('The light drifts back to the summit stone. It will wait for you.');
}

/* ---------- battle ---------- */
let B=null;const parts=[];
const mult=(t,m)=>DEX[m.sp].t.reduce((a,d)=>a*(CHART[t][d]??1),1);
const side=m=>({m,atk:0,def:0,spd:0,dx:0,dy:0,a:1,flash:0,sc:1});
const sm=n=>n>=0?(2+n)/2:2/(2-n);
const val=(s,k)=>stat(s.m,{atk:1,def:2,spd:3}[k])*sm(s[k])*(k==='spd'&&s.m.st==='shock'?.5:1)*(k==='atk'&&s.m.st==='burn'?.75:1);
const bsay=(t,o={})=>say(t,{auto:true,keep:true,...o});
function hud(){for(const[k,s]of[['foe',B.foe],['me',B.me]]){let h=B.hud[k];if(!s.shown){h?.remove();delete B.hud[k];continue}
  const m=s.m;if(!h||h.mon!==m){h?.remove();h=B.hud[k]=el('hud '+k,`<p><b>${DEX[m.sp].n}</b><span></span></p>${bar(m)}`+(k==='me'?'<p><span></span></p><div class="bar xp"><i></i></div>':''));h.mon=m}
  const p=Math.ceil(m.hp/maxhp(m)*100),i=h.querySelector('.bar i');i.style.width=p+'%';i.className=p<=20?'low':p<=50?'mid':'';
  h.querySelector('p span').innerHTML=(m.st?`<em>${m.st}</em> `:'')+'Lv '+m.lv;
  if(k==='me'){h.querySelectorAll('p')[1].firstChild.textContent=`${m.hp} / ${maxhp(m)} HP`;h.querySelector('.xp i').style.width=(m.xp-need(m.lv))/(need(m.lv+1)-need(m.lv))*100+'%'}}}
function burst(s,col,n=16){const[x,y]=spot(s);for(let i=0;i<(calm?5:n);i++){const a=rnd(6.3),v=.4+rnd(1.8);parts.push({x,y:y-26,vx:Math.cos(a)*v,vy:Math.sin(a)*v-.6,l:1,c:col})}}
const spot=s=>s===B.foe?[W*.74,H*.45]:[W*.25,H*.70];
async function appear(s,text){s.shown=0;s.a=1;s.sc=0;S.seen[s.m.sp]=1;hud();const p=tween(320,k=>s.sc=k);burst(s,'#ffe08a',20);sfx('throw');await p;s.shown=1;hud();if(text)await bsay(text)}

async function battle(foes,t={}){
  const was=song;play('battle');sfx('alert');await tween(520,k=>wipe=k);
  B={foes,t,me:side(alive()[0]),foe:side(foes[0]),hud:{},bg:MAPS[S.map].bg,tries:0,fought:new Set()};mode='battle';B.me.sc=0;B.foe.sc=0;
  await tween(300,k=>wipe=1-k);let r;
  try{await appear(B.foe,t.npc?`${t.npc} sends out ${DEX[foes[0].sp].n}!`:t.wildBoss?'Aurelume opens its eyes.':`A wild ${DEX[foes[0].sp].n} appears!`);
    await appear(B.me,`Go, ${DEX[B.me.m.sp].n}!`);
    while(!r)r=await round();
    if(r==='win'&&t.npc)await bsay(`You beat ${t.npc} and won ${t.pay} coins!`);
    if(r==='win'||r==='caught')for(const m of S.party)if(m.grew){delete m.grew;await evolve(m)}
  }finally{S.party.forEach(m=>delete m.grew)}
  if(r==='lost'){const l=Math.floor(S.money*.1);S.money-=l;await bsay(`Everyone is worn out. You stumble back to the last hearthfire${l?`, dropping ${l} coins`:''}.`)}
  closeBox();await tween(300,k=>fade=k);Object.values(B.hud).forEach(h=>h.remove());B=null;parts.length=0;mode='world';
  if(r==='lost'){[S.map,S.x,S.y]=S.home;S.party.forEach(heal);enter()}else play(was);
  await tween(300,k=>fade=1-k);return r;
}
const teamMenu=(title,off,cancel=true)=>menu(S.party.map(m=>({html:monRow(m),off:off(m)})),{cls:'full',title,cancel});
async function choose(){
  let at=0;for(;;){
    boxEl??=el('box');boxEl.className='box prompt';boxEl.textContent=`What will ${DEX[B.me.m.sp].n} do?`;
    at=await menu(['Fight','Bag','Team','Run'].map(label=>({label})),{cls:'menu act',cols:2,cancel:false,start:at});const me=B.me.m;
    if(at===0){if(!me.mv.some(v=>v.pp))return{mv:{id:'flail',pp:99}};
      const i=await menu(me.mv.map(v=>{const q=MOVES[v.id],x=mult(q.t,B.foe.m),e=!q.pow?'status':x>1?'strong':x<1?'weak':q.t;return{off:!v.pp,color:TYPES[q.t],html:`${q.n}<small>${e} · ${v.pp}/${q.pp}</small>`}}),{cls:'menu moves',cols:2});if(i>=0)return{mv:me.mv[i]}}
    if(at===1){const r=await bagMenu(true);if(r)return r}
    if(at===2){const i=await teamMenu('Send out whom?',m=>!m.hp||m===me);if(i>=0)return{to:S.party[i]}}
    if(at===3){if(B.t.npc)await bsay('You can\u2019t walk out on a trainer battle!');else return{run:1}}
  }}
function aiMove(){const f=B.foe.m,o=f.mv.filter(v=>v.pp);if(!o.length)return{id:'flail',pp:99};if(!B.t.npc||Math.random()<.25)return pick(o);
  const score=v=>{const q=MOVES[v.id];return q.pow?q.pow*q.acc/100*mult(q.t,B.me.m)*(DEX[f.sp].t.includes(q.t)?1.5:1):(q.fx[0]==='sleep'||q.fx[0]==='shock')&&!B.me.m.st?55:20};return o.reduce((a,b)=>score(b)>score(a)?b:a)}
async function round(){
  const c=await choose(),{me,foe}=B;B.fought.add(me.m);let first=null;
  if(c.run){const p=val(me,'spd')/val(foe,'spd')*.55+.25+B.tries++*.2;if(Math.random()<p){sfx('back');await bsay('You got away safely.');return'ran'}await bsay('You couldn\u2019t get away!')}
  if(c.to){await bsay(`${DEX[me.m.sp].n}, come back!`);await tween(200,k=>me.sc=1-k);B.me=side(c.to);B.fought.add(c.to);await appear(B.me,`Go, ${DEX[c.to.sp].n}!`)}
  if(c.item){const r=await useInBattle(c);if(r)return r}
  const fm=aiMove();
  if(c.mv){const a=MOVES[c.mv.id].first||0,b=MOVES[fm.id].first||0;first=a!==b?a>b:val(me,'spd')*(.98+rnd(.04))>=val(foe,'spd')}
  const seq=c.mv?(first?[[B.me,B.foe,c.mv],[B.foe,B.me,fm]]:[[B.foe,B.me,fm],[B.me,B.foe,c.mv]]):[[B.foe,B.me,fm]];
  const m0=B.me,f0=B.foe;
  for(const[a,d,v]of seq){await strike(a,d,v);const r=await fallen();if(r)return r;if(B.me!==m0||B.foe!==f0)break} // a newcomer never acts in the turn it arrives
  for(const s of[B.me,B.foe])if(s.m.hp&&s.m.st==='burn'){s.m.hp=Math.max(0,s.m.hp-Math.max(1,Math.floor(maxhp(s.m)/14)));burst(s,TYPES.ember,8);hud();await bsay(`${nm(s)} is hurt by its burn.`)}
  return fallen();
}
const nm=s=>(s===B.foe?(B.t.npc?'Foe ':B.t.wildBoss?'':'Wild '):'')+DEX[s.m.sp].n;
async function strike(a,d,v){
  const m=a.m,q=MOVES[v.id];
  if(m.st==='sleep'){if(m.slp-->0){await bsay(`${nm(a)} is fast asleep.`);return}m.st=null;m.slp=0;hud();await bsay(`${nm(a)} woke up!`)}
  if(m.st==='shock'&&Math.random()<.22){burst(a,TYPES.spark,8);await bsay(`${nm(a)} is too shocked to move!`);return}
  v.pp--;await bsay(`${nm(a)} uses ${q.n}!`);
  if(q.acc&&Math.random()*100>=q.acc){await bsay('It missed!');return}
  const dir=a===B.me?1:-1;let dealt=0;
  if(q.pow){
    await tween(130,k=>{a.dx=dir*18*k;a.dy=-5*k});const x=mult(q.t,d.m),crit=Math.random()<.06;
    dealt=Math.floor(((2*m.lv/5+2)*q.pow*val(a,'atk')/val(d,'def')/50+2)*(DEX[m.sp].t.includes(q.t)?1.4:1)*x*(crit?1.5:1)*(.87+rnd(.13)));dealt=clamp(dealt,1,d.m.hp);d.m.hp-=dealt;
    sfx(x>1?'big':x<1?'weak':'hit');burst(d,TYPES[q.t],x>1?30:16);hud();
    await tween(260,k=>{a.dx=dir*18*(1-k);a.dy=-5*(1-k);d.flash=k<.5?1:0;d.dx=calm?0:Math.sin(k*25)*4*(1-k)});d.dx=a.dx=a.dy=d.flash=0;
    if(crit)await bsay('A critical hit!');if(x>1)await bsay('It\u2019s super effective!');if(x<1)await bsay('It\u2019s not very effective\u2026');
  }else{burst(q.fx[0]==='self'?a:d,TYPES[q.t],20);sfx('throw');await wait(250)}
  if(!q.fx)return;const[k,ch,st,by]=q.fx;
  if(k==='drain'){const h=Math.min(maxhp(m)-m.hp,Math.ceil(dealt/2));if(h>0){m.hp+=h;hud();await bsay(`${nm(a)} drank some energy.`)}return}
  const t=k==='self'?a:d;if(!t.m.hp||Math.random()*100>=ch)return;
  if(k==='self'||k==='foe'){const n=clamp(t[st]+by,-4,4),w={atk:'attack',def:'defence',spd:'speed'}[st];if(n===t[st]){if(!q.pow)await bsay(`${nm(t)}\u2019s ${w} won\u2019t go any ${by>0?'higher':'lower'}.`);return}t[st]=n;await bsay(`${nm(t)}\u2019s ${w} ${by>0?'rose':'fell'}!`);return}
  if(t.m.st||(k==='burn'&&DEX[t.m.sp].t.includes('ember'))||(k==='shock'&&DEX[t.m.sp].t.includes('spark'))){if(!q.pow)await bsay('But nothing happened.');return}
  t.m.st=k;if(k==='sleep')t.m.slp=ri(1,3);hud();await bsay(`${nm(t)} ${{burn:'was burned',sleep:'fell asleep',shock:'was shocked'}[k]}!`);
}
async function fallen(){ // handles fainting; returns the battle result once it is decided
  for(const s of[B.foe,B.me]){if(s.m.hp||s.gone)continue;s.gone=1;s.m.st=null;s.m.slp=0;sfx('faint');await tween(380,k=>{s.dy=24*k;s.a=1-k});s.shown=0;hud();await bsay(`${nm(s)} fainted!`);
    if(s===B.foe)await reward(s.m,B.t.npc?1.4:1)}
  if(!alive().length)return'lost';
  if(B.foe.gone){const n=B.foes.find(m=>m.hp>0);if(!n)return'win';B.foe=side(n);B.fought=new Set([B.me.m]);await appear(B.foe,`${B.t.npc} sends out ${DEX[n.sp].n}!`)}
  if(B.me.gone){const i=await teamMenu('Who goes next?',m=>!m.hp,false);B.me=side(S.party[i]);B.fought.add(B.me.m);await appear(B.me,`Go, ${DEX[B.me.m.sp].n}!`)}
}
async function reward(f,k){
  const full=Math.floor(DEX[f.sp].xp*f.lv/5*k)+4;let told=false;
  for(const m of S.party){if(!m.hp||m.lv>=50)continue;const on=B.fought.has(m),n=on?full:Math.floor(full*.45);
    if(on)await bsay(`${DEX[m.sp].n} gained ${n} XP.`);else if(!told){told=true;await bsay('The rest of the team gained some XP too.')}
    m.xp+=n;while(m.lv<50&&m.xp>=need(m.lv+1)){const h=maxhp(m);m.lv++;m.hp+=maxhp(m)-h;m.grew=1;sfx('level');hud();await bsay(`${DEX[m.sp].n} reached level ${m.lv}!`);const id=DEX[m.sp].mv[m.lv];if(id)await learn(m,id)}hud()}
}
async function learn(m,id){
  if(m.mv.some(v=>v.id===id))return;const n=DEX[m.sp].n,q=MOVES[id];
  if(m.mv.length<4){m.mv.push({id,pp:q.pp});await bsay(`${n} learned ${q.n}!`);return}
  await bsay(`${n} wants to learn ${q.n}, but already knows four moves.`);
  const i=await menu(m.mv.map(v=>({html:moveRow(v)})),{cls:'full',title:`Forget which move for ${q.n}?`,top:`<p>New: ${tag(q.t)} ${q.n}. ${moveInfo(q)}</p>`,back:`Don\u2019t learn ${q.n}`});
  if(i<0){await bsay(`${n} did not learn ${q.n}.`);return}const o=MOVES[m.mv[i].id].n;m.mv[i]={id,pp:q.pp};await bsay(`${n} forgot ${o} and learned ${q.n}!`);
}
async function evolve(m){
  const e=DEX[m.sp].ev;if(!e||m.lv<e[1])return;const old=DEX[m.sp].n;for(const h of Object.values(B.hud))h.remove();B.hud={};B.foe=side(m);B.foe.a=0;B.me=side(m);
  await bsay(`${old} is shining\u2026`);sfx('level');await tween(1300,k=>{B.me.flash=Math.sin(k*k*60)>0?1:0;B.me.sc=1+.15*Math.sin(k*9)});
  const h=maxhp(m);m.sp=e[0];m.hp+=m.hp?maxhp(m)-h:0;B.me=side(m);burst(B.me,'#ffe08a',40);sfx('catch');S.seen[m.sp]=S.caught[m.sp]=1;await bsay(`${old} grew into ${DEX[m.sp].n}!`,{auto:false});
}
function fits(k,m){const i=ITEMS[k];return i.revive?!m.hp:i.cure?m.hp&&m.st:i.heal?m.hp>0&&m.hp<maxhp(m):false}
function apply(k,m){const i=ITEMS[k];S.bag[k]--;if(i.revive)m.hp=Math.floor(maxhp(m)/2);if(i.cure){m.st=null;m.slp=0}if(i.heal)m.hp=Math.min(maxhp(m),m.hp+i.heal);sfx('heal')}
async function bagMenu(inBattle){
  for(;;){const ids=Object.keys(ITEMS).filter(k=>S.bag[k]>0),ok=k=>ITEMS[k].ball?inBattle&&!B.t.npc:S.party.some(m=>fits(k,m));
    const i=await menu(ids.map(k=>({off:!ok(k),html:`<span class="g">${ITEMS[k].n}<small>${ITEMS[k].d}</small></span><b>× ${S.bag[k]}</b>`})),{cls:'full',title:'Bag',side:`${S.money} coins`,top:ids.length?'':'<p>Your bag is empty.</p>'});if(i<0)return null;
    const k=ids[i];if(ITEMS[k].ball)return{item:k};const j=await teamMenu(`Use ${ITEMS[k].n} on whom?`,m=>!fits(k,m));if(j<0)continue;if(inBattle)return{item:k,on:S.party[j]};apply(k,S.party[j])}
}
async function useInBattle({item,on}){
  if(on){apply(item,on);hud();await bsay(`You used ${ITEMS[item].n} on ${DEX[on.sp].n}.`);return}
  S.bag[item]--;const f=B.foe,m=f.m,mx=maxhp(m);await bsay(`You open a ${ITEMS[item].n.toLowerCase()}!`);sfx('throw');
  const[x0,y0]=spot(B.me),[x1,y1]=spot(f);B.lamp={x:x0,y:y0-30,r:0};await tween(450,k=>{B.lamp.x=x0+(x1-x0)*k;B.lamp.y=y0-30+(y1-y0+22)*k-Math.sin(k*3.14)*40});
  await tween(260,k=>{f.sc=1-k;f.flash=1});f.flash=0;
  const p=clamp((1-m.hp/mx*.68)*DEX[m.sp].rate/200*ITEMS[item].ball*(m.st==='sleep'?1.8:m.st?1.4:1)*1.15,.04,1),each=Math.cbrt(p);let ok=true;
  for(let i=0;i<3&&ok;i++){await wait(280);sfx('shake');await tween(260,k=>B.lamp.r=Math.sin(k*12)*(1-k)*3);ok=Math.random()<each}
  B.lamp.r=0;if(!ok){delete B.lamp;burst(f,'#ffe08a',18);await tween(200,k=>f.sc=k);await bsay(`${DEX[m.sp].n} slipped out of the light!`);return}
  sfx('catch');burst(f,'#ffe08a',36);f.shown=0;hud();const fresh=!S.caught[m.sp];S.caught[m.sp]=1;await bsay(`${DEX[m.sp].n} settles into the lantern. Caught!`,{auto:false});
  if(fresh)await bsay(`Glimmerdex: ${DEX[m.sp].d}`,{auto:false});await reward(m,1);
  if(S.party.length<6)S.party.push(m);else{heal(m);S.box.push(m);await bsay('Your team is full, so it waits for you at the hearthfire.',{auto:false})}return'caught';
}

/* ---------- drawing ---------- */
const lightC=mk(1,1),lx=lightC.getContext('2d'),buf=mk(120,120),bx=buf.getContext('2d');
const flies=Array.from({length:14},(_,i)=>({x:noise(i,1),y:noise(i,2),p:i}));
function size(){const r=screenEl.getBoundingClientRect(),a=r.width/r.height;if(!r.height)return;screenEl.style.setProperty('--sw',r.width/100+'px');screenEl.style.setProperty('--sh',r.height/100+'px');if(a<1){W=208;H=clamp(Math.round(W/a),180,340)}else{H=192;W=clamp(Math.round(H*a),192,400)}cv.width=lightC.width=W;cv.height=lightC.height=H;g.imageSmoothingEnabled=false}
new ResizeObserver(size).observe(screenEl);size();
function glow(x,y,r,c){const q=lx.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,c);q.addColorStop(1,'rgba(0,0,0,0)');lx.fillStyle=q;lx.fillRect(x-r,y-r,r*2,r*2)}
function drawWorld(){
  const M=MAPS[S.map],mw=M.rows[0].length*16,mh=M.rows.length*16,k=mv?mv.t:1,px=(mv?mv.x0+(S.x-mv.x0)*k:S.x)*16,py=(mv?mv.y0+(S.y-mv.y0)*k:S.y)*16;
  const cam=(p,v,m)=>m<=v?(m-v)/2:clamp(p+8-v/2,0,m-v),cx=Math.round(cam(px,W,mw)),cy=Math.round(cam(py,H,mh));
  g.fillStyle=M.base==='.'?'#1f4a3c':'#2f2536';g.fillRect(0,0,W,H);
  const x0=Math.floor(cx/16)-1,x1=x0+Math.ceil(W/16)+2,y0=Math.floor(cy/16)-1,y1=y0+Math.ceil(H/16)+3,wf=Math.floor(clock/420);
  lx.globalCompositeOperation='source-over';lx.fillStyle=M.light;lx.fillRect(0,0,W,H);lx.globalCompositeOperation='lighter';
  const nr=M.rows.length,nc=M.rows[0].length,seen=(x,y)=>{if(y>=0&&y<nr&&x>=0&&x<nc)return M.rows[y][x];const ey=clamp(y,0,nr-1),ex=clamp(x,0,nc-1),c=M.rows[ey][ex];return'r#'.includes(c)?c:y!==ey?M.rows[ey][ex-1]:M.rows[ey-1][ex]}; // tall screens see past the map edge: carry on the trees or rock
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){let c=seen(x,y);const e=M.ents[c];if(c==='F')c=M.base;else if(e){const l=tileAt(S.map,x-1,y),r=tileAt(S.map,x+1,y),u=tileAt(S.map,x,y+1);c=e.exit||e.hideIf?(M.base==='_'||'_'===u?'_':'='):[l,r].includes('B')?'B':[l,r].includes(':')?'.':M.base}
    const v=c==='~'?(wf+x*3+y)%4:Math.floor(noise(x,y)*6);g.drawImage(tile(c,v),x*16-cx,y*16-cy);
    if(c==='H')glow(x*16-cx+8,y*16-cy+8,22,'rgba(255,190,90,.5)')}
  const step=mv?(k<.5?stepN%2+1:0):0;
  for(let y=y0;y<=y1;y++){for(let x=x0;x<=x1;x++){const c=seen(x,y),sx=x*16-cx,sy=y*16-cy;
      if(c==='#')g.drawImage(tree(),sx-2,sy-12);
      if(c==='F'){const f=Math.floor(clock/140)%3;g.fillStyle='#5b3a30';g.fillRect(sx+2,sy+11,12,3);g.fillStyle='#8a788c';g.fillRect(sx+1,sy+13,14,2);g.fillStyle='#e8562f';g.fillRect(sx+4,sy+4-f,8,8+f);g.fillStyle='#ffd36b';g.fillRect(sx+6,sy+7-f%2,4,5);glow(sx+8,sy+6,62+f*2,'rgba(255,170,70,.75)')}
      const e=entAt(S.map,x,y);if(!e||e.exit)continue;
      if(e.item){lamp(sx+8,sy+9);glow(sx+8,sy+8,18,'rgba(255,220,130,.5)')}
      else if(e.sign){g.fillStyle='#5b3a30';g.fillRect(sx+7,sy+8,2,7);g.fillRect(sx+1,sy+1,14,9);g.fillStyle='#c0905e';g.fillRect(sx+2,sy+2,12,7);g.fillStyle='#7d5433';g.fillRect(sx+4,sy+4,8,1);g.fillRect(sx+4,sy+6,6,1)}
      else if(e.shrine){g.drawImage(sprite('aurelume',48),sx-16,sy-30+Math.sin(clock/500)*2);glow(sx+8,sy-6,70,'rgba(255,225,140,.8)')}
      else person(sx,sy-5,e.look,facing[`${S.map}.${e.key}`]||e.dir||'down',0);
      if(bang&&bang.x===x&&bang.y===y){g.fillStyle='#2a1b2e';g.fillRect(sx+4,sy-20,8,13);g.fillStyle='#ffe08a';g.fillRect(sx+7,sy-18,2,6);g.fillRect(sx+7,sy-11,2,2)}}
    const ry=mv?Math.max(mv.y0,S.y):S.y;
    if(y===ry){person(px-cx,py-cy-5,HERO(),S.dir,step);if(tileAt(S.map,S.x,S.y)===':'&&(!mv||k>.4))g.drawImage(tile(':',0),0,6,16,10,Math.round(px-cx),Math.round(py-cy+7),16,9)}}
  glow(px-cx+8,py-cy+4,M.dark?92:46,M.dark?'rgba(255,215,160,.85)':'rgba(255,200,120,.35)');
  if(!calm)for(const f of flies){const fx=((f.x*W+Math.sin(clock/1900+f.p)*22-cx*.9)%W+W)%W,fy=((f.y*H+Math.cos(clock/1500+f.p*2)*16-cy*.9)%H+H)%H,a=.5+.5*Math.sin(clock/400+f.p*3);g.fillStyle=`rgba(255,240,150,${a})`;g.fillRect(fx,fy,1.5,1.5);glow(fx,fy,9,`rgba(255,220,120,${a*.6})`)}
  g.globalCompositeOperation='multiply';g.drawImage(lightC,0,0);g.globalCompositeOperation='source-over';
}
const SKIES={field:['#5b4a86','#f0977a','#7fae62','#5d9152'],lake:['#3f4a86','#ee9a8c','#4f96c4','#3a7fb4'],cave:['#2c2138','#5a4358','#7c6a78','#66566a'],peak:['#3a2f6b','#f7a86a','#8b8a78','#74735f'],title:['#3c2f68','#f08a6a','#3f7a55','#2c6448']};
function backdrop(k,hz){const s=SKIES[k],n=8;const a=rgb(s[0]),b=rgb(s[1]);for(let i=0;i<n;i++){g.fillStyle=`rgb(${a.map((v,j)=>Math.round(v+(b[j]-v)*(i/(n-1))))})`;g.fillRect(0,Math.floor(hz*i/n),W,Math.ceil(hz/n)+1)}
  if(k!=='cave'){g.fillStyle='#ffe3a0';g.beginPath();g.arc(W*.5,hz*.8,Math.min(W,H)*.13,0,7);g.fill()}
  for(const[c,m,o]of[[k==='cave'?'#4a384e':'#7a5a86',.34,1],[k==='cave'?'#3a2c40':'#5a4a78',.2,5]]){g.fillStyle=c;for(let x=0;x<W;x+=2){const y=hz*(1-m*(.55+.3*Math.sin(x/23+o)+.15*Math.sin(x/9+o*3)));g.fillRect(x,Math.floor(y),2,hz-y+1)}}
  g.fillStyle=s[2];g.fillRect(0,hz,W,H-hz);g.fillStyle=s[3];for(let i=0;i<40;i++)g.fillRect(noise(i,3)*W,hz+noise(i,5)*(H-hz),6+noise(i,6)*12,1)}
function mon(s,px,flip){const[x,y]=spot(s);g.fillStyle='#0003';g.beginPath();g.ellipse(x,y,px*.46,px*.11,0,0,7);g.fill();if(!s.sc||!s.a)return;
  const im=sprite(s.m.sp,px),bob=calm||!s.m.hp?0:Math.sin(clock/380+(flip?2:0))*1.3;buf.width=buf.height=px;bx.drawImage(im,0,0);if(s.flash){bx.globalCompositeOperation='source-atop';bx.fillStyle='#fff8dc';bx.fillRect(0,0,px,px)}
  g.save();g.globalAlpha=s.a;g.translate(Math.round(x+s.dx),Math.round(y+s.dy+bob));g.scale(flip?-s.sc:s.sc,s.sc);g.drawImage(buf,-px/2,-px*.95);g.restore()}
function drawBattle(){
  backdrop(B.bg,Math.floor(H*.34));g.imageSmoothingEnabled=false;
  for(const[s,r]of[[B.foe,44],[B.me,54]]){const[x,y]=spot(s);g.fillStyle='#ffffff30';g.beginPath();g.ellipse(x,y,r,r*.25,0,0,7);g.fill()}
  mon(B.foe,80,false);mon(B.me,96,true);if(B.lamp)lamp(B.lamp.x+(B.lamp.r||0),B.lamp.y,1.6);
  for(let i=parts.length;i--;){const p=parts[i];p.x+=p.vx*pace;p.y+=p.vy*pace;p.vy+=.05*pace;p.l-=.028*pace;if(p.l<=0){parts.splice(i,1);continue}g.globalAlpha=p.l;g.fillStyle=p.c;const z=1+Math.ceil(p.l*3);g.fillRect(p.x,p.y,z,z)}g.globalAlpha=1;
}
function drawTitle(){const hz=Math.floor(H*.56);backdrop('title',hz);const z=Math.min(80,Math.floor(W*.3)),y=H*.72;['puddlet','cindkit','sproutle'].forEach((id,i)=>{const x=W/2+(i-1)*z*1.02,b=calm?0:Math.sin(clock/420+i*2)*1.5,yy=y+(i===1?6:0);g.fillStyle='#0003';g.beginPath();g.ellipse(x,yy,z*.4,z*.09,0,0,7);g.fill();g.drawImage(sprite(id,z),Math.round(x-z/2),Math.round(yy-z*.95+b))});
  if(!calm)for(const f of flies){const a=.5+.5*Math.sin(clock/400+f.p*3);g.fillStyle=`rgba(255,240,150,${a})`;g.fillRect(f.x*W+Math.sin(clock/1900+f.p)*14,H*.3+f.y*H*.6,2,2)}}
let last=0,pace=1; // pace: length of this frame relative to 1/60 s, so 120 Hz screens run at the same speed
function frame(t){
  const dt=Math.min(50,t-last);last=t;clock+=dt;pace=dt/16.67;
  if(mode==='world'){if(mv){mv.t+=dt*FAST/mv.ms;if(mv.t>=1){mv=null;arrive()}}if(!mv&&!busy)tryStep();drawWorld()}else if(mode==='battle')drawBattle();else drawTitle();
  if(wipe){g.fillStyle='#1d1426';const n=8;for(let i=0;i<n;i++){const w=W*wipe;g.fillRect(i%2?W-w:0,H*i/n,w,H/n+1)}}
  if(fade){g.fillStyle=`rgba(29,20,38,${fade})`;g.fillRect(0,0,W,H)}
  requestAnimationFrame(frame);
}

/* ---------- menus ---------- */
const moveInfo=q=>q.pow?`Power ${q.pow}, accuracy ${q.acc}%`:{sleep:'Puts the foe to sleep',shock:'Shocks the foe',self:`Raises own ${q.fx[2]==='atk'?'attack':'defence'}`,foe:'Lowers foe\u2019s attack'}[q.fx[0]];
const moveRow=v=>{const q=MOVES[v.id];return`<span class="g">${tag(q.t)} ${q.n}<small>${moveInfo(q)}</small></span><b>${v.pp}/${q.pp}</b>`};
async function pauseMenu(){
  let at=0;for(;;){at=await menu(['Team','Bag','Glimmerdex','Save',`Sound: ${S.sound?'on':'off'}`,'How to play'].map(label=>({label})),{cls:'full',title:MAPS[S.map].name,side:`${S.money} coins`,top:`<p>${goal()}</p>`,start:at,back:'Close'});
    if(at<0)return;if(at===0)await teamView();if(at===1)await bagMenu(false);if(at===2)await dexView();if(at===3)await saveView();if(at===4)S.sound=!S.sound;
    if(at===5)await menu([],{cls:'full',title:'How to play',top:`<p>Walk with the pad. A talks, picks up and chooses. B goes back; hold it while walking to run.</p><p>Wild glimmers live in tall grass and caves. Wear one down, then open a lantern from your bag to catch it. Sleep and shock help.</p><p>Each move has a type. The battle menu marks moves that are strong or weak against the foe.</p><p>Hearthfires heal your team and hold your spare glimmers.</p><p>On a keyboard: arrows or WASD, Z or Enter for A, X for B, M for the menu.</p>`})}
}
async function teamView(){
  let at=0;for(;;){at=await menu(S.party.map(m=>({html:monRow(m)})),{cls:'full',title:'Team',start:at,top:S.party.length?'':'<p>No glimmers yet.</p>'});if(at<0)return;const m=S.party[at],d=DEX[m.sp];
    const r=await menu([{label:'Move to the front',off:at===0},...m.mv.map(v=>({html:moveRow(v)}))],{cls:'full',title:d.n,side:`Lv ${m.lv}`,top:`<p>${d.t.map(tag).join('')} ${d.d}</p><div class="stats">${[['HP',maxhp(m)],['Attack',stat(m,1)],['Defence',stat(m,2)],['Speed',stat(m,3)]].map(([a,b])=>`<div><b>${b}</b>${a}</div>`).join('')}</div><p>${need(m.lv+1)-m.xp} XP to level ${m.lv+1}${d.ev?`. Grows at level ${d.ev[1]}`:''}.</p>`});
    if(r===0){S.party.unshift(S.party.splice(at,1)[0]);at=0}}
}
async function dexView(){const ids=Object.keys(DEX);let at=0;for(;;){at=await menu(ids.map((id,i)=>{const c=S.caught[id],s=S.seen[id];return{off:!s,html:`<img class="${c?'':'dark'}" src="${icon(id)}" alt=""><span class="g">${i+1}. ${s?DEX[id].n:'Unknown'}<small>${c?DEX[id].t.map(tag).join(''):s?'Seen, not caught':'Not found yet'}</small></span>`}}),{cls:'full',title:'Glimmerdex',side:`${Object.keys(S.caught).length} of ${ids.length}`,start:at});if(at<0)return;
  const id=ids[at],c=S.caught[id];const where=Object.values(MAPS).filter(m=>m.wild?.some(w=>w[0]===id)).map(m=>m.name).join(', ');await menu([],{cls:'full',title:DEX[id].n,top:`<img class="dexart ${c?'':'dark'}" src="${sprite(id,96).toDataURL()}" alt="${DEX[id].n}" style="display:block;margin:auto;width:min(192px,40*var(--sh))"><p>${c?DEX[id].t.map(tag).join('')+'</p><p>'+DEX[id].d:'Catch one to learn more.'}</p><p>${where?'Lives in: '+where+'.':'Not found in the wild.'}</p>`})}}
const pack=()=>btoa(JSON.stringify(S));
async function saveView(){
  const ok=save(),p=menu([{label:'Copy save code'},{label:'Load the code in the box'}],{cls:'full',title:'Save',top:`<p>${ok?'Saved on this device. The game also saves as you play.':'This browser won\u2019t store saves. Copy the code below to keep your progress.'}</p><p>To move to another device, copy this code and paste it there.</p><textarea id="code" aria-label="Save code" spellcheck="false">${pack()}</textarea>`}),box=$('code');
  const i=await p,text=box.value.trim();if(i===0){try{await navigator.clipboard.writeText(pack());await say('Copied. Paste it somewhere safe.')}catch{await say('Copying was blocked. Press and hold the code to copy it.');return saveView()}}
  if(i===1){let s=null;try{s=valid(JSON.parse(atob(text)))}catch{}if(!s?.party.length)await say('That code doesn\u2019t look right. Nothing was changed.');else if(await ask('Replace your current game with this one?')===0){S=s;enter();await say('Welcome back.')}}
}

/* ---------- start ---------- */
async function title(){
  mode='title';busy=true;S=newGame();play('town');const t=el('title','<h1>Glimmerwild</h1><p>Catch the last lights of dusk</p>'),old=load();
  for(;;){const i=await menu([...(old?[{label:'Continue'}]:[]),{label:'New game'}],{cls:'menu start',cancel:false});if(old&&i===0){S=old;break}if(old&&await ask('Start over? Your old game is replaced once you choose a glimmer.')!==0)continue;S=newGame();break}
  await tween(300,k=>fade=k);t.remove();begin(!S.party.length);await tween(300,k=>fade=1-k);
}
function begin(fresh){mode='world';busy=false;enter();if(fresh)run(()=>talk(['Dusk again. The ninth in a row.','Elder Orla asked for you. She\u2019s just up ahead, by the big tree.']))}
let started=false;
function boot(d){if(started)return;started=true;requestAnimationFrame(frame);const s=valid(d);if(s&&s.party.length){S=s;begin(false)}else title()}
const hot=window.claude?.hot;hot?.snapshot?.(()=>mode==='title'?{}:S);
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
