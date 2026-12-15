const glyphs={P:['11110','10001','10001','11110','10000','10000','10000'],O:['01110','10001','10001','10001','10001','10001','01110'],R:['11110','10001','10001','11110','10100','10010','10001'],T:['11111','00100','00100','00100','00100','00100','00100'],F:['11111','10000','10000','11110','10000','10000','10000'],L:['10000','10000','10000','10000','10000','10000','11111'],I:['00100','00100','00100','00100','00100','00100','00100']};
document.querySelectorAll('.pixel-word').forEach(el=>{el.innerHTML=[...el.textContent.trim()].map(c=>`<span class="pixel-letter" aria-hidden="true"><svg viewBox="0 0 5 7">${glyphs[c].map((row,y)=>[...row].map((v,x)=>v==='1'?`<rect x="${x}" y="${y}" width="1.02" height="1.02" rx=".12"/>`:'').join('')).join('')}</svg></span>`).join('')});
const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-open');observer.unobserve(entry.target)}}),{threshold:.2});document.querySelectorAll('.reveal').forEach(el=>observer.observe(el));
const dialog=document.querySelector('#coming-dialog');document.querySelectorAll('.future').forEach(b=>b.addEventListener('click',()=>dialog.showModal()));document.querySelectorAll('.close-dialog,.close-action').forEach(b=>b.addEventListener('click',()=>dialog.close()));dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&matchMedia('(pointer:fine)').matches){document.querySelectorAll('[data-tilt]').forEach(el=>{el.addEventListener('pointermove',e=>{const r=el.getBoundingClientRect();el.style.transform=`perspective(1000px) rotateX(${-(e.clientY-r.top-r.height/2)/r.height*10}deg) rotateY(${(e.clientX-r.left-r.width/2)/r.width*14}deg)`});el.addEventListener('pointerleave',()=>el.style.transform='')})}

