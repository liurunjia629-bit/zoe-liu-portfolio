(()=>{
const $=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
const menu=$('.menu'),nav=$('nav'),links=all('nav a');
function toggle(open){menu.setAttribute('aria-expanded',open);nav.classList.toggle('open',open)}
menu.onclick=()=>toggle(!nav.classList.contains('open'));
document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
function read(){
 const active=links.filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.35).pop()||links[0];
 if(!active.hasAttribute('aria-current'))links.forEach(a=>{if(a===active)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
 $('#read').style.transform='scaleX('+Math.min(1,scrollY/(document.documentElement.scrollHeight-innerHeight))+')'
}
addEventListener('scroll',read,{passive:true});addEventListener('resize',read);read();
const trailer=$('#trailer'),scrub=$('#seek'),vol=$('#volume'),toggleFilm=$('#toggleFilm');
let pausedByUser=false,inView=false;
function icon(){
 $('#overview').classList.toggle('is-playing',!trailer.paused);
 toggleFilm.innerHTML=trailer.paused?'<svg><use href="#play"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3"/></svg>';
 toggleFilm.setAttribute('aria-label',trailer.paused?'继续播放':'暂停短片');
 vol.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round"><path d="M3 9h4l5-4v14l-5-4H3z"/><path d="'+(trailer.muted?'m16 10 5 5m0-5-5 5':'M16 9q3 3 0 6M19 6q6 6 0 12')+'"/></svg>';
 vol.setAttribute('aria-label',trailer.muted?'开启声音':'静音');
}
function playTrailer(){trailer.play().catch(icon)}
function progress(){
 scrub.value=trailer.currentTime;scrub.style.setProperty('--t',(trailer.currentTime/42*100)+'%');
 $('.filmbar time').textContent='00:'+String(Math.floor(trailer.currentTime)).padStart(2,'0');
}
trailer.onplay=trailer.onpause=trailer.onvolumechange=icon;
trailer.addEventListener('pause',progress);
trailer.ontimeupdate=progress;
trailer.addEventListener('error',()=>{
 if(!trailer.currentSrc.endsWith('/quick/film.mp4'))return;
 trailer.src='assets/premiere.mp4';if(inView&&!pausedByUser)playTrailer()
});
trailer.onclick=toggleFilm.onclick=()=>{pausedByUser=!trailer.paused;if(pausedByUser)trailer.pause();else playTrailer()};
vol.onclick=()=>{trailer.muted=!trailer.muted;if(!pausedByUser)playTrailer()};
$('#full').onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen();
 else if($('#overview').requestFullscreen)$('#overview').requestFullscreen().catch(()=>{trailer.controls=true});
 else if(trailer.webkitEnterFullscreen)trailer.webkitEnterFullscreen();else trailer.controls=true;
};
scrub.oninput=()=>{trailer.currentTime=+scrub.value;progress()};
new IntersectionObserver(([entry])=>{inView=entry.isIntersecting&&entry.intersectionRatio>=.04;if(!inView)trailer.pause();else if(!pausedByUser&&!document.hidden)playTrailer()},{threshold:0.04}).observe(trailer);
document.addEventListener('visibilitychange',()=>{if(document.hidden)trailer.pause();else if(inView&&!pausedByUser)playTrailer()});
icon();progress();
if(location.hash==='#archive')requestAnimationFrame(()=>$('#archive').scrollIntoView({behavior:'instant'}));


const scenes=[['独自整理思路','保留桌面照明，减少余光里的干扰。'],['把午后留给自己','调暗灯光，趴在熟悉的桌上休息片刻。']];
const less=matchMedia('(prefers-reduced-motion: reduce)');
const canMove=()=>!less.matches&&typeof Element.prototype.animate==='function';
const glide='cubic-bezier(.22,.78,.25,1)';
const entering=new WeakMap();
window.msEnter=(el,y=10,duration=480,delay=0)=>{
 if(!el||!canMove())return;
 entering.get(el)?.cancel();
 const effect=el.animate([{opacity:0,transform:'translateY('+y+'px)'},{opacity:1,transform:'none'}],{duration,easing:glide,delay,fill:'backwards'});
 entering.set(el,effect);
};
function dissolve(old,next,duration=370){
 old.classList.add('ms-outgoing');
 old.setAttribute('aria-hidden','true');old.inert=true;
 const fade=()=>{
  if(!old.isConnected)return;
  const anim=old.animate([{opacity:1},{opacity:0}],{duration,easing:'cubic-bezier(.33,0,.17,1)'});
  anim.onfinish=anim.oncancel=()=>old.remove()
 };
 if(next?.decode&&!next.complete)next.decode().then(fade,fade);else fade();
}
window.msDissolve=picture=>{
 if(!canMove()||!picture.complete||!picture.naturalWidth)return;
 const parent=picture.parentNode;
 parent.querySelector('.ms-outgoing')?.remove();
 const prev=picture.cloneNode(false);prev.removeAttribute('id');prev.removeAttribute('loading');
 parent.insertBefore(prev,picture.nextElementSibling);
 prev.classList.add('ms-outgoing');
 queueMicrotask(()=>dissolve(prev,picture,550));
};
function moveToStep(time){
 travel.pause();
 if(canMove()&&travel.readyState>=2&&!travel.seeking&&Math.abs(travel.currentTime-time)>.05){
  const prev=document.createElement('canvas');
  prev.width=travel.videoWidth;prev.height=travel.videoHeight;
  prev.getContext('2d').drawImage(travel,0,0);
  prev.className='travel-previous';prev.setAttribute('aria-hidden','true');
  travel.parentElement.querySelector('.travel-previous')?.remove();
  travel.after(prev);
  const fallback=setTimeout(()=>prev.remove(),1200);
  travel.addEventListener('seeked',()=>{
   clearTimeout(fallback);dissolve(prev,null,470)
  },{once:true})
 }
 if(!travel.readyState){travel.preload='auto';travel.load()}
 travel.currentTime=time;state()
}
// Each view starts with its own embedded preview. Only replace it with decoded pixels.
const sceneFiles=new Map();
window.msPhoto=(key,urgent=false)=>{
 const pending=sceneFiles.get(key);
 if(pending){
  if(urgent)pending.fetchPriority='high';
  return;
 }
 const img=new Image();
 sceneFiles.set(key,img);
 img.fetchPriority=urgent?'high':'low';
 const targets=all('[data-scene="'+key+'"]');
 const src='assets/quick/'+key+'.webp';
 const upgrade=async()=>{
  for(const file of [src,'assets/'+key+'.webp']){
   try{
    img.src=file;
    await img.decode();
    if(!img.naturalWidth)continue;
    for(const view of targets)view.src=img.src;
    return;
   }catch{/* The embedded photo remains usable, even if both requests fail. */}
  }
  sceneFiles.delete(key);
 };
 upgrade();
};
const photos=new IntersectionObserver(entries=>{
 for(const e of entries)if(e.isIntersecting){
  window.msPhoto(e.target.dataset.scene);
 }
},{rootMargin:'600px'});
all('img[data-scene]').forEach(el=>{
 const fallback=el.getAttribute('src');
 el.addEventListener('error',()=>{
  if(el.getAttribute('src')===fallback)return;
  sceneFiles.delete(el.dataset.scene);
  el.src=fallback;
 });
 photos.observe(el);
});
window.addEventListener('online',()=>{
 all('img[data-scene]').forEach(el=>{
  const r=el.getBoundingClientRect();
  if(r.bottom>0&&r.top<innerHeight)window.msPhoto(el.dataset.scene);
 });
});

const sceneButtons=all('.scene .switch button'),pictures=all('.scene img');
let requested=0;
sceneButtons.forEach((b,i)=>b.onclick=async()=>{
 if(i===requested){window.msPhoto(pictures[i].dataset.scene,true);return;}
 requested=i;
 window.msPhoto(pictures[i].dataset.scene,true);
 if(i!==requested)return;
 pictures.forEach((im,j)=>im.setAttribute('aria-hidden',i!==j));
 sceneButtons.forEach((bu,j)=>bu.setAttribute('aria-pressed',i===j));
 $('.scene .switch').dataset.index=i;
 const parent=$('.scene-copy');
 const replace=()=>{
  if(i!==requested)return;
  $('#scene-title').textContent=scenes[i][0];$('#scene-sub').textContent=scenes[i][1];
  window.msEnter(parent,10,490)
 };
 parent.getAnimations().forEach(a=>a.cancel());
 if(canMove()){
  const fade=parent.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(-5px)'}],{duration:180,easing:'ease-out'});
  fade.onfinish=replace;
 }else replace()
});
if(canMove()&&'IntersectionObserver' in window){
 const intro=new IntersectionObserver(entries=>{
  for(const entry of entries)if(entry.isIntersecting){
   const el=entry.target;
   intro.unobserve(el);
   if(el.matches('.phones')){
    all('.phones .slab').forEach((item,i)=>window.msEnter(item,44,880,i*94));
   }else window.msEnter(el,23,780);
  }
 },{threshold:.08});
 all('.case-notes article,.diary,.criteria dl>div,.evolve article,.phones,.side-study,.blueprint,.visual-grid,.materials figure,.scenepair figure,.point-list article').forEach(el=>intro.observe(el));
}

const travel=$('#travel'),play=$('#transport'),steps=all('.steps button'),marks=[0,2.96,5.55,8.7];
function state(){
 const t=travel.currentTime;
 $('#progress').style.width=t*10+'%';
 steps.forEach((b,i)=>b.setAttribute('aria-pressed',i===(t<.35?0:t<3.02?1:t<6.1?2:3)))
}
function control(){
 const paused=travel.paused;
 play.setAttribute('aria-label',paused?'播放运行示意':'暂停运行示意');
 play.innerHTML=paused?'<svg><use href="#play"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3"/></svg>'
}
travel.onplay=travel.onpause=control;travel.ontimeupdate=state;
play.onclick=travel.onclick=()=>{if(travel.paused){travel.play().catch(()=>{})}else travel.pause()};
steps.forEach((b,i)=>b.onclick=()=>{moveToStep(marks[i])});
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
 const ob=new IntersectionObserver(([e])=>{if(e.isIntersecting){ob.disconnect();if(!travel.currentTime)travel.play().catch(()=>{})}},{threshold:.38});ob.observe(travel)
}
})();

