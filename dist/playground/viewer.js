import * as T from '../assets/three.module.js'

// Quantized positions and local triangle indices are delta coded per part.
// Keep the packed position and normal buffers on the GPU.
async function decode(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  const data = await new Response(stream).arrayBuffer()
  const length = new DataView(data).getUint32(0,true)
  const table = JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,length)))
  let at=4+length
  function take(Type,n) {
    const a=new Type(data,at,n)
    at=(at+a.byteLength+3)&~3
    return a
  }
  return table.map(([color,delta,count,indexCount])=>{
    const axes=take(Int16Array,count*3)
    const p=new Int16Array(count*3)
    for(let j=0;j<3;j++){
      let x=0
      for(let i=0;i<count;i++)p[3*i+j]=x+=axes[j*count+i]
    }
    const n=take(Int8Array,count*3)
    const indices=take(count<65536?Uint16Array:Uint32Array,indexCount)
    for(let i=1;i<indices.length;i++)indices[i]+=indices[i-1]
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(p,3,true))
    geometry.setAttribute('normal',new T.BufferAttribute(n,3,true))
    geometry.setIndex(new T.BufferAttribute(indices,1))
    geometry.computeBoundingSphere()
    return {geometry,color,delta:new T.Vector3(...delta)}
  })
}
const colors={
 graphite:0x42454b,black:0x24252a,red:0xd41832,rubber:0x28292b,seat:0x352c30,
 lamp:0xffaf70,metal:0xb7bcc1,ice:0x99e0e4,teal:0x026371,white:0xfaf8f1,
 mist:0x819ca6,turquoise:0x3aafbc,coral:0xff4b20,pink:0xff7bc1,indigo:0x6575d8,
 violet:0xaf82ff,plum:0x342949,leaf:0x78814b,olive:0x414734,glass:0xcadbb3,
 pearl:0xe5e4e9,gold:0xe8b863,bronze:0x9f6537,copper:0xce926d,amber:0xfbd3a6
}
// A fixed studio with a large window and overhead diffuser, computed once.
function studio(){
  const w=512,h=256,data=new Float32Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const phi=(j/h-.5)*Math.PI,theta=(i/w-.5)*Math.PI*2
    const x=Math.cos(phi)*Math.cos(theta),y=Math.sin(phi),z=Math.cos(phi)*Math.sin(theta)
    let v=y<0?.22-.55*y:.30+.25*y
    if(y>.7&&Math.abs(x)<.6)v=2.8
    if(y>-.35&&y<.74&&z<-.34&&x<-.52)v=4.5
    if(y>-.45&&y<.78&&z>.35&&x>.5&&x<.72)v=5.5
    if(Math.abs(y-.12)<.06&&x>.6)v=2
    if(y>.15&&x<-.77&&z>.1)v=2.5
    data.set([v,v,v*1.025,1],(j*w+i)*4)
  }
  const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true
  return map
}
export function makeViewer(host,controls) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,30)
  camera.position.z=9
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6))
  host.appendChild(renderer.domElement)
  const environment=studio(),pm=new T.PMREMGenerator(renderer)
  const env=pm.fromEquirectangular(environment)
  scene.environment=env.texture;scene.environmentIntensity=.78
  environment.dispose();pm.dispose()
  const light=new T.DirectionalLight(0xfff7e9,1.18)
  light.position.set(-4,6,3)
  scene.add(light,new T.HemisphereLight(0xf4f7ff,0xfcf4eb,.48))
  const pivot=new T.Group()
  scene.add(pivot)
  const sh=document.createElement('canvas')
  sh.width=256;sh.height=128
  const ctx=sh.getContext('2d')
  ctx.scale(1,.5)
  const grad=ctx.createRadialGradient(128,128,1,128,128,128)
  for(const [at,v] of [[0,.25],[.33,.15],[.7,.045],[1,0]])grad.addColorStop(at,'rgba(26,25,32,'+v+')')
  ctx.fillStyle=grad;ctx.fillRect(0,0,256,256)
  const shadow=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(sh),transparent:true,depthWrite:false}))
  shadow.position.z=-3
  shadow.renderOrder=-1
  scene.add(shadow)
  const materials={}
  function material(name){
    const metal=['metal','gold','bronze','copper','pearl'].includes(name)
    const glass=name==='amber'||name==='glass'
    return materials[name]??=new T.MeshStandardMaterial({
      color:colors[name],side:T.DoubleSide,
      roughness:glass?.13:metal?.28:name==='rubber'?.79:.39,
      metalness:metal?.81:glass?.5:name==='rubber'?.04:.25,
      transparent:glass,opacity:glass?.33:1,depthWrite:!glass,
      emissive:name==='lamp'?0xff6329:0
    })
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const {slider,split,auto,output}=controls
  let current,frame=0,last=0,turn=false,inView=true,vel=0,parts=[],width=0,height=0,scale=1
  let rx=0,ry=0,zoom=1,amount=0,open=0
  const goal={x:0,y:0,zoom:1,open:0}
  const clamp=T.MathUtils.clamp
  function schedule(){
    if(!frame&&inView&&parts.length&&!document.hidden)frame=requestAnimationFrame(draw)
  }
  function layout(){
    width=host.clientWidth;height=host.clientHeight
    if(!width||!height)return
    renderer.setSize(width,height,false)
    const mobile=matchMedia('(max-width:760px)').matches
    const cx=width*.45,cy=height/2-26
    const space=Math.min(width*(mobile?.77:.79), (height-100)/(current?.ratio||.7))
    scale=space/2
    camera.left=-cx/scale;camera.right=(width-cx)/scale;camera.top=cy/scale;camera.bottom=(cy-height)/scale
    camera.updateProjectionMatrix()
    schedule()
  }
  // A pixel-based frustum places the display just left of the tool rail.
  function draw(t){
    frame=0
    const dt=Math.min(.05,(t-last)/1000||.016);last=t
    const k=reduce.matches?1:1-Math.exp(-dt*12)
    if(turn)goal.y+=dt*.42
    else if(!pointers.size&&Math.abs(vel)>.004){goal.y+=vel*dt;vel*=Math.exp(-dt*5)}
    rx+=(goal.x-rx)*k;ry+=(goal.y-ry)*k;zoom+=(goal.zoom-zoom)*k
    open+=(goal.open-open)*k
    amount+=(1-amount)*k
    const s=scale*zoom*current.fit/(1+open*current.expand)*(1-(1-amount)*.08)
    // Keep world depth small so near/far precision stays constant on large screens.
    camera.zoom=s/scale
    const bottom=(height/2-26)/scale
    const shift=current.id==='moto' ? -.13*open : current.id==='cup' ? .06*open : 0
    camera.top=bottom-shift;camera.bottom=camera.top-height/scale
    camera.updateProjectionMatrix()
    pivot.rotation.set(rx,ry,0,'XYZ')
    for(const {mesh,delta} of parts)mesh.position.copy(delta).multiplyScalar(open)
    shadow.scale.set(current.ground, .24,1)
    shadow.position.y=-current.h-open*.24
    shadow.material.opacity=(1-open*.8)*clamp(1-Math.abs(rx-current.x)*1.7,0,1)
    renderer.render(scene,camera)
    if(turn||(!pointers.size&&Math.abs(vel)>.004)||Math.abs(goal.x-rx)+Math.abs(goal.y-ry)+Math.abs(goal.zoom-zoom)+Math.abs(goal.open-open)+1-amount>.00065)schedule()
  }
  function spin(on){turn=on;auto.setAttribute('aria-pressed',on);vel=0;schedule()}
  function separate(n){
    goal.open=n/100;slider.value=n;output.value=n+'%'
    split.querySelector('span').textContent=n>0?'合拢':'拆解'
    split.setAttribute('aria-pressed',n>0)
    schedule()
  }
  function reset(){
    spin(false);separate(0)
    goal.x=current.x;goal.y=current.y+Math.round((ry-current.y)/Math.PI/2)*Math.PI*2
    goal.zoom=1;schedule()
  }
  function clear(){
    cancelAnimationFrame(frame);frame=0
    parts.forEach(p=>p.geometry.dispose());parts=[];pivot.clear()
    pointers.clear();renderer.clear()
  }
  async function load(item,bytes,signal){
    const result=await decode(bytes)
    if(signal.aborted){result.forEach(p=>p.geometry.dispose());return}
    current=item;parts=result
    for(const p of parts){
      p.mesh=new T.Mesh(p.geometry,material(p.color))
      pivot.add(p.mesh)
    }
    rx=item.x;ry=item.y;zoom=1;open=0;reset()
    if(!reduce.matches)ry-=.38
    amount=reduce.matches?1:0
    layout();last=performance.now();schedule()
  }
  function magnify(factor){goal.zoom=clamp(goal.zoom*factor,.65,3.4);schedule()}
  const pointers=new Map()
  const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)}
  host.addEventListener('pointerdown',e=>{
    if(e.button!==0||!parts.length)return
    spin(false);host.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,e)
  })
  host.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId)
    if(!p)return
    const dist=pointers.size===2?distance():0
    pointers.set(e.pointerId,e)
    if(dist>0){vel=0;magnify(distance()/dist);return}
    const dx=(e.x-p.x)*5/Math.max(340,width)
    goal.y+=dx;goal.x=clamp(goal.x+(e.y-p.y)*.009,-1.54,1.54)
    vel=reduce.matches?0:clamp(dx*400/Math.max(10,e.timeStamp-p.timeStamp),-2.3,2.3)
    schedule()
  })
  function release(e){
    const p=pointers.get(e.pointerId)
    if(!p)return
    if(e.timeStamp-p.timeStamp>70||pointers.size>1)vel=0
    pointers.delete(e.pointerId);schedule()
  }
  for(const name of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(name,release)
  host.addEventListener('wheel',e=>{if(!parts.length||e.ctrlKey)return;e.preventDefault();magnify(Math.exp(-clamp(e.deltaY,-100,100)*.002))},{passive:false})
  host.addEventListener('keydown',e=>{
    if(!parts.length)return
    switch(e.key){
      case 'ArrowLeft':goal.y-=.26;break
      case 'ArrowRight':goal.y+=.26;break
      case 'ArrowUp':goal.x=clamp(goal.x-.18,-1.54,1.54);break
      case 'ArrowDown':goal.x=clamp(goal.x+.18,-1.54,1.54);break
      case '+':case '=': magnify(1.17);break
      case '-':magnify(1/1.17);break
      case '0':reset();break
      default:return
    }
    e.stopPropagation();e.preventDefault();spin(false)
  })
  controls.more.onclick=()=>magnify(1.22)
  controls.less.onclick=()=>magnify(1/1.22)
  controls.reset.onclick=reset
  auto.onclick=()=>spin(!turn)
  slider.oninput=()=>separate(+slider.value)
  split.onclick=()=>separate(goal.open?0:100)
  new ResizeObserver(layout).observe(host)
  document.addEventListener('visibilitychange',schedule)
  renderer.domElement.addEventListener('webglcontextrestored',schedule)
  return {load,clear,visible(v){inView=v;if(v)schedule()}}
}
