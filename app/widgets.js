'use strict';
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const svgBtn=(name,title,attrs='')=>`<button class="square" type="button" title="${esc(title)}" aria-label="${esc(title)}" ${attrs}>${icon(name)}</button>`;
const uid=Model.uid;
const clamp=Model.clamp;
function read(key,fallback=null){
  try {return JSON.parse(localStorage.getItem('nebula.'+key)??'null')??fallback;} catch{return fallback;}
}
function write(key,value){
  try{localStorage.setItem('nebula.'+key,JSON.stringify(value));return true;}
  catch{toast('浏览器存储空间不足或权限受限，无法保存');return false;}
}
function go(url,newTab) {
  if(newTab) window.open(url,'_blank','noopener,noreferrer');
  else location.assign(url);
}
function textTime(m,now) {
  const pad=n=>String(n).padStart(2,'0');
  let hours=now.getHours();
  if(m.format==='12') hours=hours%12||12;
  return [pad(hours),pad(now.getMinutes()),...(m.seconds?[pad(now.getSeconds())]:[])].join(':');
}
function dateText(m) {
  const now=new Date();
  const parts=[now.toLocaleDateString('zh-CN',{year:m.year?'numeric':undefined,month:'long',day:'numeric'}),now.toLocaleDateString('zh-CN',{weekday:'long'})];
  if(m.lunar) {
    try{
      const lunar=new Intl.DateTimeFormat('zh-CN-u-ca-chinese',{month:'long',day:'numeric'}).formatToParts(now);
      const day=Number(lunar.find(p=>p.type==='day').value);
      const digit='一二三四五六七八九十';
      const name=day===10?'初十':day===20?'二十':day===30?'三十':['初','十','廿'][Math.floor(day/10)]+digit[day%10-1];
      if(day) parts.push('农历'+lunar.find(p=>p.type==='month').value+name);
    }catch{}
  }
  return parts;
}
function engineMark(key) {
  return brand(key)||`<strong class="engineInitial">${({bing:'b',baidu:'百',duck:'D',custom:'S'})[key]||'G'}</strong>`;
}
function searchWidget(m,el) {
  el.innerHTML=`<form class="search" autocomplete="off">
    <button type="button" class="engine" title="切换搜索引擎" aria-label="切换搜索引擎">${engineMark(m.engine)}${icon('down')}</button>
    <input type="text" placeholder="${esc(m.placeholder)}" aria-label="搜索或输入网址" maxlength="2048" spellcheck="false">
    ${m.ai?`<button type="button" class="ask" title="AI 助手 · 输入后按 Tab" aria-label="AI 助手">${icon('spark')}<span>AI 助手</span></button>`:''}
    <button class="submit" aria-label="搜索">${icon('search')}</button>
    </form>`;
  const input=el.querySelector('input');
  const ask=()=>openAI(input.value);
  el.querySelector('.ask')?.addEventListener('click',ask);
  input.onkeydown=e=>{
    if(e.key==='Tab'&&!e.shiftKey&&m.ai&&input.value.trim()){e.preventDefault();ask();}
  };
  el.querySelector('.engine').onclick=e=>{
    const items={...Model.engines};
    if(m.custom) items.custom=['自定义'];
    popover(e.currentTarget,Object.keys(items).map(key=>[engineMark(key),items[key][0],()=>{
      m.engine=key;save();el.querySelector('.engine').innerHTML=engineMark(key)+icon('down');input.focus();
    }]));
  };
  el.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const query=input.value.trim();
    if(!query) return input.focus();
    const direct=Model.address(query);
    if(direct) return go(direct,m.newTab);
    const encoded=encodeURIComponent(query);
    const url=m.engine==='custom'?Model.address(m.custom.replace('%s',encoded)):Model.engines[m.engine][1]+encoded;
    if(url) go(url,m.newTab);
    else toast('请在模块设置中填写有效的自定义搜索网址');
  };
}
function shortcutMark(name,key){
  if(Model.uploadedIcon(key))return '<img alt="" src="'+key+'">';
  return brand(key)||esc(Array.from(name)[0]||'?');
}
function shortcutClass(key){
  return 'tile '+(Model.uploadedIcon(key)?'customMark':key||'initial');
}
async function readIcon(file){
  if(!file||file.size>2_000_000||!/^image\/(png|webp|jpeg)$/.test(file.type))throw Error();
  const bitmap=await createImageBitmap(file);
  try{
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=96;
    const scale=96/Math.max(bitmap.width,bitmap.height);
    const w=bitmap.width*scale,h=bitmap.height*scale;
    canvas.getContext('2d').drawImage(bitmap,(96-w)/2,(96-h)/2,w,h);
    return canvas.toDataURL('image/png');
  }finally{bitmap.close();}
}
function linkEditor(m,index) {
  const row=m.links[index];
  const dialog=$('linkDialog');
  dialog.querySelector('h2').textContent=row?'编辑快捷方式':'添加快捷方式';
  $('linkName').value=row?.[0]||'';
  $('linkUrl').value=row?.[1]||'';
  $('linkIcon').replaceChildren(...Array.from(Model.linkIcons,([key,name])=>new Option(name,key)));
  let custom=Model.uploadedIcon(row?.[2])?row[2]:'';
  const select=$('linkIcon'),filePicker=$('linkImage'),sample=$('linkSample');
  const value=()=>select.value==='upload'?custom:select.value;
  function redraw(){
    sample.className=shortcutClass(value());
    sample.innerHTML=shortcutMark($('linkName').value,value());
  }
  function useCustom(){
    if(!select.querySelector('[value=upload]'))select.add(new Option('本地图标','upload'));
    select.value='upload';redraw();
  }
  if(custom)useCustom();else{select.value=row?.[2]||'';redraw();}
  select.onchange=redraw;
  $('linkName').oninput=redraw;
  $('pickLinkIcon').onclick=()=>{filePicker.value='';filePicker.click();};
  $('deleteLink').hidden=!row;
  const error=dialog.querySelector('.error');
  error.textContent='';
  filePicker.onchange=async function change(){
    const file=filePicker.files[0];
    if(!file)return;
    try{
      const result=await readIcon(file);
      if(filePicker.onchange!==change||filePicker.files[0]!==file||!dialog.open)return;
      custom=result;useCustom();error.textContent='';
    }catch{error.textContent='请上传 2 MB 以内的 PNG、JPEG 或 WebP 图片。';}
  };
  function commit(){
    dialog.close();
    if(editing) remember();else save();
    render();
    if(editing) drawPanel();
  }
  $('deleteLink').onclick=()=>{m.links.splice(index,1);commit();};
  $('linkForm').onsubmit=e=>{
    e.preventDefault();
    const url=Model.address($('linkUrl').value);
    const name=$('linkName').value.trim();
    if(!url||!name||url.length>1024){error.textContent='请填写名称和有效的 HTTP 或 HTTPS 网址';return;}
    m.links[index]=[name,url,value()];
    commit();
  };
  dialog.showModal();
}
function styleLinks(m,el){
  el.style.setProperty('--tile',m.iconSize+'px');
  el.style.setProperty('--round',m.roundness+'%');
  el.style.setProperty('--gap',m.gap+'px');
  el.dataset.pack=m.pack;
}
function linkWidget(m,el) {
  styleLinks(m,el);
  el.innerHTML='<div class="sites"></div>';
  const list=el.firstChild;
  let drag;
  m.links.forEach(([name,url,key],index)=>{
    const tile=document.createElement('div');
    tile.className='site';
    tile.innerHTML=`<a href="${esc(Model.address(url))}" title="${esc(name)}" rel="noreferrer">
      <b class="${esc(shortcutClass(key))}">${shortcutMark(name,key)}</b>
      ${m.labels?'<span>'+esc(name)+'</span>':''}</a>${svgBtn('dots','编辑 '+name)}`;
    tile.querySelector('button').onclick=()=>linkEditor(m,index);
    tile.oncontextmenu=e=>{if(!editing){e.preventDefault();linkEditor(m,index);}};
    tile.draggable=true;
    tile.ondragstart=e=>{drag=index;e.dataTransfer.setData('text/plain',url);};
    tile.ondragover=e=>e.preventDefault();
    tile.ondrop=e=>{
      e.preventDefault();
      if(Number.isInteger(drag)){
        m.links.splice(index,0,m.links.splice(drag,1)[0]);save();render();
      }
    };
    tile.ondragend=()=>{drag=null;};
    list.append(tile);
  });
  if(m.add&&m.links.length<48){
    const plus=document.createElement('button');
    plus.className='site';
    plus.title='添加快捷方式';
    plus.innerHTML=`<b class="tile add">${icon('plus')}</b>${m.labels?'<span>添加</span>':''}`;
    plus.onclick=()=>linkEditor(m,m.links.length);
    list.append(plus);
  }
}
function title(m,name,key) {
  return `<h3>${icon(key||m.type)}${esc(name)}</h3>`;
}
function tasksWidget(m,el){
  const tasks=read(m.id,[]);
  el.innerHTML=title(m,m.title,'checkBox')+'<form class="taskAdd"><input maxlength="120" aria-label="新增待办" placeholder="添加待办，按回车保存"><button aria-label="添加">'+icon('plus')+'</button></form><div class="taskList"></div>';
  function paint(){
    const list=el.querySelector('.taskList');
    list.replaceChildren();
    tasks.forEach((task,i)=>{
      const row=document.createElement('div');
      row.className='task';
      row.innerHTML=`<label><input type="checkbox" ${task.done?'checked':''}><span>${esc(task.text)}</span></label>${svgBtn('x','删除')}`;
      row.querySelector('input').onchange=e=>{task.done=e.target.checked;write(m.id,tasks);};
      row.querySelector('button').onclick=()=>{tasks.splice(i,1);write(m.id,tasks);paint();};
      list.append(row);
    });
  }
  el.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const input=e.target.querySelector('input');
    if(input.value.trim()){tasks.unshift({text:input.value.trim(),done:false});write(m.id,tasks);input.value='';paint();}
  };
  paint();
}
function chooseDuration(minutes,inProgress,apply){
  const dialog=$('durationDialog'),input=$('durationMinutes'),presets=$('durationPresets');
  const [min,max]=Model.focusRange;
  input.min=min;input.max=max;input.value=minutes;
  $('durationHint').textContent='可输入 '+min+'–'+max+' 的整数。'+
    (inProgress?'已用时间会保留，若已达到新时长，本轮将结束。':'重置时会恢复到所选时长。');
  const highlight=()=>{
    for(const b of presets.children)b.setAttribute('aria-pressed',Number(b.value)===input.valueAsNumber);
  };
  presets.replaceChildren(...[5,10,15,25,30,45,60,90].map(value=>{
    const b=document.createElement('button');
    b.type='button';b.value=value;b.textContent=value+' 分钟';
    b.onclick=()=>{input.value=value;highlight();};
    return b;
  }));
  input.oninput=highlight;highlight();
  $('durationCancel').onclick=()=>dialog.close();
  $('durationForm').onsubmit=e=>{
    e.preventDefault();
    if(input.valueAsNumber===minutes||apply(input.valueAsNumber))dialog.close();
  };
  dialog.showModal();
  input.focus();input.select();
}
function focusWidget(m,el){
  let timer=Model.retimeFocus(read(m.id,{}),m.minutes);
  el.innerHTML='<div class="row timerHead">'+title(m,'专注计时','timer')+
    '<button class="duration" type="button" aria-haspopup="dialog" title="调整专注时长"><span></span>'+icon('down')+'</button></div>'+
    '<div class="countdown" role="timer"></div><div class="timerActions"><button></button><button>重置</button></div>';
  const [play,reset]=el.querySelectorAll('.timerActions button');
  const duration=el.querySelector('.duration');
  function showDuration(){
    duration.querySelector('span').textContent=m.minutes+' 分钟';
    duration.setAttribute('aria-label','调整专注时长，当前 '+m.minutes+' 分钟');
  }
  showDuration();
  const left=()=>timer.end?Math.max(0,Math.ceil((timer.end-Date.now())/1000)):timer.left??m.minutes*60;
  el.tick=()=>{
    const n=left();
    el.querySelector('.countdown').textContent=n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'专注完成';
    play.textContent=timer.end&&n?'暂停':timer.left?'继续':'开始';
    el.running=Boolean(timer.end&&n);
  };
  function commit(next){
    timer=next;write(m.id,timer);el.tick();scheduleTicks();
  }
  duration.onclick=()=>chooseDuration(m.minutes,Boolean((timer.end||timer.left)&&left()),minutes=>{
    const previous=m.minutes;
    m.minutes=minutes;
    if(!save()){m.minutes=previous;return false;}
    showDuration();
    commit(Model.retimeFocus(timer,minutes));
    return true;
  });
  play.onclick=()=>{
    const n=left();
    commit(timer.end&&n?{minutes:m.minutes,left:n}:{minutes:m.minutes,end:Date.now()+(n||m.minutes*60)*1000});
  };
  reset.onclick=()=>commit({minutes:m.minutes});
  el.tick();
}
function clockWidget(m,el){
  let last='';
  el.dataset.face=m.face;
  el.tick=()=>{
    const time=textTime(m,new Date());
    if(last===time)return;
    const parts=time.split(':');
    if(!last){
      for(const part of parts)el.append(document.createElement('span'));
    }
    parts.forEach((part,i)=>{
      const digit=el.children[i];
      if(digit.textContent===part)return;
      digit.textContent=part;
      if(last&&m.face==='flip'&&document.documentElement.dataset.motion==='on'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        digit.animate([{transform:'perspective(400px) rotateX(-40deg)'},{transform:'none'}],{duration:220,easing:'ease-out'});
      }
    });
    el.setAttribute('aria-label',time);last=time;
  };
  el.tick();
}
function dateWidget(m,el){
  let day='';
  el.tick=()=>{
    const today=new Date().toDateString();
    if(day===today)return;
    day=today;
    el.replaceChildren(...dateText(m).map(text=>{
      const part=document.createElement('span');part.textContent=text;return part;
    }));
  };
  el.tick();
}
const widgets={
  clock:clockWidget,date:dateWidget,
  search:searchWidget, links:linkWidget,
  text(m,el){el.textContent=m.text;},
  logo(m,el){const img=new Image();img.src=m.src||'assets/mark.svg';img.alt='Logo';el.append(img);},
  tasks:tasksWidget,focus:focusWidget,weather:(m,el)=>Services.weatherWidget(m,el),
  memo(m,el){
    el.innerHTML=title(m,m.title,'note')+'<textarea placeholder="把想法写在这里…" aria-label="便笺内容" maxlength="30000"></textarea>';
    const box=el.querySelector('textarea');box.value=read(m.id,'');box.oninput=()=>write(m.id,box.value);
  },
  link(m,el){
    const a=document.createElement('a');
    const target=Model.address(m.url);
    if(target){a.href=target;a.rel='noreferrer';if(m.newTab)a.target='_blank';}
    else a.onclick=()=>toast('请在模块设置中输入有效的网址');
    if(m.src){const img=new Image();img.src=m.src;img.alt='';a.append(img);}
    else a.innerHTML=icon('external');
    a.append(document.createTextNode(m.text));el.append(a);
  },
  ai(m,el){el.innerHTML='<button>'+icon('spark')+esc(m.text)+'</button>';el.firstChild.onclick=()=>openAI('');}
};
// Only wake at the precision the visible modules need. A hidden tab catches up on return.
let tickTimer;
function scheduleTicks(){
  clearTimeout(tickTimer);tickTimer=null;
  if(document.hidden)return;
  let interval=Infinity;
  for(const m of state.items){
    if(m.type==='clock')interval=Math.min(interval,m.seconds?1000:60000);
    if(m.type==='date')interval=Math.min(interval,60000);
    if(m.type==='focus'&&$(m.id)?.firstElementChild.running)interval=1000;
  }
  if(Number.isFinite(interval))tickTimer=setTimeout(updateTime,interval-Date.now()%interval+4);
}
function updateTime(){
  if(!document.hidden)document.querySelectorAll('.content').forEach(el=>el.tick?.());
  scheduleTicks();
}
document.addEventListener('visibilitychange',updateTime);