(()=>{
const btns=[...document.querySelectorAll('.moments button')],fields=['tag','title','need','answer'].map(k=>document.getElementById('j-'+k));
const items=[fields.map(el=>el.textContent),['休息　/　收回视线','只想趴一小会儿，还要去找空房间吗？','午饭后只有十五分钟空档。离开座位要找地方，留在桌边又会在同事走过时下意识地抬头。','让罩体在原位降下，灯光调暗、调暖。预设十五分钟，醒来后也可以随时提前结束。'],['协作　/　重新开放','邻座想和我一起看下一版方案。','刚才挡住视线的边界，现在挡住了交流。下一个想用这只罩的人，也需要知道还要等多久。','把结束按钮留在计时页。罩体抬高并回到桌端，视线打开后，空闲提醒发给同排正在等候的人。']];
btns.forEach((b,i)=>b.onclick=()=>{
 window.msPhoto(document.querySelectorAll('.diary img')[i].dataset.scene,true);
 if(b.getAttribute('aria-pressed')==='true')return;
 btns.forEach((v,j)=>v.setAttribute('aria-pressed',i===j));
 fields.forEach((f,j)=>f.textContent=items[i][j]);
 document.querySelectorAll('.diary img').forEach((img,j)=>img.setAttribute('aria-hidden',j!==i));
 document.querySelector('.diary').style.setProperty('--step',i);
 window.msEnter(fields[0].parentElement,12,460)
});
})();
