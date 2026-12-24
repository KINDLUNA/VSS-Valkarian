// Page furniture: content, warp intro, navigation, blueprint, gallery and the pointer-reactive star field.
const $=id=>document.getElementById(id);
const P=window.pointer={x:innerWidth/2,y:innerHeight/2,sx:innerWidth/2,sy:innerHeight/2,in:false,vx:0,vy:0,rx:.0006,ry:.0003,scrollV:0,lastY:scrollY,drag:null};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
// ---- content ----
const SPECS=[['함급','Korvath급 전함'],['역할','함대 기함 / 주력 전함'],['전장','1,362 m'],['전폭','548 m'],['전고','206 m'],['질량 (추정)','1,140만 t'],['승조원','표준 7,600명','최대 약 12,000명'],['격납 능력','96–120기','전투기 · 건쉽 · 강하정'],['주무장','주포대','중포탑 네트워크'],['부무장','대형 포대 포탑 24기 이상','좌현 · 우현 · 배면 · 복부'],['근접 방어','다수의 CIWS · 미사일 체계'],['추진','주 엔진 6기','+ 기동 추력기'],['동력','핵융합 반응로 코어','군용 등급 · 이중화']];
$('specs').innerHTML=SPECS.map(([k,v,s])=>`<div><dt>${k}</dt><dd>${v}${s?`<small>${s}</small>`:''}</dd></div>`).join('');
const IC={
 bridge:'<path d="M6 32h32M10 32l4-9h16l4 9M16 23l2-7h8l2 7M22 16V6M18 10h8"/>',
 armor:'<path d="M4 28l10-12h16l10 12-10 6H14z"/><path d="M14 16l8 18 8-18"/>',
 weapons:'<path d="M8 30h22v-8H8zM30 24h10M30 28h10M14 22v-5h10v5"/>',
 hangar:'<path d="M4 34V16l18-8 18 8v18"/><path d="M10 34V22h24v12M10 28h24"/>',
 engine:'<circle cx="22" cy="22" r="14"/><circle cx="22" cy="22" r="7"/><path d="M22 8v7M22 29v7M8 22h7M29 22h7"/>',
 wings:'<path d="M6 34l24-26h6L22 34z"/><path d="M20 26h10"/>',
 bow:'<path d="M22 22l14-10M22 22l14 10"/><circle cx="22" cy="22" r="3"/><path d="M12 12a14 14 0 000 20M7 7a21 21 0 000 30"/>'};
const ZONES=[['bridge','함교 / 지휘 갑판','주 지휘, 함대 통제, 통신과 전략 시스템이 모인 곳.','g:bridge'],
 ['armor','배면 장갑 척추','동력 배선과 주포 간선을 감싸는 강화 장갑 구조.','spine,shellT1,shellT2'],
 ['weapons','좌현 포대 구역','장거리 사격과 지역 거부를 맡는 좌현 집중 포탑.','side:p'],
 ['weapons','우현 포대 구역','장거리 사격과 지역 거부를 맡는 우현 집중 포탑.','side:s'],
 ['hangar','복부 격납고','전투기 · 요격기 · 지원정 96–120기를 운용하는 주 격납고.','g:hangar'],
 ['engine','반응로 코어 구역','주 핵융합 반응로, 동력 분배, 열 관리를 담당하는 내부 구역.','g:reactor,g:power'],
 ['engine','엔진 클러스터','장거리 추진과 전투 기동을 맡는 주 엔진 6기.','g:engine'],
 ['wings','기동 핀','RCS 추력기를 품은 가동식 제어면. 자세 제어와 정밀 기동, 위치 유지.','g:fins'],
 ['bow','센서 어레이','장거리 탐지, 추적, 전장 정보 수집 시스템.','sensor,shield']];
