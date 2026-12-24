(()=>{
const $=s=>document.querySelector(s), root=$('#msScreen'), phone=$('#msPhone'), model=$('#model'),fallback=$('#fallback');
const asset=k=>k.replace(/^assets\/(occupied-v3|scan)\.webp$/, 'assets/quick/$1.webp').replace('assets/park.jpg','assets/quick/park.webp');
const files=['calm','sleep','eye','lit'],names=['平缓','睡眠','护眼','自定义'],defaults=[[50,32],[15,78],[43,50],[65,62]];
const iconPaths={scan:'M8 3H5Q3 3 3 5V8 M16 3H19Q21 3 21 5V8 M8 21H5Q3 21 3 19V16 M16 21H19Q21 21 21 19V16 M2 12H22',home:'M2 11 12 2 22 11 M5 11V21H10V15H14V21H19V11',person:'M12 12A4.6 4.6 0 1 1 12 2.8A4.6 4.6 0 1 1 12 12M3 21C3 10 21 10 21 21Z',back:'M15 4 7 12 15 20',next:'M9 4 17 12 9 20',clock:'M12 21A9 9 0 1 1 12 3A9 9 0 1 1 12 21M12 7V12L16 14',check:'M4 12 10 18 20 6',sun:'M12 17A5 5 0 1 1 12 7 A5 5 0 1 1 12 17 M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.4 6.4M17.6 17.6L19 19M5 19L6.4 17.6M17.6 6.4L19 5',moon:'M20 15A9 9 0 0 1 9 4A9 9 0 1 0 20 15Z',eye:'M2 12Q12 -4 22 12Q12 28 2 12ZM12 15A3 3 0 1 1 12 9A3 3 0 1 1 12 15',tune:'M3 6H9M13 6H21M3 12H14M18 12H21M3 18H6M10 18H21M10 4V8M16 10V14M8 16V20',pin:'M12 22C-11 0 35 0 12 22ZM12 12A2 2 0 1 1 12 8A2 2 0 1 1 12 12',info:'M12 21A9 9 0 1 1 12 3A9 9 0 1 1 12 21M12 11V16M12 7V7.5'};
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+iconPaths[k]+'"/></svg>';
const btn=(key,str,cls='',attrs='')=>'<button class="'+cls+'" data-act="'+key+'" '+attrs+'>'+str+'</button>';
const pad=v=>String(v).padStart(2,'0'), clock=seconds=>pad(Math.floor(seconds/60))+':'+pad(Math.floor(seconds%60));
const motion=()=>!matchMedia('(prefers-reduced-motion:reduce)').matches;
const img=name=>asset('assets/ms/'+name+'.webp');
let seat,screen,mode,minutes,bright,temp,preview,member,waitUntil,remind,history,action,start,elapsed,cancelAt,guide;
let toastTimer,frameId,render3D,showing=false;
root.innerHTML='<div class="m-device"><div class="m-clock"><b></b><i></i><svg viewBox="0 0 71 14" aria-hidden="true"><path d="M1 12V9h3v3zM6 12V7h3v5zM11 12V4h3v8zM16 12V1h3v11zM24 4Q33 -3 42 4L40 6Q33 1 26 6ZM27 7Q33 2 39 7L37 9Q33 6 29 9ZM30 10Q33 8 36 10L33 13ZM48 2h19v10H48zm21 3h2v4h-2z"/></svg></div><div class="m-head"></div><div class="m-main"></div><div class="m-tabs"></div><div class="m-msg" role="status"></div><div class="m-island"></div></div>';
const body=$('.m-main'),notice=$('.m-msg'),bar=$('.m-head'),tabs=$('.m-tabs');
function toast(s){clearTimeout(toastTimer);notice.innerText=s;notice.classList.add('visible');toastTimer=setTimeout(()=>notice.classList.remove('visible'),2600)}
function setMode(i){mode=i;[bright,temp]=defaults[i]}
const busy=()=>waitUntil>performance.now(),locked=()=>busy()&&seat[0]==='B';
function reset(){
 seat='A2';minutes=15;member=false;action='';screen='';elapsed=0;guide=0;preview=true;setMode(0);waitUntil=Infinity;remind=false;history=[];notice.classList.remove('visible');go('home')
}
function seatRow(id){
 let taken=id==='B'&&busy();
 return '<div class="m-row '+(taken?'taken':'')+'"><div class="m-pair"><b>'+id+' 排</b><span>'+(taken?'B3 使用中 · 约 <em class="m-wait">20</em> 分钟':'设备空闲')+'</span></div><div class="m-seats">'+[1,2,3].map(n=>btn(id+n,id+n+(taken&&n===3?'<small>占用</small>':''),'','aria-pressed="'+(seat===id+n)+'"')).join('')+'</div></div>'
}
function home(){
 return '<div class="m-photo"><img loading="lazy" decoding="async" src="'+asset('assets/occupied-v3.webp')+'" alt=""><div><strong>'+(member?'zoey，你好':'你好，欢迎使用')+'</strong><span>'+icon('pin')+' 共享办公区　·　01 号桌</span></div></div>'+
 '<div class="m-title"><strong>我的工位</strong>'+btn('scan',icon('scan')+'模拟扫码','m-scan')+'</div>'+
 '<div class="m-section">'+seatRow('A')+seatRow('B')+'</div>'+
 '<div class="m-helper">'+(locked()?'B 排共用一只罩，可等候或换到 A 排。':'每排共用一只罩，点选你所在的座位。')+'</div>'+
 (locked()?btn('remind',remind?'已开启提醒 · 点击取消':'空闲时提醒我','m-cta'):btn('modes',seat+'　进入控制台 '+icon('next'),'m-cta'))
}
function slider(key,title,v,fixed){
 return '<label class="m-range"><span>'+title+'</span><input type="range" aria-label="'+title+'" data-slider="'+key+'" min="0" max="100" value="'+v+'" '+(fixed?'disabled':'')+'><output>'+v+'%</output></label>'
}
function controls(){
 return '<div class="m-title"><strong>灯光控制台</strong>'+btn('home',icon('pin')+seat+' · 换座','m-link')+'</div>'+
 '<div class="m-preview"><img alt="灯光预览" src="'+img(files[mode])+'"><i></i>'+btn('preview','预览 <span></span>','','aria-pressed="'+preview+'"')+'</div>'+
 '<div class="m-picks">'+names.map((n,i)=>btn('mode'+i,icon(['sun','moon','eye','tune'][i])+n,'','aria-pressed="'+(mode===i)+'"')).join('')+'</div>'+
 '<div class="m-section m-sliders">'+slider('bright','亮度',bright,mode<2)+slider('temp','冷暖',temp,mode===2)+'</div>'+
 '<div class="m-pair"><b>使用时长</b><span>到时自动归位</span></div><div class="m-minutes">'+[10,15,30,45].map(v=>btn('min'+v,v+' 分钟','','aria-pressed="'+(minutes===v)+'"')).join('')+'</div>'+
 btn('check','呼叫隐私罩','m-cta')
}
function info(){return '<div class="m-facts"><span>'+seat+' 工位</span><span>'+names[mode]+'模式</span><span>'+minutes+' 分钟</span></div>'}
function confirmView(){
 return '<div class="m-title"><strong>确认呼叫</strong></div><canvas width="640" height="400" class="m-checkimg" aria-label="所选工位预览"></canvas>'+info()+
 '<div class="m-section m-tips"><b>请先检查桌面</b><div>确认你坐在 '+seat+'，移开吊罩下方的高物，提醒身边的同事留意移动中的罩体。</div></div>'+
 btn('start','已确认，开始呼叫','m-cta')+btn('modes','返回调整','m-text')
}
function profile(){
 return '<div class="m-title"><strong>我的</strong></div><div class="m-user"><i>'+icon('person')+'</i><div><b>'+(member?'zoey':'访客')+'</b><span>'+(member?'体验账号　·　LV.1':'不登录也可使用')+'</span></div>'+btn('login',member?'退出':'模拟登录','m-link')+'</div>'+
 '<div class="m-section m-log"><div class="m-pair"><b>本次使用记录</b><span>'+history.length+' 次</span></div>'+(history.length?history.map(h=>'<div class="m-entry">'+icon('clock')+h+'</div>').join(''):'<div class="m-entry">结束使用后，记录会出现在这里。</div>')+'</div>'+
 '<div class="m-section">'+btn('guide',icon('sun')+'健康指南'+icon('next'),'m-list')+btn('about',icon('info')+'关于公司'+icon('next'),'m-list')+'</div><div class="m-helper">记录仅保留至本次演示结束</div>'
}
function article(){
 const about=screen==='about';
 return '<div class="m-title"><strong>'+(about?'关于公司':'健康指南')+'</strong></div><img class="m-article" src="'+img(about?'company':'guide'+(guide+1))+'" alt=""><div class="m-tips"><b>'+(about?'MAGIC SECRET':['给午餐留点时间','给自己倒杯水','忙碌时的加餐'][guide])+'</b><div>'+(about?'我们关注共享办公中的个人空间，希望每个人在协作之余，都能拥有一段不被打扰的时间。':['暂时合上电脑，坐下来慢慢享用午餐。','工作间隙，起身走到茶水间，给自己接一杯水。','为下午的工作留一份喜欢的水果，也给自己留一点休息时间。'][guide])+'</div></div>'+(about?'':'<div class="m-pair">'+btn('prev',icon('back')+'上一条','m-link')+(guide+1)+' / 3'+btn('next','下一条'+icon('next'),'m-link')+'</div>')
}
function scanning(){return '<div class="m-reader"><img src="'+asset('assets/scan.webp')+'" alt="桌面工位码"><div><i></i></div></div><div class="m-title"><strong>对准桌边的工位码</strong></div><div class="m-helper">演示仅模拟识别，不会开启相机</div>'+btn('matched','模拟识别 A2','m-cta')+btn('home','手动选择工位','m-text')}
function session(){
 return '<div class="m-title"><strong id="m-action"></strong><span>'+seat+' 工位</span></div><div class="m-session"><canvas width="600" height="390"></canvas><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="55" pathLength="100"/><circle cx="60" cy="60" r="55" pathLength="100" stroke-dasharray="100"/></svg><strong></strong><span></span></div>'+info()+'<div class="m-helper" id="m-status"></div>'+btn('stop','提前结束','m-cta')
}
function done(){
 return '<div class="m-finish">'+icon('check')+'</div><div class="m-center"><strong>已回到桌端</strong><div>'+seat+' 的使用已结束，'+seat[0]+' 排可以再次呼叫。</div></div>'+btn('home','回到首页','m-cta')+btn('profile','查看记录','m-text')
}
function applyTone(){
 const box=$('.m-preview');if(!box)return;
 const diff=temp-defaults[mode][1];
 box.style.setProperty('--tint',diff>0?'#ff984b':'#65beff');
 box.style.setProperty('--tone',Math.abs(diff)/105);
 box.style.setProperty('--power',Math.max(.25,1+(bright-defaults[mode][0])*.012));
 box.classList.toggle('off',!preview);
}
function go(key){
 if(action)key='session';
 if(key==='modes'&&locked()){toast('B 排正在使用，请先选择空闲的工位');key='home'}
 const prior=screen;screen=key;
 const parent=({scan:'home',check:'modes',about:'profile',guide:'profile',modes:'home'})[key];
 bar.innerHTML=(parent?btn(parent,icon('back'),'','aria-label="返回"'):key==='home'?btn('scan',icon('scan'),'','aria-label="扫描工位码"'):'<span></span>')+'<b>MAGIC SECRET</b>'+btn('more','<span>•••</span><i></i>','m-capsule','aria-label="更多操作"');
 tabs.hidden=!['home','modes','profile'].includes(key);
 tabs.innerHTML=['home','modes','profile'].map((k,i)=>btn(k,(i===1?'<svg class="m-mark" viewBox="0 0 42 28"><path d="M2 26Q4 2 21 2T40 26"/><path d="M14 25 21 13 28 25Z"/></svg>':icon(i?'person':'home'))+['首页','控制台','我的'][i],'','aria-pressed="'+(key===k)+'"')).join('');
 body.innerHTML=({home,scan:scanning,modes:controls,profile,check:confirmView,session,done,guide:article,about:article})[key]();body.scrollTop=0;
 body.className='m-main m-'+key+'-view';applyTone();
 if(prior&&prior!==key)window.msEnter(body,12,380);
 update();
}
function menu(){
 const pop=document.createElement('div');pop.className='m-pop';
 pop.innerHTML='<div><strong>MAGIC SECRET</strong><span>设备交互演示　·　仅限本机</span>'+(action?'':btn('profile','个人中心')+btn('home','回到首页'))+btn('dismiss','取消')+'</div>';root.append(pop);
}
root.addEventListener('click',e=>{
 const b=e.target.closest('button'),key=b?.dataset.act;
 root.querySelector('.m-pop')?.remove();if(!key||key==='dismiss')return;
 if(key==='more'){menu();return}
 if(key==='stop'&&['move','down','using'].includes(action)){stop();return}
 if(action)return;
 if(/^[AB][1-3]$/.test(key)){
   if(key[0]==='B'&&waitUntil===Infinity)waitUntil=performance.now()+20000;
   seat=key;go('home');return
 }
 if(key.startsWith('mode')&&key!=='modes'){
   const i=+key.slice(-1);if(mode===i)return;
   setMode(i);go('modes');window.msEnter($('.m-preview img'),4,400);return
 }
 if(key.startsWith('min')){minutes=+key.slice(3);body.querySelectorAll('.m-minutes button').forEach(el=>el.setAttribute('aria-pressed',el===b));return}
 switch(key){
 case 'matched':seat='A2';go('home');toast('已识别 01 号桌 · A2');break;
 case 'login':member=!member;go('profile');toast(member?'已进入体验账号':'已退出体验账号');break;
 case 'remind':remind=!remind;go('home');toast(remind?'已开启本页空闲提醒':'已取消提醒');break;
 case 'preview':preview=!preview;b.setAttribute('aria-pressed',preview);applyTone();break;
 case 'prev':case 'next':guide=(guide+(key==='prev'?2:1))%3;go('guide');window.msEnter($('.m-article'),6,340);break;
 case 'start':if(locked()){go('home');return}action='move';start=performance.now();elapsed=0;go('session');if(!frameId)tick();break;
 default:go(key)
 }
});
root.oninput=e=>{let s=e.target;if(!s.dataset.slider)return;if(s.dataset.slider==='bright')bright=+s.value;else temp=+s.value;s.nextElementSibling.textContent=s.value+'%';applyTone();draw()};
const phase={move:'高位横移',down:'垂直降下',using:'使用中',up:'正在抬升',return:'返回桌端'};
let slide=0,drop=0,prevSlide,prevDrop;
const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x));
function stop(){prevSlide=slide;prevDrop=drop;cancelAt=performance.now();action=drop>0?'up':'return';update();if(!frameId)frameId=requestAnimationFrame(loop)}
function tick(){
 let now=performance.now();
 if(waitUntil&&waitUntil<=now){
   waitUntil=0;if(screen==='home')go('home');else draw();
   if(remind)toast('B 排已空闲，可回首页选择工位');remind=false
 }
 if(action){
  const prior=action;let d=(now-start)/1000;
  if(action==='up'||action==='return'){
   d=(now-cancelAt)/1000;drop=prevDrop*(1-smooth(d/1.65));slide=prevSlide*(1-smooth((d-(prevDrop>0?1.65:0))/1.85));
   if(drop===0)action='return';
   if(slide===0&&drop===0){history.unshift(seat+'　'+names[mode]+'模式　'+(elapsed>0?clock(elapsed*60):'已取消'));action='';go('done');return}
  }else{
    slide=smooth(d/1.85);drop=smooth((d-1.85)/1.65);
    action=d<1.85?'move':d<3.5?'down':'using';elapsed=Math.max(0,d-3.5);
    if(elapsed>=minutes){elapsed=minutes;stop();return}
  }
  update(prior!==action||action!=='using')
 }
 if(showing&&!frameId&&action&&action!=='using'&&motion())frameId=requestAnimationFrame(loop)
}
function loop(){frameId=null;tick()}
function write(el,text){if(el.textContent!==text)el.textContent=text}
function update(redraw=true){
 let status=locked()?'B 排使用中':'桌端待机',hint=locked()?'可开启空闲提醒，或更换工位':'扫码或选择所在座位';
 if(screen==='modes'||screen==='check')hint='选择灯光、时长并确认呼叫';
 if(screen==='done')hint='已归位，等待下一次呼叫';
 if(action){
   status=phase[action];hint=({move:'沿轨道移到 '+seat+' 上方',down:'请留意头顶，保持坐姿',using:'计时中，可随时提前结束',up:'罩体升高后将返回桌端',return:'归位后开放同排呼叫'})[action];
   write($('#m-action'),status);write($('#m-status'),hint);
   let run=action==='using',ending=action==='up'||action==='return';
   const output=$('.m-session strong');write(output,run?clock(Math.ceil((minutes-elapsed)*60)):seat);
   write($('.m-session span'),run?'剩余时间':status);
   $('.m-session circle+circle').style.strokeDashoffset=run?elapsed*100/minutes:100-50*(drop+slide);
   const stopBtn=$('[data-act="stop"]');stopBtn.disabled=ending;write(stopBtn,ending?'正在归位':run?'提前结束':'取消呼叫')
 }
 write($('#phase'),status);write($('#hint'),hint);write($('#deskTag'),'01 号桌　/　'+seat);
 write($('.lab-title h3'),locked()?'B 排的罩正在使用':'在 '+seat+' 呼叫隐私罩');
 if(redraw)draw()
}
function draw(){
 if(!showing)return;
 if(render3D){
   render3D({seat,slide,drop,temp,bright,busy:busy(),angle:seat[0]==='B'?-2.78:.36,pitch:.29,zoom:.94});
 }else{const f=asset('assets/'+(drop>.3?'lowered':slide>.45?'above':'park')+'.jpg');if(fallback.getAttribute('src')!==f)fallback.src=f}
 const canvas=$('.m-session canvas,.m-checkimg');
 if(canvas){const src=render3D?model:fallback;if(!render3D&&(!fallback.complete||!fallback.naturalWidth))return;const ctx=canvas.getContext('2d'),{width:w,height:h}=canvas;ctx.clearRect(0,0,w,h);const scale=Math.min(w/src.width,h/src.height);ctx.drawImage(src,(w-scale*src.width)/2,(h-scale*src.height)/2,scale*src.width,scale*src.height)}
}
// Keep the phone interactive while the workstation and shared renderer arrive.
let mounting=false;
async function prepareStudio(){
 if(render3D||mounting)return;
 mounting=true;
 try{
  const studio=await import('./studio.js?v=fast1');
  if(!showing)return;
  render3D=studio.mount(model);fallback.hidden=true;draw()
 }catch{fallback.hidden=false}finally{mounting=false}
}
const observer=new IntersectionObserver(([e])=>{
 showing=e.isIntersecting;
 if(showing){time();draw();prepareStudio()}
},{rootMargin:'460px'});
observer.observe(model);
window.addEventListener('online',()=>{if(showing)prepareStudio()});
fallback.onload=()=>{if(!render3D)draw()};
new ResizeObserver(()=>draw()).observe(model);
$('#reset').onclick=()=>{slide=drop=0;root.querySelector('.m-pop')?.remove();reset()};
document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{
 root.querySelector('.m-pop')?.remove();
 if(action)toast('当前呼叫仍在进行');
 else{if(b.dataset.jump==='modes'&&locked())seat='A2';go(b.dataset.jump)}
 (innerWidth<=715?phone:$('#demo')).scrollIntoView({block:innerWidth<=715?'center':'start',behavior:motion()?'smooth':'instant'})
});
function time(){
 if(document.hidden||(!showing&&!action&&!Number.isFinite(waitUntil)))return;
 const d=new Date(),stamp=pad(d.getHours())+':'+pad(d.getMinutes());write($('.m-clock b'),stamp);
 const w=$('.m-wait');if(w&&waitUntil!==Infinity)w.textContent=Math.max(1,Math.ceil((waitUntil-performance.now())/1000));
 if(!frameId)tick()
}
reset();time();setInterval(time,250)
})();
