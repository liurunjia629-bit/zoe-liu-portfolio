(()=>{
const modes=[[50,32,'暂时放下手边的事。亮度固定在 50%，冷暖由你决定。'],[15,78,'趴在桌上小睡一会儿。亮度固定在 15%，可以再调暖一点。'],[43,50,'回到屏幕前。冷暖固定在中间值，按桌面环境调整亮度。'],[65,62,'想自己掌握光线？两个滑块都可以调节，随时查看变化。']];
let selected=0;
const sources=['calm','sleep','eye','lit'].map(name=>'assets/ms/'+name+'.webp');
const buttons=[...document.querySelectorAll('.choices button')],l=document.querySelector('#lum'),w=document.querySelector('#warmth'),screen=document.querySelector('.light-view');
function paint(){
 const k=+w.value-modes[selected][1];
 l.previousElementSibling.querySelector('output').textContent=l.value+'%';
 w.previousElementSibling.querySelector('output').textContent=w.value+'%';
 screen.style.setProperty('--color',k>0?'#ffab61':'#88c5ff');
 screen.style.setProperty('--strength',Math.abs(k)/60);
 screen.style.setProperty('--power',1+(Number(l.value)-modes[selected][0])*.009);
}
function select(i){
 const changed=selected!==i;selected=i;
 buttons.forEach((el,j)=>el.setAttribute('aria-pressed',j===i));
 const picture=document.querySelector('#modeImage');
 if(changed||picture.complete&&!picture.naturalWidth){
  const next=new Image();next.src=sources[i];
  next.decode().then(()=>{
   if(selected!==i)return;
   if(changed)window.msDissolve(picture);picture.src=next.src;picture.alt=buttons[i].textContent+'模式工位效果';
  }).catch(()=>{if(selected===i){picture.alt='灯光效果预览暂不可用';}});
 }
 document.querySelector('#modeName').textContent=buttons[i].textContent+'模式';
 l.disabled=i<2;w.disabled=i===2;
 [l.value,w.value,document.querySelector('#light-copy').textContent]=modes[i];paint();if(changed)window.msEnter(document.querySelector('#light-copy'),7,420)
}
buttons.forEach((el,i)=>el.onclick=()=>select(i));
l.oninput=w.oninput=paint;select(0);
const warm=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)return;warm.disconnect();
 for(const src of sources){const img=new Image();img.fetchPriority='low';img.src=src}
},{rootMargin:'500px'});warm.observe(screen);
})();