$('zl').innerHTML=ZONES.map(([ic,t,d,p])=>`<article class="zone frame rv"><svg viewBox="0 0 44 44" aria-hidden="true">${IC[ic]}</svg><div><h3>${t}</h3><p>${d}</p><button data-go="${p}">3D로 보기 →</button></div></article>`).join('');
const DET=[['d-bridge','함교 / 지휘 갑판','Bridge / Command Deck'],['d-turret','주포탑','Capital Turret (Primary)'],['d-hangar','복부 격납고 내부','Ventral Hangar Bay (Interior)'],['d-reactor','반응로 코어 구역','Reactor Core Zone (Detail)'],['d-hull','선체 구조와 개방형 골조','Hull Structure & Open Frame']];
$('gal').innerHTML=DET.map(([f,k,e])=>`<figure class="frame"><img src="img/${f}.webp" alt="${k}" draggable="false"><figcaption>${k}<span>${e}</span></figcaption></figure>`).join('');
const SC=[['VSS 발카리안',1362],['대형 순양함',480],['구축함',265],['프리깃',142],['전투기',28]];
$('sc').innerHTML=SC.map(([n,l],i)=>`<div><span>${n}</span><div class="bar${i?'':' ship'}" style="--w:${Math.max(l/1362*100,1.2)}%"></div><b>${i?'약 ':''}${l.toLocaleString()} m</b></div>`).join('');

// ---- zone → 3D viewer ----
document.addEventListener('click',e=>{const b=e.target.closest('[data-go]'); if(!b)return;
  $('stage').scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
  const go=()=>window.viewer?window.viewer.select(b.dataset.go,b.closest('article')?.querySelector('h3').textContent):setTimeout(go,300); setTimeout(go,reduce?0:500);});

// ---- warp intro video ----
const wv=$('warp'),heroEl=$('hero'),rp=$('replay');
const settle=()=>{if(heroEl.classList.contains('done'))return;wv.pause();heroEl.classList.add('done');document.body.classList.remove('intro');rp.hidden=false;};
wv.onended=settle; wv.querySelector('source:last-child').onerror=settle;
const playWarp=()=>{document.body.classList.add('intro');heroEl.classList.remove('done');rp.hidden=true;wv.currentTime=0;wv.play().catch(settle);
  setTimeout(()=>{if(wv.currentTime<.1)settle();},5000);}; // never hold the page behind a video that will not start
$('skip').onclick=settle;
addEventListener('scroll',()=>{if(scrollY>80)settle();},{passive:true});
rp.onclick=playWarp;
if(reduce)settle(); else playWarp();

// ---- section tracking: nav, rail, reveal ----
const secs=[...document.querySelectorAll('main>section')], rail=$('rail');
secs.forEach(s=>{const a=document.createElement('a');a.href='#'+s.id;a.innerHTML=`<span>${s.dataset.name}</span>`;rail.append(a);});
const placeRail=()=>{const H=document.documentElement.scrollHeight-innerHeight;secs.forEach((s,i)=>rail.children[i+1].style.top=`calc(${Math.min(s.offsetTop/H,1)*100}% - 6px)`);};
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){
  document.querySelectorAll('#top nav a,#rail a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id));}}),{rootMargin:'-45% 0px -50% 0px'});
secs.forEach(s=>io.observe(s));
const rvo=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('on');rvo.unobserve(e.target);if(e.target.classList.contains('stats'))count(e.target);}}),{threshold:.15});
document.querySelectorAll('.rv,.sc').forEach(el=>rvo.observe(el));
function count(box){if(reduce)return; box.querySelectorAll('[data-n]').forEach(b=>{const n=+b.dataset.n,d=+(b.dataset.d||0),u=b.querySelector('small').outerHTML,t0=performance.now();
  const tick=t=>{const k=Math.min((t-t0)/1600,1),v=n*(1-(1-k)**3);b.innerHTML=v.toLocaleString(undefined,{minimumFractionDigits:d,maximumFractionDigits:d})+u;if(k<1)requestAnimationFrame(tick);};requestAnimationFrame(tick);});}

