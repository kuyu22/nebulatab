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
  return parts.join('　');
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
function linkEditor(m,index) {
  const row=m.links[index];
  const dialog=$('linkDialog');
  dialog.querySelector('h2').textContent=row?'编辑快捷方式':'添加快捷方式';
  $('linkName').value=row?.[0]||'';
  $('linkUrl').value=row?.[1]||'';
  $('linkIcon').innerHTML=[['','首字母'],...Model.moduleOf('links').links.map(([name,,key])=>[key,name]),['google','Google']].map(([key,name])=>`<option value="${key}">${name}</option>`).join('');
  $('linkIcon').value=row?.[2]||'';
  $('deleteLink').hidden=!row;
  const error=dialog.querySelector('.error');
  error.textContent='';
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
    m.links[index]=[name,url,$('linkIcon').value];
    commit();
  };
  dialog.showModal();
}
function linkWidget(m,el) {
  el.style.setProperty('--tile',m.iconSize+'px');
  el.innerHTML='<div class="sites"></div>';
  const list=el.firstChild;
  let drag;
  m.links.forEach(([name,url,key],index)=>{
    const tile=document.createElement('div');
    tile.className='site';
    tile.innerHTML=`<a href="${esc(Model.address(url))}" title="${esc(name)}" rel="noreferrer">
      <b class="tile ${esc(key||'initial')}">${brand(key)||esc(Array.from(name)[0])}</b>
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
function focusWidget(m,el){
  let timer=read(m.id,{});
  if(timer.minutes!==m.minutes) timer={minutes:m.minutes};
  el.innerHTML=title(m,'专注计时','timer')+'<div class="countdown"></div><div class="timerActions"><button></button><button>重置</button></div>';
  const [play,reset]=el.querySelectorAll('button');
  const left=()=>timer.end?Math.max(0,Math.ceil((timer.end-Date.now())/1000)):timer.left??m.minutes*60;
  el.tick=()=>{
    const n=left();
    el.querySelector('.countdown').textContent=n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'专注完成';
    play.textContent=timer.end&&n?'暂停':'开始';
  };
  play.onclick=()=>{
    const n=left()||m.minutes*60;
    timer=timer.end&&left()?{minutes:m.minutes,left:n}:{minutes:m.minutes,end:Date.now()+n*1000};
    write(m.id,timer);el.tick();
  };
  reset.onclick=()=>{timer={minutes:m.minutes};write(m.id,timer);el.tick();};
  el.tick();
}
async function allowOrigin(url) {
  if (!globalThis.chrome?.permissions?.request) return true;
  const target=new URL(url);
  return chrome.permissions.request({origins:[target.protocol+'//'+target.hostname+'/*']});
}
async function weatherWidget(m,el){
  el.innerHTML=title(m,m.city||'天气','cloud')+'<button class="weatherData"></button>';
  const btn=el.querySelector('button');
  const cache=read('weather.'+m.city);
  const display=data=>{btn.textContent=data.temp+'°C  ·  '+data.label;btn.title='上次更新 '+new Date(data.time).toLocaleTimeString()+'，点击刷新';};
  if(cache) display(cache);
  else btn.textContent=m.city?'点击获取天气':'设置城市';
  async function refresh(){
    if(!m.city){openEditor(m.id);return;}
    btn.textContent='正在更新…';
    try{
      const query='https://geocoding-api.open-meteo.com/v1/search?language=zh&count=1&name='+encodeURIComponent(m.city);
      const r=await fetch(query,{signal:AbortSignal.timeout(9000)}).then(x=>x.json());
      const city=r.results?.[0];
      if(!city)throw Error('未找到该城市');
      const url='https://api.open-meteo.com/v1/forecast?current=temperature_2m,weather_code&latitude='+city.latitude+'&longitude='+city.longitude;
      const {current}=await fetch(url,{signal:AbortSignal.timeout(9000)}).then(x=>x.json());
      const code=current.weather_code;
      const label=code===0?'晴':code<=3?'多云':code<50?'雾':code<70?'雨':code<80?'雪':code<=82?'阵雨':code<=86?'阵雪':'雷雨';
      const value={time:Date.now(),temp:Math.round(current.temperature_2m),label};
      write('weather.'+m.city,value);display(value);
    }catch{btn.textContent='暂时无法获取，点击重试';}
  }
  btn.onclick=refresh;
  if(!editing&&m.city&&(!cache||Date.now()-cache.time>1800000)) refresh();
}
const widgets={
  clock(m,el){el.tick=()=>{el.textContent=textTime(m,new Date());};el.tick();},
  date(m,el){el.textContent=dateText(m);let day=new Date().getDate();el.tick=()=>{if(day!==new Date().getDate()){day=new Date().getDate();el.textContent=dateText(m);}};},
  search:searchWidget, links:linkWidget,
  text(m,el){el.textContent=m.text;},
  logo(m,el){const img=new Image();img.src=m.src||'assets/mark.svg';img.alt='Logo';el.append(img);},
  tasks:tasksWidget,focus:focusWidget,weather:weatherWidget,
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
setInterval(()=>{if(!document.hidden) document.querySelectorAll('.content').forEach(el=>el.tick?.());},1000);
