'use strict';
const uploaded=[];
const mediaExt=/\.(?:webm|mp4|png|jpe?g|webp|gif|avif)$/i;
const isMovie=name=>/\.(webm|mp4)$/i.test(name);
let dbPromise,artUrl,lastWall='',wallVersion=0,syncTimer,syncState='',syncStamp='',syncHandle;
const paths={orbit:'assets/orbit.png',dawn:'assets/dawn.svg',dusk:'assets/dusk.svg'};
function mediaDB(mode,key,value){
  dbPromise??=new Promise((resolve,reject)=>{
    const req=indexedDB.open('nebulatab',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('media');
    req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  return dbPromise.then(db=>new Promise((resolve,reject)=>{
    const tx=db.transaction('media',mode==='get'?'readonly':'readwrite');
    const store=tx.objectStore('media');
    const result=mode==='put'?store.put(value,key):mode==='delete'?store.delete(key):store.get(key);
    tx.oncomplete=()=>resolve(result.result);tx.onabort=()=>reject(tx.error);
  }));
}
function motionFPS(){
  const w=state.wall;
  if(document.hidden||!w.fps)return 0;
  if(w.idle&&Date.now()-lastActivity>60000)return 0;
  return w.battery&&onBattery?Math.min(w.fps,15):w.fps;
}
function tune(){
  const media=$('picture').firstElementChild,w=state.wall;
  $('picture').style.filter='blur('+w.blur+'px)';
  $('picture').style.inset=(-w.blur*2)+'px';
  $('shade').style.opacity=w.dim/100;
  if(media)media.style.objectFit=w.fit;
  if(media?.tagName==='VIDEO'){
    media.playbackRate=w.rate;media.volume=w.volume/100;media.muted=!w.volume;
    if(motionFPS()) media.play().catch(()=>{media.muted=true;media.play().catch(()=>{});});
    else media.pause();
  }
  startFX();
}
function showPicture(url,video=false){
  if(artUrl?.startsWith('blob:'))URL.revokeObjectURL(artUrl);
  artUrl=url;
  const box=$('picture');
  box.firstElementChild?.pause?.();
  box.replaceChildren();
  if(url){
    const media=document.createElement(video?'video':'img');
    if(video){media.loop=true;media.muted=true;media.playsInline=true;media.preload='auto';}
    media.onerror=()=>{if(media.isConnected)toast('该媒体不能播放，请选择浏览器支持的格式');};
    media.src=url;box.append(media);
  }
  tune();
}
function setSync(text){syncState=text;if($('syncState'))$('syncState').textContent=text;}
async function pollSync(version) {
  clearTimeout(syncTimer);
  if(version!==wallVersion||state.wall.kind!=='sync'||document.hidden)return;
  try{
    const folder=syncHandle||await mediaDB('get','bridge');
    if(!folder||await folder.queryPermission({mode:'read'})!=='granted'){
      setSync('请重新授权同步文件夹。');return;
    }
    const file=await (await folder.getFileHandle('current.json')).getFile();
    if(file.size>8192)throw Error();
    const meta=JSON.parse(await file.text());
    if(!/^wall-[0-9]+\.[a-z0-9]+$/.test(meta.file)||!mediaExt.test(meta.file))throw Error();
    if(version!==wallVersion)return;
    if(syncStamp!==meta.file){
      const current=await (await folder.getFileHandle(meta.file)).getFile();
      if(version!==wallVersion)return;
      showPicture(URL.createObjectURL(current),isMovie(current.name));
      syncStamp=meta.file;
    }
    setSync(meta.preview?'已同步 · 当前使用作品预览图':'已同步 · 正在跟随桌面');
  }catch{setSync('等待同步工具写入 current.json…');}
  if(!document.hidden&&version===wallVersion)syncTimer=setTimeout(()=>pollSync(version),4000);
}
async function applyWall(){
  const w=state.wall,key=w.kind+':'+w.fileId;
  $('picture').style.background=w.kind==='gradient'?`linear-gradient(145deg,${w.color},${w.color2})`:w.color;
  if(lastWall===key){tune();return;}
  const v=++wallVersion;lastWall=key;clearTimeout(syncTimer);syncStamp='';
  if(w.kind==='local'){
    try{
      if(!/^m[a-z0-9]+$/.test(w.fileId))throw Error();
      const file=await mediaDB('get',w.fileId);
      if(v!==wallVersion)return;
      showPicture(URL.createObjectURL(file),isMovie(file.name));
    }catch{if(v===wallVersion){showPicture(paths.orbit);toast('找不到本地壁纸，请重新导入');}}
  }else if(w.kind==='sync'){
    showPicture(paths.orbit);pollSync(v);
  }else showPicture(paths[w.kind]);
}
function setWall(kind){
  state.wall.kind=kind;remember();applyWall();drawPanel();
}
async function pickFile(file){
  if(!file||!mediaExt.test(file.name))return toast('请选择图片或 MP4、WebM 视频');
  try{
    const id=uid();
    await mediaDB('put',id,file);
    if(!editing){await mediaDB('delete',id);return;}
    uploaded.push(id);
    state.wall.fileId=id;setWall('local');
  }catch{toast('本地存储不可用或空间不足，请换一份较小的文件');}
}
$('mediaFile').onchange=e=>pickFile(e.target.files[0]);
$('folder').onchange=e=>{
  const media=[...e.target.files].filter(f=>mediaExt.test(f.name)).sort((a,b)=>Number(isMovie(b.name))-Number(isMovie(a.name)));
  if(!media.length)return toast('目录里没有找到可用的视频或预览图片');
  const box=$('workshop');
  box.replaceChildren();
  const summary=document.createElement('p');
  summary.textContent='找到 '+media.length+' 个媒体文件，点击导入。';
  box.append(summary);
  for(const file of media){
    const button=document.createElement('button');
    button.textContent=file.webkitRelativePath;button.onclick=()=>pickFile(file);box.append(button);
  }
};
function wallPanel(){
  const w=state.wall;
  const f=(...args)=>control(w,...args);
  $('panel').innerHTML=`<h2>壁纸</h2><div class="walls">${Object.entries(Model.themes).map(([id,label])=>
    `<button data-wall="${id}" class="${id===w.kind?'chosen':''}"><div></div>${label}</button>`).join('')}
    <button id="pickMedia" class="${w.kind==='local'?'chosen':''}"><div>${icon('upload')}</div>本地图片 / 视频</button></div>
    ${['gradient','color'].includes(w.kind)?'<div class="group">'+f('color','底色','color')+(w.kind==='gradient'?f('color2','渐变色','color'):'')+'</div>':''}
    ${w.fileId?'<div class="row"><button id="lastFile">上次导入的壁纸</button><button class="danger" id="forgetFile">移除</button></div>':''}
    <h4>显示</h4><div class="group">${f('dim','暗度','range',[0,95])+f('blur','模糊','range',[0,32])+f('fit','填充方式','select',{cover:'铺满',contain:'完整显示'})}
    ${['local','sync'].includes(w.kind)?f('volume','视频音量','range',[0,100])+f('rate','播放速度','range',[.25,2,.25]):''}</div>
    <h4>Wallpaper Engine</h4>
    <div class="group">
      <button id="scan" class="lineBtn">${icon('folder')}从创意工坊目录选择</button><div id="workshop"></div>
      <button id="sync" class="lineBtn">${icon('image')}连接桌面同步文件夹</button>
      <p id="syncState">${w.kind==='sync'?esc(syncState):''}</p>
    </div>
    <p>支持 MP4、WebM 和图片。场景与网页作品可选择预览图。跟随桌面需要在 Windows 上运行配套工具，再选择 NebulaTabSync 文件夹。</p>`;
  for(const button of document.querySelectorAll('[data-wall]')){
    const key=button.dataset.wall;
    button.firstChild.style.background=paths[key]?'center/cover url('+paths[key]+')':key==='gradient'?'linear-gradient(145deg,'+w.color+','+w.color2+')':w.color;
    button.onclick=()=>setWall(key);
  }
  if(w.fileId) {
    $('lastFile').onclick=()=>setWall('local');
    $('forgetFile').onclick=()=>{w.fileId='';setWall(w.kind==='local'?'orbit':w.kind);};
  }
  $('pickMedia').onclick=()=>{$('mediaFile').value='';$('mediaFile').click();};
  $('scan').onclick=()=>{$('folder').value='';$('folder').click();};
  $('sync').onclick=async()=>{
    if(!window.showDirectoryPicker)return toast('请在桌面 Chrome 或 Edge 打开扩展使用同步');
    try{
      const handle=await window.showDirectoryPicker({mode:'read'});
      if(!editing)return;
      syncHandle=handle;await mediaDB('put','bridge',handle);
      lastWall='';setWall('sync');
    }catch(e){if(e.name!=='AbortError')toast('无法授权目录，请在扩展新标签页中重试');}
  };
  connect(w,applyWall);
}
function effectPanel(){
  const w=state.wall;
  const f=(...args)=>control(w,...args);
  $('panel').innerHTML=`<h2>交互动效</h2><div class="group">
    ${f('particles','环境特效','select',{stars:'星光与流星',snow:'飘雪',rain:'细雨',petal:'落樱',none:'关闭'})+
    f('amount','粒子数量','range',[0,100])+f('parallax','粒子视差','switch')+f('trail','光点跟随','switch')+f('ripple','点击涟漪','switch')}</div>
    <h4>性能与功耗</h4><div class="group">
    ${f('fps','目标帧率','select',{0:'静态 · 暂停',15:'节能 · 15 FPS',30:'均衡 · 30 FPS',60:'流畅 · 60 FPS',120:'高刷 · 120 FPS'})+
    f('idle','闲置一分钟后暂停','switch')+f('battery','用电池时限制为 15 FPS','switch')}</div>
    <p>页面隐藏时自动暂停粒子和视频。帧率设置作用于交互动效，视频按自身帧率播放。电池策略依赖浏览器支持。</p>`;
  connect(w,tune);
}
let lastActivity=Date.now(),onBattery=false,raf=0,frameTime=0,elapsed=0,px=0,py=0,stars=[],ripples=[],trail=[];
const canvas=$('particles'),ctx=canvas.getContext('2d');
function initCanvas(){
  const ratio=Math.min(devicePixelRatio,1.5);
  canvas.width=innerWidth*ratio;canvas.height=innerHeight*ratio;
  ctx.setTransform(ratio,0,0,ratio,0,0);
  stars=Array.from({length:300},()=>[Math.random(),Math.random(),Math.random(),Math.random()*6.28]);
}
function startFX(){
  cancelAnimationFrame(raf);
  if(!motionFPS()){ctx.clearRect(0,0,innerWidth,innerHeight);return;}
  if(state.wall.particles!=='none'||trail.length||ripples.length)raf=requestAnimationFrame(paintFX);
  else ctx.clearRect(0,0,innerWidth,innerHeight);
}
function paintFX(now){
  const w=state.wall;
  const fps=motionFPS();
  if(!fps){tune();return;}
  if(now-frameTime<1000/fps-1){raf=requestAnimationFrame(paintFX);return;}
  elapsed+=Math.min(.12,(now-frameTime)/1000);frameTime=now;
  const t=elapsed,a=innerWidth,b=innerHeight;
  ctx.clearRect(0,0,a,b);
  const starsMode=w.particles==='stars';
  if(w.particles!=='none')for(let i=0;i<Math.min(300,w.amount*2.6);i++){
    const [u,v,z,phase]=stars[i],speed=.42+z;
    let x=u*a,y=v*b;
    if(w.parallax){x+=px*z*19;y+=py*z*14;}
    ctx.fillStyle='white';ctx.strokeStyle='#b6ccff';ctx.globalAlpha=.22+.6*z;
    if(starsMode){
      y=y*.78+Math.sin(t*.6+phase)*5;
      ctx.globalAlpha=(.5+.47*Math.sin(phase+t*speed*2))*.88;
      ctx.beginPath();ctx.arc(x,y,.35+z*1.04,0,7);ctx.fill();
      if(z>.94){ctx.fillRect(x-3,y-.35,6,.7);ctx.fillRect(x-.35,y-3,.7,6);}
    }else if(w.particles==='rain'){
      y=(y+t*470*speed)%(b+20);x=(x+a-y*.17)%a;ctx.globalAlpha=.36*z;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-3,y+18);ctx.stroke();
    }else{
      y=(y+t*41*speed)%(b+18)-9;x+=Math.sin(phase+t*speed)*28;
      const petal=w.particles==='petal';
      if(petal)ctx.fillStyle='#ffb7db';
      ctx.beginPath();ctx.ellipse(x,y,(petal?6:2.3)*speed,2*speed,phase+t,0,7);ctx.fill();
    }
  }
  if(starsMode&&w.amount>0){
    const p=t%8;
    if(p<1.6){
      const x=a*(.88-p*.22),y=b*(.04+p*.19);
      const g=ctx.createLinearGradient(x,y,x+112,y-64);
      g.addColorStop(0,'#ffffff');g.addColorStop(1,'#bccfff00');
      ctx.globalAlpha=.75*Math.sin(p/1.6*Math.PI);ctx.strokeStyle=g;ctx.lineWidth=1.5;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+112,y-64);ctx.stroke();
    }
  }
  ripples=ripples.filter(([x,y,time])=>{
    const p=(now-time)/900;if(p>1||!w.ripple)return false;
    ctx.globalAlpha=.68*(1-p);ctx.strokeStyle='white';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.arc(x,y,6+92*Math.sqrt(Math.max(0,p)),0,7);ctx.stroke();return true;
  });
  trail=trail.filter(([x,y,time])=>{
    const p=(now-time)/600;if(p>1||!w.trail)return false;
    ctx.globalAlpha=.7*(1-p);ctx.fillStyle='#efe1ff';ctx.beginPath();ctx.arc(x,y+18*p,1.7*(1-p),0,7);ctx.fill();return true;
  });
  ctx.globalAlpha=1;
  if(w.particles!=='none'||trail.length||ripples.length)raf=requestAnimationFrame(paintFX);
}
function wake(){
  const slept=Date.now()-lastActivity>60000;
  lastActivity=Date.now();if(slept)tune();
}
function coords(e){
  const r=$('stage').getBoundingClientRect();
  return [(e.clientX-r.left)/zoom,(e.clientY-r.top)/zoom,performance.now()];
}
addEventListener('pointermove',e=>{
  wake();if(!motionFPS())return;
  px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5;
  if(state.wall.trail&&e.target.closest('#stage')&&!e.target.closest('.slot')){
    trail.push(coords(e));if(trail.length>36)trail.shift();if(trail.length===1)startFX();
  }
});
$('stage').addEventListener('pointerdown',e=>{
  wake();if(state.wall.ripple&&motionFPS()&&!e.target.closest('.slot')){ripples.push(coords(e));startFX();}
});
addEventListener('keydown',wake);
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){wake();if(state.wall.kind==='sync')pollSync(wallVersion);}
  else clearTimeout(syncTimer);
  tune();
});
setInterval(()=>{if(!motionFPS()&&!$('picture').querySelector('video')?.paused)$('picture').querySelector('video')?.pause();},5000);
addEventListener('resize',()=>{initCanvas();startFX();});
initCanvas();
navigator.getBattery?.().then(battery=>{
  const update=()=>{onBattery=!battery.charging;};
  update();battery.addEventListener('chargingchange',update);
}).catch(()=>{});