// ---- pointer, scroll and drag state shared by everything ----
const ring=$('ring'),hero=$('hero'),top=$('top');
addEventListener('pointermove',e=>{P.x=e.clientX;P.y=e.clientY;P.in=true;
  if(P.drag){const dx=e.clientX-P.drag.x,dy=e.clientY-P.drag.y;P.ry=dx*.00035;P.rx=dy*.00035;P.dx=(P.dx||0)+dx;P.dy=(P.dy||0)+dy;P.drag.x=e.clientX;P.drag.y=e.clientY;}
  ring.classList.toggle('big',!!e.target.closest('a,button,input,summary,#cmp,.gal,.pad'));},{passive:true});
document.addEventListener('pointerleave',()=>P.in=false);
// drag on empty space spins the star field
addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button||e.target.closest('a,button,input,aside,.pad,.gal,#cmp,#tilt,p,h1,h2,h3,dd,dt,dialog'))return;
  P.drag={x:e.clientX,y:e.clientY};document.body.style.userSelect='none';});
addEventListener('pointerup',()=>{P.drag=null;document.body.style.userSelect='';});
addEventListener('scroll',()=>{
  const y=scrollY,hp=Math.min(y/hero.offsetHeight,1);hero.style.setProperty('--hp',hp.toFixed(3));hero.style.setProperty('--ho',Math.max(0,1-Math.max(0,hp-.12)/.42).toFixed(3));top.classList.toggle('solid',y>40);
  rail.style.setProperty('--p',(y/(document.documentElement.scrollHeight-innerHeight)*100)+'%');},{passive:true});

// ---- blueprint compare + rear tilt ----
const cmp=$('cmp');$('cmpr').oninput=e=>cmp.style.setProperty('--c',e.target.value+'%');
const tilt=$('tilt'),card=tilt.querySelector('.card');
tilt.onpointermove=e=>{if(reduce)return;const r=tilt.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;card.style.setProperty('--ry',x*16+'deg');card.style.setProperty('--rx',-y*12+'deg');};
tilt.onpointerleave=()=>{card.style.setProperty('--ry','0deg');card.style.setProperty('--rx','0deg');};

// ---- gallery: drag to scroll, buttons, keys ----
const gal=$('gal');let gd=null;
gal.onpointerdown=e=>{if(e.pointerType!=='mouse')return;gd={x:e.clientX,s:gal.scrollLeft,v:0,moved:false};};
addEventListener('pointermove',e=>{if(!gd)return;const dx=e.clientX-gd.x;if(Math.abs(dx)>4){gd.moved=true;gal.classList.add('drag');}gal.scrollLeft=gd.s-dx;});
addEventListener('pointerup',()=>{if(!gd)return;gal.classList.remove('drag');const i=Math.round(gal.scrollLeft/(gal.firstElementChild.offsetWidth+16));gal.children[Math.min(i,gal.children.length-1)].scrollIntoView({behavior:'smooth',block:'nearest',inline:'start'});gd=null;});
const step=d=>gal.scrollBy({left:d*(gal.firstElementChild.offsetWidth+16),behavior:reduce?'auto':'smooth'});
$('gp').onclick=()=>step(-1);$('gn').onclick=()=>step(1);
gal.onkeydown=e=>{if(e.key==='ArrowRight'){step(1);e.preventDefault();}if(e.key==='ArrowLeft'){step(-1);e.preventDefault();}};

$('sheetb').onclick=()=>$('dlg').showModal();
$('dlg').onclick=e=>{if(e.target===$('dlg'))$('dlg').close();};

