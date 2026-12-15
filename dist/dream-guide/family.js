/* Self-contained family concept. The trip is a local, fictional walkthrough. */
(() => {
  'use strict';
  const $ = (s,root=document) => root.querySelector(s);
  const holder = $('.demo-holder');
  if(!holder) return;
  const icons = {
    home:'<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/>',
    map:'<path d="m2.5 6 6-3 7 3 6-3v15l-6 3-7-3-6 3Zm6-3v15m7-12v15"/>',
    photo:'<path d="M4 7h3l2-3h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z"/><circle cx="12" cy="13" r="4"/>',
    device:'<path d="M13 12a5 5 0 1 1 5-5c0 2-1 4-2.5 5.5L6 22M13 5a2 2 0 1 0 2 2"/>',
    bell:'<path d="M5 10a7 7 0 1 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7Zm5 10q2 3 4 0"/>',
    wave:'<path d="M2 11v2m4-6v10m4-14v18m4-14v10m4-8v6m4-4v2"/>',
    battery:'<rect x="2" y="6" width="18" height="12" rx="3"/><path d="M22 10v4M5 9h10v6H5z" fill="currentColor"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',
    pin:'<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    message:'<path d="M21 12a9 9 0 0 1-13 8l-5 1 1-5a9 9 0 1 1 17-4ZM8 12h8M8 8h5"/>',
    play:'<path d="M7 4v16l12-8Z" fill="currentColor"/>',
    pause:'<path stroke-width="4" d="M8 5v14m8-14v14"/>',
    replay:'<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
    plus:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>',
    close:'<path d="M5 5l14 14M19 5 5 19"/>',
    wifi:'<path d="M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M9 16a5 5 0 0 1 6 0M12 20v-.5"/>',
    off:'<path d="m3 3 18 18M5 12a10 10 0 0 1 5-2M9 16a5 5 0 0 1 6 0M12 20v-.5M2 8l3-2m5-1a16 16 0 0 1 12 3m-8 2q3 0 5 2"/>',
    flag:'<path d="M5 22V4c5-4 9 4 15 0v10c-6 4-10-4-15 0"/>'
  };
  const icon = name => '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>';
  const nav = {home:'概览',map:'位置',photo:'路况',device:'盲杖'};
  // Each stop is an accelerated event, not a geographic coordinate.
  const trail = [
    ['09:41',8,520,'梧桐路口','沿原路线步行','握柄无振动',78,63,241],
    ['09:42',7,450,'梧桐路北侧','朝向略有偏离','短振两下',78,85,218],
    ['09:43',6,380,'梧桐路北侧','已回到原路线','回正后停止振动',77,101,200],
    ['09:45',4,240,'青禾街口','在路口短暂停留','握柄无振动',77,166,187],
    ['09:46',3,180,'公园南门外','孩子分享了路况','握柄无振动',76,192,162],
    ['09:48',1,70,'游乐园步道','沿原路线步行','握柄无振动',76,235,76],
    ['09:49',0,0,'儿童游乐园','已抵达目的地','导航已结束',75,272,59]
  ].map(([time,eta,meters,place,status,signal,power,x,y])=>({time,eta,meters,place,status,signal,power,x,y}));
  let step=0, page='home', lost=false, timer=0, reply='', zoomed=false, overlay='', readUntil=-1;
  const last=trail.length-1;
  const imageAt=4;
  const end=()=>step===last;
  let sample=null, seenPhoto=false;
  // A second run of the familiar trip. There is no through route until the
  // situation is checked locally and the child agrees to a change.
  let detour='';
  const waiting=()=>detour==='unknown'||detour==='checked';
  const shared=()=>!detour&&step>=imageAt;
  const arrival=()=>detour?'09:53':'09:49';
  const alternative=[
    {...trail[4],eta:7,meters:410,status:'已确认改走东门'},
    {...trail[5],time:'09:51',eta:2,meters:95,place:'公园东门',status:'已到达东门',x:285,y:115},
    {...trail[6],time:'09:53'}
  ];
  function atStep(){
    if(waiting()) return {...trail[4],status:detour==='unknown'?'地标未确认':'南门临时关闭',signal:'原路线提示已暂停'};
    if(detour) return alternative[step-imageAt];
    if(step===1&&sample) return {...trail[1],status:sample.status,signal:sample.signal};
    return trail[step];
  }
  const hasAlert=()=>lost||[0,2,imageAt,last].some(n=>n<=step&&n>readUntil&&(n!==imageAt||!seenPhoto));
  const events=()=>[
    ['09:34','从家出发','开启本次位置共享','map','pin',0],

    ['09:42',sample?.status||'方向偏移',sample?.signal||'握柄短振两下','device','wave',1],
    ['09:43','已回到原路线','握柄已停止提示','map','check',2],
    ['09:45','到达青禾街口','短暂停留','map','pin',3],
    ...(detour?[
      ['09:46','未识别到蓝色拱门','原路线提示已暂停','map','pin',4],
      ...(detour!=='unknown'?[['09:46','现场确认','南门临时关闭','map','off',4]]:[]),
      ...(detour==='accepted'?[['09:46','小张确认绕行','改走东门','map','check',4]]:[])
    ]:[['09:46','公园南门外','收到孩子的路况分享','photo','photo',4]]),
    [arrival(),'已到儿童游乐园','本次位置共享结束','map','flag',6]
  ].filter(e=>e[5]<=step).reverse();
  const photoInfo = () => shared() ?
    ['09:46','公园南门外','蓝色拱门','crossing.webp','盲道通向人行横道，对面是公园的浅蓝色拱门'] :
    ['上次同行','公园南门外','蓝色拱门','crossing.webp','孩子与家长记录的蓝色拱门和前方人行横道'];
  const row=(go,ico,title,note)=>'<button class="g-row" data-go="'+go+'"><i>'+icon(ico)+'</i><span><strong>'+title+'</strong><small>'+note+'</small></span>'+icon('chevron')+'</button>';
  const action=(act,txt)=>'<button class="g-action" data-act="'+act+'">'+txt+'</button>';
  const screenTop=(s,still)=>'<div class="system"><b>'+s.time+'</b><i></i><span>'+icon('wifi')+icon('battery')+'</span></div><div class="app-head"><span><b class="kid">张</b>小张 <small>'+ (lost&&!still?'连接中断':s.eta?'位置共享中':'本次已结束')+'</small></span><button data-act="events" aria-label="查看行程消息" class="'+(hasAlert()?'unread':'')+'">'+icon('bell')+'</button></div>';
  const tabbar = current => '<nav class="g-tabs" aria-label="家长端功能">'+Object.entries(nav).map(([key,value])=>'<button data-go="'+key+'" '+ (current===key?'aria-current="page"':'')+'>'+icon(key)+value+'</button>').join('')+'</nav>';
  function dial(s,dropped) {
    let ticks='';
    for(let i=0;i<=72;i++) {
      const active=!dropped && i<=72*(1-s.meters/1000);
      ticks+='<path transform="rotate('+(-126+252*i/72)+' 125 117)" d="M125 5v'+(i%6?12:18)+'" stroke="'+(active?'#333945':'#dce0e7')+'" stroke-width="'+(i%6?1.65:2.6)+'" stroke-linecap="round"/>';
    }
    return '<div class="eta"><svg viewBox="0 0 250 200" aria-hidden="true">'+ticks+'</svg><div><strong>'+(dropped?'—':s.eta||icon('check'))+'</strong><span>'+(dropped?'暂停估时':s.eta?'分钟后抵达':'行程完成')+'</span></div></div>';
  }
  function home(s,still=false) {
    const stale=lost&&!still, hold=waiting()&&!still;
    return '<div class="g-home"><div class="g-destination">'+icon('flag')+' 儿童游乐园</div>'+dial(s,stale||hold)+
    '<h4>'+(stale?'暂时没有新位置':s.status)+'</h4><p>'+(hold?'原路线已暂停 · 等待确认':stale?'上次更新 '+s.time+' · '+s.place:s.eta?'剩余 '+s.meters+' 米　·　预计 '+arrival()+' 到达':arrival()+' 抵达　·　位置共享已结束')+'</p>'+
    '<div class="g-rows">'+row('map','pin',s.place,stale?'上次定位':s.eta?'位置更新于 '+s.time:'到达记录')+
    row('device','wave',stale?'盲杖状态未知':s.signal,'盲杖'+(stale?'上次电量 ':'电量 ')+s.power+'%')+
    row('photo','photo',still||!shared()?'一起记住的地标':'孩子分享的路况',(still?'上次同行':photoInfo()[0])+' · 公园南门外')+'</div>'+
    action(stale?'recover':'map',stale?'模拟恢复连接':hold?'查看现场情况':s.eta?'查看实时位置':'回顾这次出行')+'</div>';
  }
  function mapScene(s) {
    const path = trail.map(t=>t.x+','+t.y);
    const approach = 'M32 277L'+path.slice(0,imageAt+1).join(' ');
    const branch = ' 290,140 285,115 275,68 272,59';
    const route = !detour?'M32 277L'+path.join(' '):approach+(detour==='unknown'?'':branch);
    const walked = detour?approach+(end()?branch:step===5?' 290,140 285,115':''):'M32 277L'+path.slice(0,step+1).join(' ');
    const marker = detour?'<g stroke="#b65552" stroke-width="3"><path d="M208 130 226 94" stroke-dasharray="3 4"/><circle cx="218" cy="111" r="9" fill="white"/>'+
      (detour==='unknown'?'<text x="218" y="116" font-size="14" text-anchor="middle" font-weight="bold" fill="#873f43" stroke="none">?</text>':'<path d="M213 111h10"/>')+
      '</g><text x="181" y="96" fill="#873f43" font-size="12">南门</text>'+(detour!=='unknown'?'<text x="250" y="114" fill="#395a85" font-size="12">东门</text>':''):'';
    const vb=zoomed? [s.x-92,s.y-81,184,162].join(' '):waiting()?'0 6 334 240':'0 0 334 298';
    return '<div class="map-pane"><svg role="img" aria-label="示意路线，经梧桐路、青禾街，到儿童游乐园。'+(lost?'上次位置':'当前位置')+s.place+'" viewBox="'+vb+'" preserveAspectRatio="xMidYMid slice">'+
    '<defs><pattern id="city" width="61" height="49" patternUnits="userSpaceOnUse" patternTransform="rotate(-13)"><rect width="61" height="49" fill="#f4f3ef"/><rect width="56" height="44" rx="4" fill="#e6e5e2"/><rect x="4" y="4" width="30" height="20" rx="1" fill="#d9d9d6"/><rect x="37" y="7" width="14" height="32" rx="1" fill="#dededb"/></pattern></defs>'+
    '<rect x="-180" y="-180" width="740" height="740" fill="url(#city)"/><path fill="#c9dfcf" d="M198 -50H410V91L303 110 235 126 180 40ZM-40 64 20 50 42 114 -40 135Z"/>'+
    '<path d="M-30 4Q118 29 89 95T153 158T386 240" stroke="#c4d8ea" stroke-width="27" fill="none"/>'+
    '<g fill="none" stroke="white" stroke-width="13"><path d="M-60 119 181 61 190 79 395 30M-50 231 166 187 398 137M-45 329 218 250 390 215M-10 323 103 200 192 95M124 -45 167 187 215 377M246 -70 235 76 192 162 220 289 244 353M282 99 331 313"/></g>'+
    '<g font-family="Arial,Microsoft YaHei,sans-serif" font-size="10.2" fill="#626b72"><text x="95" y="266">梧桐路</text><text x="109" y="167">青禾街</text><text x="184" y="38" fill="#375d4b" font-size="12" font-weight="600">儿童游乐园</text>'+(detour?'':'<text x="247" y="145">公园南门</text>')+'<text x="21" y="69">社区花园</text></g>'+
    '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+route+'" stroke="#fff" stroke-width="10"/><path d="'+route+'" stroke="#7894c6" stroke-dasharray="3 7" stroke-width="5"/><path d="'+walked+'" stroke="#373f55" stroke-width="5"/></g>'+marker+
    '<circle cx="272" cy="59" r="8" fill="#ce7d82" stroke="white" stroke-width="3"/><g transform="translate('+s.x+' '+s.y+')"><circle r="27" fill="#7e9ee259"/><circle r="13" fill="'+(lost?'#7a808f':'#4269b9')+'" stroke="white" stroke-width="3"/><path d="m-3 4 8-9-2 11-2-4Z" fill="white"/></g></svg>'+
    '<button aria-label="'+(zoomed?'还原地图':'放大地图')+'" data-act="zoom">'+icon(zoomed?'minus':'plus')+'</button><small>路线示意</small></div>';
  }
  function map(s){
    if(waiting()){
      const unknown=detour==='unknown';
      return '<div class="g-map pending"><div class="page-title"><h4>'+s.status+'</h4><small>09:46 · 暂停估时</small></div>'+mapScene(s)+
        '<div class="location"><i>'+icon('pin')+'</i><div><b>公园南门外</b><p>原路线提示已暂停</p></div></div>'+
        '<div class="share-copy"><b>'+(unknown?'盲杖向小张播报':'小张已询问现场工作人员')+'</b><p>'+(unknown?'「没认出蓝色拱门，前方可能有遮挡。」小张可以请现场人员帮忙确认。':'南门因活动临时关闭，东门开放。虚线为备选路线，等待小张确认。')+'</p></div>'+
        action(unknown?'check-site':'agree',unknown?'模拟小张询问现场人员':'模拟小张确认改走东门')+'</div>';
    }
    return '<div class="g-map"><div class="page-title"><h4>'+(lost?'最后位置':end()?'已抵达':'实时位置')+'</h4><small>'+(lost?'更新中断':s.time+' 更新')+'</small></div>'+mapScene(s)+
    '<div class="location"><i>'+icon(lost?'off':'pin')+'</i><div><b>'+s.place+'</b><p>'+(lost?'最后同步于 '+s.time+'，位置可能已改变':end()?'本次位置共享已停止':s.status)+'</p></div></div>'+
    '<div class="g-stats"><div><small>剩余路程</small><b>'+(lost?'—':s.meters+' m')+'</b></div><div><small>'+(end()?'到达时间':'预计到达')+'</small><b>'+(lost?'—':arrival())+'</b></div></div>'+
    (!lost&&!detour&&!end()?'<button class="route-example" data-act="detour">模拟再次出行 · 地标被遮挡 ↗</button>':'')+
    action(lost?'recover':'events',lost?'模拟恢复连接':'查看行程记录')+'</div>';
  }
  function photo(s) {
    const [time,place,landmark,file,description]=photoInfo();
    const received=shared();
    return '<div class="g-photo"><div class="page-title"><h4>'+(received?'路况分享':'地标记忆')+'</h4><small>'+(received?'今天 '+time:'上次同行')+'</small></div>'+
    '<button class="shot" data-act="full" aria-label="放大路况"><img alt="'+description+'" src="assets/'+file+'"><span>'+icon('photo')+' 握柄前方 · 示意</span><i>'+icon('plus')+'</i></button>'+
    '<div class="location"><i>'+icon('pin')+'</i><div><b>'+place+'</b><p>地标 · '+landmark+'</p></div></div>'+
    '<div class="share-copy"><b>'+(received?'小张分享了这个路口':'一起走过的路口')+'</b><p>'+(received?'小张先把拱门记在自己的路线里，再选择分享这张照片。你可以用一句话回应他。':detour?'这是上次同行的照片，不能代表今天的路况。小张没有分享新照片。':'孩子可以把地标留在自己的记录里。只有他选择分享，你才会收到新照片。')+'</p></div>'+
    (reply?'<p class="g-sent">'+icon('check')+' 已模拟回复「'+reply+'」</p>':'')+
    action(lost?'recover':end()?'events':detour?'map':received?'reply':'share',lost?'模拟恢复连接':end()?'回顾行程':detour?'返回位置':received?(reply?'再次回应':'回复一句话'):'模拟收到路况')+'</div>';
  }
  function device(s) {
    const caption=lost?'无法确认当前振动':waiting()?s.signal:end()?'本次导航已结束':step===1?s.status+' · '+s.signal:step===2?'方向回正 · 振动已停止':'方向正常 · 无振动';
    return '<div class="g-device"><div class="page-title"><h4>童梦引航</h4><small>'+(lost?'连接中断':'已连接')+'</small></div>'+
    '<div class="cane-card"><img src="assets/duo.webp" alt="雾蓝与桃粉的童梦引航盲杖"><div>'+icon('battery')+'<b>'+s.power+'<small>%</small></b><span>'+(lost?'上次电量':'剩余电量')+'</span></div></div>'+
    '<div class="g-feedback"><span>握柄触觉反馈</span><div aria-hidden="true"></div><b>'+caption+'</b></div>'+
    row('photo','photo','前向摄像头',lost?'状态未知':shared()?'本次共享 1 张 · 无直播':'按键分享 · 无直播')+
    action(lost?'recover':'events',lost?'模拟恢复连接':'查看提示记录')+'</div>';
  }
  const responses=['看到了，是蓝色拱门。','我在听，你慢慢说。','我来接你，我们保持联系。'];
  function sheet() {
    let content='',title='';
    if(overlay==='events'){
      title='行程消息';
      content='<div class="log">'+(lost?row('map','off','连接中断','最后一次更新 '+trail[step].time):'')+events().map(([time,name,detail,go,ico])=>row(go,ico,name,time+' · '+detail)).join('')+'</div>';
    }else if(overlay==='reply'){
      title='快捷回应';
      content='<p>选择短句，模拟通过盲杖语音播报给孩子。</p>'+responses.map((text,i)=>'<button class="say" data-reply="'+i+'">'+icon('message')+text+'</button>').join('');
    }else if(overlay==='full'){
      title=photoInfo()[1];
      content='<img class="enlarged" src="assets/'+photoInfo()[3]+'" alt="'+photoInfo()[4]+'"><p>握柄前向视角 · AI 情境示意</p>';
    }
    return '<div class="curtain"><div class="sheet" role="dialog" aria-modal="true" aria-label="'+title+'"><div class="page-title"><h4>'+title+'</h4><button data-act="dismiss" aria-label="关闭面板">'+icon('close')+'</button></div>'+content+'</div></div>';
  }
  holder.innerHTML='<div class="demo-controls"><button class="run" data-act="play"></button><span class="g-time" aria-hidden="true"></span><button data-act="reset" aria-label="重置行程">'+icon('replay')+'</button></div><div class="shell"><div class="glass"></div></div><p class="footnote">模拟数据 · 未接入真实定位、摄像头或盲杖</p><span class="sr" role="status" id="g-announcement"></span>';
  const screen=$('.glass',holder);
  const pages={home,map,photo,device};
  function controls(){
    $('.run',holder).innerHTML=icon(timer?'pause':end()?'replay':waiting()?'map':'play')+(timer?'暂停行程':end()?'重播行程':lost?'恢复连接':waiting()?'查看路况':'播放行程');
    $('.g-time',holder).textContent='模拟时刻　'+atStep().time;
  }
  let restore='';
  function show(announce=true){
    const s=atStep();
    if(page==='photo'&&shared())seenPhoto=true;
    const focused=screen.contains(document.activeElement)?document.activeElement:null;
    const key=focused?.dataset.go?'[data-go="'+focused.dataset.go+'"]':focused?.dataset.act?'[data-act="'+focused.dataset.act+'"]':'';
    const prev=focused?.closest('.g-tabs')?'.g-tabs '+key:key;
    screen.innerHTML='<div class="app-inner" '+(overlay?'inert':'')+'>'+screenTop(s,false)+'<div class="page-body">'+pages[page](s)+'</div>'+tabbar(page)+'</div>'+(overlay?sheet():'');
    if(page==='device')window.caneRhythm.draw($('.g-feedback>div',screen),step===1?(sample?.beats??2):0);
    if(shared()&&!end()&&!seenPhoto&&!lost){
      const head=$('.app-head',screen);
      head.firstElementChild.outerHTML='<button class="g-request" data-go="photo">'+icon('photo')+'小张发来一张路况照片'+icon('chevron')+'</button>';
    }else if((step===2||end())&&readUntil<step&&!lost){
      const head=$('.app-head',screen);
      head.firstElementChild.outerHTML='<button class="g-request g-notice" data-act="events">'+icon('check')+(end()?'小张已到达游乐园':'小张已回到原路线')+icon('chevron')+'</button>';
    }
    controls();
    document.querySelectorAll('[data-screen]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.screen===page)));
    if(overlay) $('[data-act="dismiss"]',screen).focus({preventScroll:true});
    else if (restore||prev) {
      const target= $(restore||prev,screen)||$('.g-tabs [aria-current]',screen);
      target?.focus({preventScroll:true});restore='';
    }
    if (announce) $('#g-announcement').textContent=nav[page]+'，'+(lost?'连接中断，最后位置':'')+s.place+'，'+s.time+(lost?'':'，'+s.status);
  }
  function pause(){clearInterval(timer);timer=0;controls()}
  function start(){
    lost=false;
    if(end()){page='home';step=0;reply='';readUntil=-1;sample=null;zoomed=false;seenPhoto=false;detour='';}

    timer=setInterval(()=>{
      step++;
      if(end())pause();
      show();
    },3800);
    show();
  }
  function preset(which){
    pause();overlay='';restore='';zoomed=false;lost=which==='lost';reply='';readUntil=-1;sample=null;seenPhoto=false;
    detour=which==='detour'?'unknown':'';
    step=which==='arrived'?last:which==='share'||detour?imageAt:which==='returned'?2:0;
    page=lost||detour?'map':which==='share'?'photo':'home';
    if(which==='haptics') {
      const angle=Number($('#deviation').value);
      sample=window.caneRhythm.describe(angle);
      page='device';step=angle?1:2;readUntil=1;
      if(!angle)sample=null;
    }
    show();
  }
  function go(to){page=to;overlay='';restore='';zoomed=false;show()}
  holder.addEventListener('click',event=>{
    const b=event.target.closest('button');
    if(!b){if(event.target.classList.contains('curtain')){overlay='';show()}return}
    const {act,go:destination,reply:message}=b.dataset;
    if (destination) {go(destination);return}
    if (message!==undefined){reply=responses[message];overlay='';show();$('#g-announcement').textContent='已模拟回复，'+reply;return}
    if (act==='play'){
      if(overlay){overlay='';restore='';}
      if(waiting())go('map');
      else if(timer)pause();
      else if(lost){lost=false;show()}
      else start();
    } else if (act==='reset'||act==='share'||act==='detour')preset(act);
    else if (act==='check-site'){detour='checked';show()}
    else if (act==='agree'){detour='accepted';zoomed=false;show()}
    else if (act==='recover'){lost=false;show()}
    else if (act==='map'){go('map')}
    else if (act==='zoom'){zoomed=!zoomed;show()}
    else if (['reply','events','full'].includes(act)){
      pause();overlay=act;restore='[data-act="'+act+'"]';
      if(act==='events')readUntil=step;
      show(false);
    }else if (act==='dismiss'){overlay='';show(false)}
  });
  holder.addEventListener('keydown',event=>{
    if (!overlay) return;
    if(event.key==='Escape'){overlay='';show(false)}
    if(event.key==='Tab'){
      const tabs=[...screen.querySelectorAll('.sheet button')];
      const flip=event.shiftKey;
      if (document.activeElement===tabs[flip?0:tabs.length-1]) {
        event.preventDefault();tabs[flip?tabs.length-1:0].focus();
      }
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
  function focusPhone(){
    if(matchMedia('(max-width: 820px)').matches) holder.scrollIntoView({block:'start'});
  }
  document.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>{
    if(b.dataset.screen==='photo'&&!timer&&!lost&&step<imageAt)preset('share');
    else go(b.dataset.screen);
    focusPhone();
  });
  document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{
    preset(b.dataset.preset);
    holder.scrollIntoView({block:holder.offsetHeight>window.innerHeight-100?'start':'center'});
  });
  if(document.body.classList.contains('standalone') && location.hash==='#detour')preset('detour');
  else show(false);
  const display=$('.hand-display');
  if(display){
    display.innerHTML='<div class="glass"><div class="app-inner">'+screenTop(trail[0],true)+'<div class="page-body">'+home(trail[0],true)+'</div>'+tabbar('home')+'</div></div>';
    // Project the screen into the four corners of the photographed phone.
    const align=()=>{
      const scale=display.parentElement.getBoundingClientRect().width/1672;
      display.style.transform='scale('+scale+') matrix3d('+projection.join(',')+')';
    };
    const projection=[0.816220433,0.160274962,0,-0.000099509,-0.347015723,0.888496025,0,-0.000015278,0,0,1,0,590,24,0,1];
    align();
    new ResizeObserver(align).observe(display.parentElement);
  }
})();
