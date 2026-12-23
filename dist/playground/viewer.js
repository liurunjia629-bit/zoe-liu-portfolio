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
  return table.map(([color,delta,count,indexCount,hasAO])=>{
    const axes=take(Int16Array,count*3)
    const p=new Int16Array(count*3)
    for(let j=0;j<3;j++){
      let x=0
      for(let i=0;i<count;i++)p[3*i+j]=x+=axes[j*count+i]
    }
    const n=take(Int8Array,count*3)
    const occ=hasAO?take(Uint8Array,count):new Uint8Array(count)
    const indices=take(count<65536?Uint16Array:Uint32Array,indexCount)
    for(let i=1;i<indices.length;i++)indices[i]+=indices[i-1]
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(p,3,true))
    geometry.setAttribute('normal',new T.BufferAttribute(n,3,true))
    geometry.setAttribute("shade",new T.BufferAttribute(occ,1,true))
    geometry.setIndex(new T.BufferAttribute(indices,1))
    geometry.computeBoundingSphere()
    return {geometry,color,delta:new T.Vector3(...delta)}
  })
}
const finishes={
 // sRGB, roughness, metallic, optional clearcoat
 graphite:[0x303541,.29,.78,.22],black:[0x111117,.255,.58,.45],red:[0xed001b,.215,.32,.55],
 lamp:[0xffb88e,.16,.21,.68],led:[0xec011d,.3,.14,.5],ember:[0xd70019,.37,.5,.46],carbon:[0x881219,.31,.4,.55],
 rubber:[0x292a30,.58,.08],seat:[0x29272c,.56,.06],metal:[0xcbcace,.205,.94],
 ice:[0x9cdde1,.57,.02],insole:[0x76b8b9,.81,0],knit:[0xc5dbde,.91,0],
 lining:[0x97a8a9,.91,0],sueded:[0x778f92,.78,.01],teal:[0x00525e,.63,.02],
 lace:[0xf2451e,.68,.02],foam:[0xe9ede9,.69,0],turquoise:[0x087482,.53,.05],
 white:[0xf3eee6,.56,.025],mist:[0x719597,.82,0],coral:[0xe9301f,.36,.06],
 indigo:[0x5964bd,.4,.3,.2],pink:[0xff6097,.32,.03],plum:[0x211632,.4,.25],
 fleck:[0x261e38,.36,.24,.46],violet:[0xbd91ff,.34,.14,.45],mint:[0x77e9eb,.45,.04],lemon:[0xffdf50,.44,.06],
 pearl:[0xe9e6ec,.29,.59,.22],gold:[0xecc47d,.36,.78,.18],bronze:[0xae7349,.28,.79],
 copper:[0xd79d78,.3,.77,.46],amber:[0xffd9ac,.12,.16,.5],glass:[0xc0ceaa,.16,.26,.39],
 olive:[0x50513e,.32,.18,.58],leaf:[0x8e9659,.5,.1,.13]
}
// Soft-box reflections with a dark flag below the horizon and warm side bounce.
function studio(){
  const w=768,h=384,data=new Float32Array(w*h*4)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const phi=(j/h-.5)*Math.PI,theta=(i/w-.5)*Math.PI*2
    const x=Math.cos(phi)*Math.cos(theta),y=Math.sin(phi),z=Math.cos(phi)*Math.sin(theta)
    let v=.035+.055*Math.abs(y)+Math.max(0,-y)*.52
    const box=(u,v,w,h,f)=>Math.min(1,Math.max(0,Math.min(w-Math.abs(u),h-Math.abs(v))/f))
    if(y>0)v+=2.6*box(x+.18,z+.17,.6,.46,.095)
    if(x<0){
      v+=6.8*box(z+.32,y-.31,.21,.48,.028)+3.1*box(z-.25,y-.16,.19,.45,.05)
    }else{
      v+=3.6*box(z-.21,y-.14,.106,.64,.032)+2.2*box(z+.6,y-.35,.07,.56,.04)
    }
    if(z<0)v+=2*box(x,y-.18,.9,.22,.12)
    else v+=.54*box(x,y-.35,.84,.36,.21)
    const temp=.075*x
    data.set([v*(1-temp),v,v*(1+temp),1],(j*w+i)*4)
  }
  const map=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true
  return map
}
const surfacing={
  knit:'weave',lining:'weave',sueded:'weave',lace:'weave',insole:'weave',
  rubber:'tyre',seat:'leather',teal:'grain',foam:'grain',ice:'grain',leaf:'grip',plum:'grain',carbon:'carbon',
  fleck:'fleck',ember:'ember',glass:'glass',metal:'metal',copper:'metal',gold:'metal',pearl:'metal'
}
const textures={
 weave:
  'vec2 q = vec2(p.x*1.9+p.z, p.z-p.y*1.2) * 242.; float knit=(sin(q.x + sin(q.y)*.8)*cos(q.y)); base*=.84 + fade*(.28*knit+.32*(noise-.5));',
 grain:'base*=.97+fade*.24*(noise-.5);',
 tyre:'base*=.97+fade*(.47*(noise-.5)+.13*sin(520.*p.z+4.*sin(180.*(p.x+p.y))));',
 carbon:'float streaks=sin(p.x*104.+cos(p.z*129.)*2.+sin(p.x*66.));base*=.44+.39*streaks+fade*.1*noise;',
 grip:'float rib=atan(p.x,p.z)*46.+p.y*48.;base*=.92+.12*sin(rib)+fade*.1*(noise-.5);',
 leather:'base*=.92+fade*.35*(noise-.5);',
 metal:'base*=.97+fade*.10*(noise-.5);',
 fleck:
  'vec2 v=p.xz*18.; vec2 c=floor(v); float g=hsh(vec3(c,0)); vec2 r=fract(v)-.5+.29*(vec2(hsh(vec3(c,1.)),hsh(vec3(c,2.)))-.5); float a=dot(r,vec2(cos(g*152.),sin(g*152.))); float b=dot(r,vec2(-sin(g*152.),cos(g*152.))); float speck=(1.-smoothstep(.115,.183,length(vec2(a,b*(1.+g*1.8)))))*step(.53,g);base=mix(base,vec3(.85,.78,.95),speck*.9);',
 ember:'base*=.68+.32*sin(p.x*104.+cos(p.z*129.)*2.+sin(p.x*66.));',
 glass:'vec2 g=vec2(atan(p.x,p.z)*6.,p.y*8.);float diamond=abs(fract(g.x+g.y)-.5)+abs(fract(g.x-g.y)-.5);base*=.9+.15*smoothstep(.46,.52,diamond);'
}
function finish(name,occlusion){
  const [color,roughness,metalness,clearcoat=0]=finishes[name]
  const glass=['glass','amber'].includes(name)
  const m=new T.MeshPhysicalMaterial({color,side:T.DoubleSide,roughness,metalness,clearcoat,
    clearcoatRoughness:.18,transparent:glass,depthWrite:!glass,opacity:glass?.065:1,
    emissive:{lamp:0xff9b6c,led:0xff0022,ember:0xa80a13,red:0x370008,lace:0x590a04,pink:0xe03576,indigo:0x39458d,mint:0x006770,lemon:0xb89703}[name]||0})
  if(name==='lamp')m.emissiveIntensity=3.2
  const texture=surfacing[name]||''
  m.customProgramCacheKey=()=>texture+'-'+glass
  m.onBeforeCompile=s=>{
    s.uniforms.uAO=occlusion
    const vary='varying vec3 vPoint;\nvarying float vShade;\n'
    s.vertexShader='attribute float shade;\n'+vary+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvPoint=position;vShade=shade;')
    s.fragmentShader=vary+'uniform float uAO;\nfloat hsh(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}\n'+s.fragmentShader
      .replace('#include <color_fragment>',
        '#include <color_fragment>\nvec3 p=vPoint;float fade=1.-smoothstep(.002,.012,length(fwidth(p)));float noise=hsh(floor(p*650.));vec3 base=diffuseColor.rgb;\n'+
        (textures[texture]||'')+'\ndiffuseColor.rgb=base;')
      .replace('#include <opaque_fragment>',
        'outgoingLight*=mix(1.,max(.19,1.-.94*vShade),uAO);\n'+
        (glass?'diffuseColor.a+=.65*pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.)+min(.39,dot(outgoingLight,vec3(.075)));\n':'')+
        '#include <opaque_fragment>')
  }
  return m
}