// The links keep their final hit areas; each file has its own magnification.
(() => {
  const stage = document.querySelector('.folder-stage');
  if (!stage) return;
  const main = stage.querySelector('.big-folder');
  const items = [...stage.querySelectorAll('.project-folder')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width:680px)');
  let points=[], bounds, pointer, frame=0, animations=[], shown=false;
  function measure() {
    bounds=stage.getBoundingClientRect();
    points=items.map(element=>{
      const box=element.getBoundingClientRect();
      return {x:box.left+box.width/2-bounds.left,y:box.top+box.height/2-bounds.top};
    });
  }
  function lens(target) {
    const small=narrow.matches;
    const dx=small ? .6 : .56, dy=small ? .55 : .62;
    const zoom=small ? .11 : .185;
    items.forEach((item,i)=>{
      const point=points[i];
      const d=target ? Math.hypot((point.x-target.x)/(bounds.width*dx),(point.y-target.y)/(bounds.height*dy)) : 3;
      const influence=Math.exp(-2.4*d*d);
      const focus=target && target.index===i;
      const scale=focus ? 1+zoom : 1+influence*zoom-(target?.index>=0 ? .022 : 0);
      const move=focus ? 0 : influence*(small ? 12 : 24);
      item.classList.toggle('highlight',!!focus);
      item.style.setProperty('--mag',reduced.matches?1:scale.toFixed(3));
      item.style.setProperty('--dx',(target&&!reduced.matches?move*(point.x-target.x)/bounds.width:0)+'px');
      item.style.setProperty('--dy',(target&&!reduced.matches?move*(point.y-target.y)/bounds.height:0)+'px');
    });
  }
  function clear() {
    cancelAnimationFrame(frame);
    frame=0;
    lens(null);
  }
  function track(e) {
    if(reduced.matches || (e.pointerType==='touch' && e.type==='pointermove' && !e.buttons)) return;
    pointer=e;
    if(frame) return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      bounds=stage.getBoundingClientRect();
      const x=pointer.clientX-bounds.left, y=pointer.clientY-bounds.top;
      const over=document.elementFromPoint(pointer.clientX,pointer.clientY)?.closest('.project-folder');
      lens({x,y,index:items.indexOf(over)});
    });
  }
  function stop(){
    animations.forEach(a=>a.cancel());
    animations=[];
    stage.classList.remove('opening');
    items.forEach(a=>a.style.removeProperty('visibility'));
  }
  function burst(replay=false){
    stop();
    shown=true;
    if(reduced.matches||!stage.animate)return;
    clear();
    measure();
    const center=main.getBoundingClientRect();
    const x=center.left+center.width/2-bounds.left;
    const y=center.top+center.height*.24-bounds.top;
    stage.classList.add('opening');
    const lead=replay?235:45;
    animations=items.map((item,i)=>{
      const offsetX=x-points[i].x, offsetY=y-points[i].y;
      const shift=(factor,size,angle)=>'translate(calc(-50% + '+(offsetX*factor)+'px),calc(-50% + '+(offsetY*factor)+'px)) rotate('+angle+'deg) scale('+size+')';
      const closed={transform:shift(1,.14,0),opacity:0};
      const open={transform:shift(0,1,0),opacity:1};
      const duration=850+lead+45*i;
      const keyframes=[
        ...(replay?[{...open,offset:0},{...closed,offset:215/duration}]:[]),
        {...closed,offset:(lead+45*i)/duration},
        {transform:shift(.86,.44,i%2?-9:9),opacity:1,offset:1-710/duration,easing:'cubic-bezier(.14,.7,.33,1)'},
        {transform:shift(-.022,1.035,0),opacity:1,offset:1-190/duration,easing:'ease-out'},
        {...open,offset:1}
      ];
      return item.animate(keyframes,{duration,fill:'backwards'});
    });
    animations[animations.length-1].onfinish=()=>stage.classList.remove('opening');
  }
  measure();
  new ResizeObserver(()=>{
    if(stage.classList.contains('opening') && (stage.clientWidth!==Math.round(bounds.width) || stage.clientHeight!==Math.round(bounds.height)))stop();
    measure();
    clear();
  }).observe(stage);
  if(!reduced.matches && 'IntersectionObserver' in window && stage.animate){
    items.forEach(a=>a.style.visibility='hidden');
    const watcher=new IntersectionObserver(entries=>{
      if(entries[0].isIntersecting){
        watcher.disconnect();
        if(!shown)burst();
      }
    },{rootMargin:'0px 0px -12% 0px'});
    watcher.observe(main);
  }else shown=true;
  main.addEventListener('click',()=>burst(shown));
  main.addEventListener('focus',()=>{if(!shown)burst()});
  stage.addEventListener('pointermove',track,{passive:true});
  stage.addEventListener('pointerdown',track,{passive:true});
  for(const type of ['pointerleave','pointercancel','focusout'])stage.addEventListener(type,clear);
  stage.addEventListener('focusin',e=>{
    if(!e.target.matches(':focus-visible')) return;
    const i=items.indexOf(e.target);
    if(i!==-1){stop();measure();lens({...points[i],index:i})}
  });
  // On touch, one tap still opens a project. A slide across the icons
  // previews them in turn without navigating or capturing vertical scroll.
  let start=null, dragged=false;
  stage.addEventListener('pointerdown',e=>{
    dragged=false;
    start=e.pointerType==='touch'?{x:e.clientX,y:e.clientY}:null;
  },{passive:true});
  stage.addEventListener('pointermove',e=>{
    if(start && Math.hypot(e.clientX-start.x,e.clientY-start.y)>12)dragged=true;
  },{passive:true});
  stage.addEventListener('pointerup',()=>{start=null},{passive:true});
  stage.addEventListener('click',e=>{
    if(dragged&&e.detail){e.preventDefault();e.stopPropagation()}
    dragged=false;
  },true);
  window.addEventListener('pageshow',e=>{if(e.persisted){stop();measure();clear()}});
  reduced.addEventListener('change',()=>{stop();shown=true;measure();clear()});
})();
