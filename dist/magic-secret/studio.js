import * as T from '../assets/three.lite.js'

// The same workstation model as the offline version, loaded near the demo.
export function mount(canvas) {
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(1.6,window.devicePixelRatio));
 const scene=new T.Scene(), camera=new T.OrthographicCamera(), pi=Math.PI;
 const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
 const mat=(color,options={})=>new T.MeshStandardMaterial({color,roughness:.55,...options});
 const mesh=(p,geo,m,x,y,z)=>{const s=new T.Mesh(geo,m);s.position.set(x,y,z);p.add(s);return s};
 const box=(p,m,w,h,d,x,y,z)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
 const rod=(p,m,r,h,x,y,z,b=r)=>mesh(p,new T.CylinderGeometry(r,b,h,32),m,x,y,z);
 function oval(p,m,w,h,d,x,y,z){const o=mesh(p,new T.SphereGeometry(1,20,16),m,x,y,z);o.scale.set(w,h,d);return o}
 function link(p,m,r,a,b,r2=r){
  const v=new T.Vector3(...a),u=new T.Vector3(...b),mid=v.clone().lerp(u,.5);
  const o=rod(p,m,r,u.distanceTo(v),...mid.toArray(),r2);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.sub(v).normalize());return o
 }
 const ambient=new T.HemisphereLight(0xf7fbff,0xffeee4,1.84);scene.add(ambient);
 for(const [x,y,z,c,i] of [[-4,7,3,0xfff9f1,2.05],[1,4,-5,0xc8e7ff,1.64],[5,1,1,0xffd1ad,.6]]){
  const light=new T.DirectionalLight(c,i); light.position.set(x,y,z);scene.add(light)
 }
 const tex=document.createElement('canvas');tex.width=tex.height=128;
 const ctx=tex.getContext('2d'),gradient=ctx.createRadialGradient(64,64,0,64,64,64);
 gradient.addColorStop(0,'#fff');gradient.addColorStop(.45,'rgba(255,255,255,.58)');gradient.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
 const soft=new T.CanvasTexture(tex);
 function pool(p,x,y,z,w,d,color,opacity){
  const m=new T.MeshBasicMaterial({map:soft,color,transparent:true,opacity,depthWrite:false});
  const s=mesh(p,new T.PlaneGeometry(w,d),m,x,y,z);s.rotation.x=-pi/2;return s
 }
 const steel=mat(0x899ba9,{metalness:.32,roughness:.23}),white=mat(0xe9e8e3),base=mat(0xb4bfc5),shell=mat(0xb6c9d5),mid=mat(0x688097),dark=mat(0x33465a),wood=mat(0xe5c6a7),paper=mat(0xfffafa),green=mat(0x618883),orange=mat(0xf3985b),skin=mat(0xd4ad91),hair=mat(0x283340);
 pool(scene,0,-.03,0,7.2,4.8,0x425574,.23);
 pool(scene,0,-.02,0,6,2.6,0x495269,.24);
 box(scene,wood,4.87,.067,1.57,0,.731,0);
 box(scene,white,4.84,.022,1.54,0,.689,0);
 for(const x of [-2.28,2.28]){
   box(scene,base,.1,.08,1.38,x,.645,0);
   for(const z of [-.6,.6]){
    link(scene,white,.049,[x,.67,z],[x*1.03,.035,z*1.13],.039);
    rod(scene,dark,.036,.05,x*1.03,.025,z*1.13);
    pool(scene,x*1.03,.001,z*1.13,.51,.48,0x314b63,.27);
   }
 }
 box(scene,base,4.64,.18,.04,0,.85,0);
 function plant(x){
   rod(scene,paper,.078,.14,x,.84,0,.06);
   rod(scene,green,.07,.007,x,.91,0);
   for(let j=0;j<8;j++){
    const k=j*2.4,a=.03+(j%3)*.026;
    const leaf=oval(scene,j%2?green:mid,.037,.074+j*.004,.018,x+a*Math.cos(k),.95+.045*Math.sin(j*4),a*Math.sin(k));leaf.rotation.z=-Math.cos(k)*.9;leaf.rotation.x=Math.sin(k)*.9;
   }
 }
 plant(-.79);plant(.8);
 function station(x,side){
   const s=group(scene,x,0,0);if(side<0)s.rotation.y=pi;
   box(s,steel,.412,.015,.27,0,.779,.51);
   box(s,mid,.37,.003,.14,0,.79,.47);
   box(s,base,.105,.003,.052,0,.791,.602);
   const screen=group(s,0,.786,.382);screen.rotation.x=-.18;
   box(screen,steel,.413,.27,.016,0,.135,0);
   box(screen,dark,.396,.249,.003,0,.135,.009);
   box(screen,shell,.322,.17,.003,0,.135,.011);
   for(let j=0;j<4;j++)box(screen,white,.122+.019*j,.012,.002,-.06,.19-j*.03,.013);
   pool(s,0,.768,.48,.8,.6,0x44382a,.37);
   rod(s,white,.041,.096,-.344,.813,.436,.037);rod(s,wood,.034,.004,-.344,.861,.436);
   const handle=mesh(s,new T.TorusGeometry(.031,.008,8,24),white,-.385,.817,.436);
   box(s,mid,.204,.025,.16,.357,.779,.402);box(s,paper,.205,.023,.16,.35,.804,.407).rotation.y=-.12;
   box(s,paper,.074,.005,.074,.38,.767,.68);box(s,dark,.046,.003,.046,.38,.771,.68);
   const chair=group(s,0,0,1.055);
   pool(chair,0,.007,0,1.19,1.05,0x30455f,.45);
   rod(chair,steel,.04,.34,0,.27,0);
   for(let i=0;i<5;i++){
    const a=i*pi*2/5,X=.31*Math.cos(a),Z=.31*Math.sin(a);
    link(chair,base,.019,[X,.086,Z],[0,.14,0],.032);
    rod(chair,dark,.04,.048,X,.046,Z).rotation.z=pi/2;
   }
   oval(chair,shell,.29,.072,.25,0,.45,0);
   link(chair,steel,.027,[0,.41,.14],[0,.74,.247]);
   oval(chair,base,.254,.24,.04,0,.749,.238).rotation.x=.09;
   for(const d of [-1,1]){box(chair,steel,.022,.17,.035,d*.237,.55,0);box(chair,mid,.048,.027,.212,d*.237,.639,0)}
   return s;
 }
 function person(color){
   const s=group(scene),pullover=mat(color);
   for(const d of [-1,1]){
    link(s,dark,.076,[d*.106,.51,-.043],[d*.11,.51,-.41],.09);oval(s,dark,.079,.079,.084,d*.11,.51,-.41);
    link(s,dark,.05,[d*.11,.104,-.45],[d*.11,.514,-.41],.076);
    oval(s,white,.061,.05,.123,d*.11,.064,-.5);
    link(s,pullover,.059,[d*.178,.993,0],[d*.19,.775,-.09],.077);
    oval(s,pullover,.063,.063,.063,d*.19,.78,-.09);
    link(s,pullover,.048,[d*.121,.83,-.35],[d*.19,.78,-.09],.058);
    oval(s,skin,.047,.028,.075,d*.106,.826,-.405);
   }
   oval(s,pullover,.206,.32,.123,0,.81,0).rotation.x=-.09;
   rod(s,skin,.06,.13,0,1.132,-.03);
   oval(s,skin,.105,.136,.114,0,1.269,-.062);
   oval(s,hair,.112,.115,.119,0,1.304,-.048);
   oval(s,hair,.09,.103,.072,0,1.266,.004);
   return s;
 }
 const guest=person(0x617a96),colleague=person(0x8d9388);
 const six=[-1.57,0,1.57],eight=[-1.8,-.6,.6,1.8];
 const desks=Array.from({length:4},()=>[station(0,1),station(0,-1)]);
 let layout;
 function arrange(cells){
   if(cells===layout)return;
   layout=cells;
   desks.forEach((pair,i)=>pair.forEach(desk=>{
     desk.visible=i<cells.length;
     desk.position.x=cells[i]??0;
   }));
 }
 function carriage(side){
   const Z=side*.885;
   box(scene,steel,5.82,.054,.091,0,3.17,Z);
   box(scene,white,5.82,.019,.1,0,3.2,Z);
   box(scene,dark,5.8,.012,.034,0,3.14,Z);
   const car=group(scene,0,0,Z);
   box(car,steel,.178,.07,.122,0,3.11,0);
   const stem=rod(car,steel,.019,1,0,0,0,.015);
   const dome=group(car),n=18,points=[],colors=[],edges=[];
   const palette=[0xaacbd8,0x86adbf,0x9ac4d4,0xafc4d2,0xb3d3e2,0x9abacb,0x99b4c9];
   function corner(k,i){
    const a=(i+.5*k)*2*pi/n,v=k*1.451/4;return [Math.cos(a)*.639*Math.sin(v),.408+.604*Math.cos(v),Math.sin(a)*.639*Math.sin(v)]
   }
   function face(a,b,c,i){
    points.push(...a,...b,...c);const color=new T.Color(palette[i%7]);for(let j=0;j<3;j++)colors.push(color.r,color.g,color.b);
    edges.push(...a,...b,...b,...c);
   }
   for(let k=0;k<4;k++)for(let i=0;i<n;i++){
     const a=corner(k,i),b=corner(k,i+1),c=corner(k+1,i),d=corner(k+1,i-1);
     face(a,c,d,7+i*3+k*5);if(k)face(a,b,c,1+i*5+k);
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(points,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
   const panels=mat(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.32,metalness:.1,transparent:true,opacity:.87,depthWrite:false});
   mesh(dome,geo,panels,0,0,0).renderOrder=2;
   const seam=new T.BufferGeometry();seam.setAttribute('position',new T.Float32BufferAttribute(edges,3));
   const seams=new T.LineSegments(seam,new T.LineBasicMaterial({color:0xf0fbff,transparent:true,opacity:.28}));dome.add(seams);
   const skirtMat=mat(0x66879e,{roughness:.35,metalness:.14,side:T.DoubleSide,transparent:true,opacity:.79,depthWrite:false});
   const skirt=mesh(dome,new T.CylinderGeometry(.635,.658,.461,64,1,true),skirtMat,0,.2495,0);skirt.renderOrder=3;
   const rim=mat(0xffcca1,{emissive:0xff9b5b,emissiveIntensity:.5});
   mesh(dome,new T.TorusGeometry(.653,.015,10,64),rim,0,.021,0).rotation.x=pi/2;
   rod(dome,steel,.048,.046,0,1.02,0);
   const shine=pool(car,0,.77,0,1.5,1.46,0xffc58c,.52);
   return (x,d,t,b,active)=>{
    car.position.x=x;dome.position.y=1.96-1.134*d;stem.scale.y=3.09-dome.position.y-1.03;
    stem.position.y=3.09-stem.scale.y/2;
    const tone=new T.Color(0x87cfff).lerp(new T.Color(0xff974f),t/100);
    rim.color.copy(active?tone:new T.Color(0xdce9f2));rim.emissive.copy(tone);rim.emissiveIntensity=active?.08+b/100:0;
    shine.material.color.copy(tone);shine.material.opacity=active?(.18+.007*b)*d:0;
    skirtMat.color.set(active?0x67879e:0x8297a8);skirtMat.opacity=active?.67:.82;
   }
 }
 const A=carriage(1),B=carriage(-1);
 let cw=0,ch=0;
 function draw({seat='A2',slide=0,drop=0,temp=55,bright=50,busy=false,columns=3,angle=.34,pitch=.235,zoom=1}={}){
   const cells=columns===4?eight:six;arrange(cells);
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   if(w!==cw||h!==ch){renderer.setSize(w,h,false);cw=w;ch=h}
   const size=Math.max(4.42,7.29*h/w)/zoom;
   camera.left=-size*w/h/2;camera.right=-camera.left;camera.top=size/2;camera.bottom=-size/2;camera.updateProjectionMatrix();
   const side=seat[0]==='A'?1:-1,x=cells[+seat[1]-1];
   camera.position.set(Math.sin(angle)*10,1.56+pitch*10,Math.cos(angle)*10);camera.lookAt(0,1.56,0);
   guest.position.set(x,0,side*1.034);guest.rotation.y=side===1?0:pi;guest.visible=!(busy&&side===-1&&x===cells[2]);
   colleague.visible=busy;colleague.position.set(cells[2],0,-1.034);colleague.rotation.y=pi;
   const move=(side===1?A:B),idle=side===1?B:A;
   idle(busy&&side===1?cells[2]:side*2.58,busy&&side===1?1:0,36,50,false);
   if(side===-1&&busy)B(cells[2],1,36,50,false);
   else move(-side*2.58*(1-slide)+x*slide,drop,temp,bright,true);
   renderer.render(scene,camera);
 }
 draw();return draw;
}
