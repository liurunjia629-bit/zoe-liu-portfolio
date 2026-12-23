const objects=[
 // id, title, category, label, camera pitch/yaw and framing
 ['moto','双灯摩托','Motorcycle','红色包边沿着坐垫折下，再接上后悬架。转到正面，两只并排的圆灯藏在前叉之间。',.21,.59,.73,1.04,.50,.41,2.40],
 ['shoes','逐风者','Badminton shoe','给窄脚型球友设计的羽毛球鞋。拆开鞋底，看看足弓碳板、回收压缩 EVA 中底和橡胶外底的位置。',.32,.53,.76,1,.38,.58,2.30],
 ['ride','双轮平衡车','Hoverboard','低头看，左右踏板各自绕着中轴收窄。转到侧面，藏在外壳接缝里的红色灯带才露出来。',.51,.75,.81,1.02,.34,.30,2.35],
 ['pad','游戏手柄','Psistick','拇指落下的地方，一侧是圆形方向键，另一侧是四枚独立按键。拉开按键，看看它们和外壳的高低差。',1.05,.34,.75,.99,.39,.33,2.22],
 ['audio','透明音响','Speaker study','隔着琥珀色外罩，能看到一圈细密的旋纹。把外罩向上移，再转到背面看接口如何嵌入底座。',.14,-2.53,1.12,.94,1,.45,2.13],
 ['cup','旋纹随行杯','Travel cup','从杯口到杯底，透明的杯身只在手握处被包住。转动杯子，光会沿着斜向的握纹依次滑过。',.23,.42,1.10,1,1,.73,1.48],
 ['scent','芬芳器','Diffuser series','细长、正圆、椭圆，三个轮廓共用锥形底座的造型。转到侧面，可以看到弧形外壳之间的一道窄缝。',.12,-.26,.96,.94,.9,.27,2.6]
].map(([id,title,category,text,x,y,ratio,fit,h,expand,ground])=>({id,title,category,text,x,y,ratio,fit,h,expand,ground}))
const by=id=>document.getElementById(id),one=s=>document.querySelector(s)
const rail=by('index'),prints=by('prints'),preview=by('preview'),print=by('print')
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
const entries=objects.map((o,i)=>{
  const btn=document.createElement('button')
  btn.innerHTML='<img draggable="false" alt="" src="media/'+o.id+'-1-s.webp?v=light2"><span>'+o.title+'</span>'
  btn.onclick=()=>i===pos?by("open").click():choose(i);rail.append(btn);return btn
})
let pos=-1,controller,viewer,picture=0,labels=[]
function showControls(on) {
  one('.tools').hidden=one('.controls').hidden=!on
  preview.hidden=on
  by('scene').tabIndex=on?0:-1
}
async function choose(n,force=false){
  n=(n+objects.length)%objects.length
  if(n===pos&&!force)return
  pos=n
  controller?.abort()
  controller=new AbortController()
  const {signal}=controller,o=objects[n],shoe=o.id==='shoes'
  history.replaceState(null,'','#'+o.id)
  entries.forEach(btn=>btn.removeAttribute('aria-current'))
  entries[n].setAttribute('aria-current','true')
  entries.forEach((btn,i)=>btn.title=i===n?'放大渲染图':'查看'+objects[i].title)
  rail.scrollTo({left:entries[n].offsetLeft-rail.clientWidth/2+entries[n].offsetWidth/2,behavior:reduce.matches?'instant':'smooth'})
  document.title=o.title+' · 3D Gallery — Zoe Liu'
  by('number').textContent=String(n+1).padStart(2,'0')+' / 07'
  by('kind').textContent=o.category.toUpperCase()
  by('title').textContent=o.title
  by('story').textContent=o.text
  by('credit').textContent=shoe?'安踏全球运动装备创新大赛 · 羽毛球鞋':'RHINO  /  KEYSHOT    ·    造型练习'
  by('open-text').textContent=shoe?'渲染与爆炸图':'KeyShot 渲染图'
  labels=shoe?['主视觉','中底与外底','足弓碳板','配色','设计说明']:['KeyShot']
  if(!reduce.matches)by('label').animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:530,easing:'cubic-bezier(.2,.7,.2,1)'})
  preview.classList.remove('error');by('retry').hidden=true
  one('#preview img').src=entries[n].querySelector('img').src
  by('status').textContent='正在加载 '+o.title+'…'
  showControls(false);viewer?.clear()
  try {
    if(!window.DecompressionStream)throw new Error('No gzip decoder')
    const [lib,bytes]=await Promise.all([
      import('./viewer.js?v=light2'),
      fetch('models/'+o.id+'.bin?v=light2',{signal}).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()})
    ])
    if(signal.aborted)return
    viewer??=lib.makeViewer(by('scene'),{slider:by('slider'),split:by('split'),output:one('output'),auto:by('auto'),reset:by('reset'),more:by('zoom-in'),less:by('zoom-out')})
    await viewer.load(o,bytes,signal)
    if(signal.aborted)return
    showControls(true)
    if(!reduce.matches)by('scene').animate([{opacity:0},{opacity:1}],{duration:410})
  }catch(e){
    if(signal.aborted)return
    console.warn('3D preview unavailable',e)
    preview.classList.add('error')
    by('status').textContent='暂时无法显示 3D，可查看渲染图。'
    one('#preview img').src='media/'+o.id+'-1.webp?v=light2'
    by('retry').hidden=false
  }
}
by('retry').onclick=()=>choose(pos,true)
by('next').onclick=()=>choose(pos+1)
by('previous').onclick=()=>choose(pos-1)
function zoomImage(on){
  by('sheet').classList.toggle('zoom',on)
  by('zoom-print').textContent=on?'适合屏幕':'放大原图'
}
function display(n){
  picture=(n+labels.length)%labels.length
  zoomImage(false)
  const item=objects[pos]
  by('print-name').textContent=item.title+' / '+labels[picture]
  print.alt=by('print-name').textContent
  print.src='media/'+item.id+'-'+(picture+1)+'.webp?v=light2'
  ;[...by('print-nav').children].forEach((el,i)=>{if(i===picture)el.setAttribute('aria-current','true');else el.removeAttribute('aria-current')})
}
by('open').onclick=()=>{
  by('print-nav').replaceChildren()
  if(labels.length>1)labels.forEach((label,i)=>{
    const btn=document.createElement('button');btn.textContent=label
    btn.onclick=()=>display(i);by('print-nav').append(btn)
  })
  display(0);prints.showModal();viewer?.visible(false)
}
by('zoom-print').onclick=print.onclick=()=>zoomImage(!by('sheet').classList.contains('zoom'))
by('close').onclick=()=>prints.close()
prints.onclose=()=>viewer?.visible(true)
window.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||e.ctrlKey||e.metaKey||e.altKey)return
  const dir=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
  if(!dir)return
  if(prints.open)display(picture+dir)
  else choose(pos+dir)
})
// Slide on the image strip to choose. A drag on the canvas only rotates the object.
let drag,ignoreClick=false,wheel=0,settle
function highlight(i){
  entries.forEach((btn,j)=>btn.classList.toggle('aim',i===j))
}
rail.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary)return
  ignoreClick=false
  drag={x:e.clientX,start:rail.scrollLeft,id:e.pointerId}
})
rail.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  const dx=e.clientX-drag.x
  if(!drag.moved){
    if(Math.abs(dx)<7)return
    rail.setPointerCapture(e.pointerId)
    rail.classList.add('dragging')
    drag.moved=true
  }
  const pitch=entries[1].offsetLeft-entries[0].offsetLeft
  const scrollable=rail.scrollWidth>rail.clientWidth+3
  if(scrollable)rail.scrollLeft=drag.start-dx
  const steps=Math.round(-dx/pitch)
  const over=(e.clientX-rail.getBoundingClientRect().left-entries[0].offsetWidth/2)/pitch
  drag.pick=Math.max(0,Math.min(objects.length-1,scrollable?pos+steps:Math.round(over)))
  highlight(drag.pick)
})
function drop(e){
  if(e.type==='lostpointercapture'&&e.target!==rail)return
  if(!drag||drag.id!==e.pointerId)return
  const {moved,pick}=drag
  drag=null
  if(!moved)return
  ignoreClick=true
  rail.classList.remove('dragging')
  highlight(-1)
  if(e.type==='pointerup')choose(pick)
}
for(const type of ['pointerup','pointercancel','lostpointercapture'])rail.addEventListener(type,drop)
rail.addEventListener('pointerleave',()=>{if(!drag?.moved)drag=null})
rail.addEventListener('click',e=>{
  if(ignoreClick&&e.detail){e.stopImmediatePropagation();ignoreClick=false}
},true)
rail.addEventListener('wheel',e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)<=Math.abs(e.deltaY))return
  e.preventDefault()
  clearTimeout(settle)
  settle=setTimeout(()=>{wheel=0},160)
  if(!Number.isFinite(wheel))return
  wheel+=e.deltaX
  if(Math.abs(wheel)>28){choose(pos+Math.sign(wheel));wheel=Infinity}
},{passive:false})
function fromURL(){
  const id=location.hash.slice(1).split('/')[0]
  choose(Math.max(0,objects.findIndex(o=>o.id===id)))
}
window.addEventListener('hashchange',fromURL)
fromURL()