export function makeViewer(host,controls) {
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,30)
  camera.position.z=9
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.6))
  host.appendChild(renderer.domElement)
  const environment=studio(),pm=new T.PMREMGenerator(renderer)
  const env=pm.fromEquirectangular(environment)
  scene.environment=env.texture;scene.environmentIntensity=.85
  renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1
  environment.dispose();pm.dispose()
  const light=new T.DirectionalLight(0xfff7e9,1.5)
  light.position.set(-4,6,3)
  scene.add(light,new T.HemisphereLight(0xf4f7ff,0xfcf4eb,.29))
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
  // Project the wheel contact points as the vehicle turns.
  const contacts=[-1,1].map(side=>{
    const spot=shadow.clone()
    spot.material=shadow.material.clone()
    scene.add(spot)
    return {side,spot}
  })
  const materials={},ao={value:1}
  function material(name){return materials[name]??=finish(name,ao)}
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
    ao.value=1-.65*open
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
    const bike=current.id==='moto',board=current.id==='ride'
    for(const {side,spot} of contacts){
      spot.visible=(bike||board)&&rx>-.05&&rx<.95&&open<.94
      if(!spot.visible)continue
      spot.scale.set(bike?.51:.46,.083,1)
      spot.position.set(side*(bike?.746:.916),bike?-.451:-.255,0).applyEuler(pivot.rotation)
      spot.position.z=-2.98
      spot.material.opacity=clamp(.94-open,0,1)*clamp(1-Math.abs(rx-current.x)*2,0,1)
    }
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
    renderer.toneMappingExposure=({moto:.93,ride:.91,shoes:.79,pad:.95,audio:.96,cup:.94,scent:.94})[item.id]||.82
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
    if(e.type==='lostpointercapture'&&e.target!==host)return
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