// ---- star field: one continuous space behind every section ----
const cv=$('field'),g=cv.getContext('2d');let W,H,DPR;
let s=11;const rnd=()=>(s=s*16807%2147483647)/2147483647;
const N=innerWidth<700?110:220, stars=[];
for(let i=0;i<N;i++){const u=rnd()*2-1,t=rnd()*Math.PI*2,r=Math.sqrt(1-u*u);stars.push({x:r*Math.cos(t),y:u,z:r*Math.sin(t),c:rnd()<.08?'255,154,31':'63,210,255',b:.35+rnd()*.65,sx:0,sy:0,d:0});}
function size(){DPR=Math.min(devicePixelRatio,2);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;g.setTransform(DPR,0,0,DPR,0,0);placeRail();}
size();addEventListener('resize',size);
const hx=$('hx'),hy=$('hy'),hv=$('hv');
function frame(){
  const dy=scrollY-P.lastY;P.lastY=scrollY;P.scrollV+=(dy-P.scrollV)*.15;
  if(!P.drag){P.rx+=(.0002-P.rx)*.02;P.ry+=(.0005-P.ry)*.02;}
  P.sx+=(P.x-P.sx)*.12;P.sy+=(P.y-P.sy)*.12;
  const rx=P.rx+P.scrollV*.00012,ry=P.ry,cx=Math.cos(rx),sxn=Math.sin(rx),cyr=Math.cos(ry),syn=Math.sin(ry);
  const R=Math.max(W,H)*.75,ox=W/2+(P.sx-W/2)*-.04,oy=H/2+(P.sy-H/2)*-.04,warp=Math.min(Math.abs(P.scrollV)*.9,40)*Math.sign(P.scrollV);
  g.clearRect(0,0,W,H);
  const near=[];
  for(const p of stars){
    let x=p.x*cyr-p.z*syn,z=p.x*syn+p.z*cyr,y=p.y*cx-z*sxn;z=p.y*sxn+z*cx;p.x=x;p.y=y;p.z=z;
    const k=1.6/(2.4-z);p.sx=ox+x*R*k;p.sy=oy+y*R*k*.75;p.d=(z+1)/2;
    if(p.sx<-50||p.sx>W+50||p.sy<-50||p.sy>H+50)continue;
    const a=p.b*(.25+p.d*.75);g.strokeStyle=g.fillStyle=`rgba(${p.c},${a})`;
    if(Math.abs(warp)>2){g.lineWidth=.6+p.d*1.4;g.beginPath();g.moveTo(p.sx,p.sy);g.lineTo(p.sx,p.sy-warp*p.d);g.stroke();}
    else{g.beginPath();g.arc(p.sx,p.sy,.4+p.d*1.5,0,7);g.fill();}
    if(P.in){const q=Math.hypot(p.sx-P.sx,p.sy-P.sy);if(q<170)near.push([p,q]);}
  }
  // constellation: stars near the pointer link to it and to each other
  g.lineWidth=1;
  for(let i=0;i<near.length;i++){const [a,q]=near[i];
    g.strokeStyle=`rgba(63,210,255,${(1-q/170)*.55})`;g.beginPath();g.moveTo(a.sx,a.sy);g.lineTo(P.sx,P.sy);g.stroke();
    for(let j=i+1;j<near.length;j++){const b=near[j][0],d=Math.hypot(a.sx-b.sx,a.sy-b.sy);if(d<110){g.strokeStyle=`rgba(63,210,255,${(1-d/110)*.3})`;g.beginPath();g.moveTo(a.sx,a.sy);g.lineTo(b.sx,b.sy);g.stroke();}}}
  ring.style.transform=`translate(${P.sx}px,${P.sy}px)`;
  hero.style.setProperty('--mx',((W/2-P.sx)/W*24).toFixed(1)+'px');hero.style.setProperty('--my',((H/2-P.sy)/H*16).toFixed(1)+'px');
  hx.textContent=String(Math.round(P.sx)).padStart(4,'0');hy.textContent=String(Math.round(P.sy)).padStart(4,'0');hv.textContent=(Math.abs(P.scrollV)/40+Math.hypot(P.rx,P.ry)*200).toFixed(2);
  if(!reduce)requestAnimationFrame(frame);
}
frame();
addEventListener('load',placeRail);
