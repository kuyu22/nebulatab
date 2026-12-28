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
  if(w.idle&&Date.now()-lastActivity>=60000)return 0;
  return w.battery&&onBattery?Math.min(w.fps,15):w.fps;
}
let idleTimer;
function checkVideoIdle(){
  const remaining=60000-(Date.now()-lastActivity);
  if(remaining>0)idleTimer=setTimeout(checkVideoIdle,remaining);
  else tune();
}
function tune(){
  clearTimeout(idleTimer);
  Appearance.paint();
  const media=$('picture').firstElementChild,w=state.wall;
  $('picture').style.filter='blur('+w.blur+'px)';
  $('picture').style.inset=(-w.blur*2)+'px';
  $('shade').style.opacity=w.dim/100;
  if(media)media.style.objectFit=w.fit;
  if(media?.tagName==='VIDEO'){
    media.playbackRate=w.rate;media.volume=w.volume/100;media.muted=!w.volume;
    if(motionFPS()){
      if(w.idle)checkVideoIdle();
      media.play().catch(()=>{if(!media.isConnected||!motionFPS())return;media.muted=true;media.play().catch(()=>{});});
    }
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
    Appearance.sample(media);media.src=url;box.append(media);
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
let lastActivity=Date.now(),onBattery=false;
function wake(){
  const slept=Date.now()-lastActivity>=60000;
  lastActivity=Date.now();if(slept)tune();
}
addEventListener('keydown',wake);
addEventListener('pointerdown',wake);
addEventListener('pointermove',wake);
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden){lastActivity=Date.now();if(state.wall.kind==='sync')pollSync(wallVersion);}
  else clearTimeout(syncTimer);
  tune();
});
navigator.getBattery?.().then(battery=>{
  const update=()=>{onBattery=!battery.charging;};
  update();battery.addEventListener('chargingchange',update);
}).catch(()=>{});
