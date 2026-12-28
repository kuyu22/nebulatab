'use strict';
const mobile=()=>innerWidth<720;
const layoutKey='layout.v1';
let state=Model.create(mobile()),editing=false,selected=null,page='modules',before,undo=[],redo=[];
let scale=1,zoom=1,toastTimer,previewing=false;
const active=()=>state.items.find(m=>m.id===selected);
function toast(text) {
  clearTimeout(toastTimer);
  const box=$('toast');
  (document.querySelector('dialog[open]')||document.body).append(box);
  box.textContent=text;box.hidden=false;
  toastTimer=setTimeout(()=>box.hidden=true,3200);
}
function save(){return write(layoutKey,state);}
function hidePop(){ $('pop')?.remove(); }
function popover(anchor,items){
  hidePop();
  const menu=document.createElement('div');
  menu.id='pop';menu.className='glass';
  for (const [svg,text,fn] of items) {
    const button=document.createElement('button');
    button.innerHTML=svg+'<span>'+esc(text)+'</span>';
    button.onclick=()=>{hidePop();fn();};
    menu.append(button);
  }
  document.body.append(menu);
  const rect=anchor.getBoundingClientRect();
  menu.style.left=clamp(rect.left,6,innerWidth-menu.offsetWidth-6)+'px';
  menu.style.top=clamp(rect.bottom+10,4,innerHeight-menu.offsetHeight-6)+'px';
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#pop,.engine'))hidePop();});
function remember(){
  const text=JSON.stringify(state);
  if(undo.at(-1)!==text){
    undo.push(text);if(undo.length>50)undo.shift();redo=[];
  }
  $('undo').disabled=undo.length<2;$('redo').disabled=!redo.length;
}
function travel(forward){
  if(forward?redo.length:undo.length>1){
    if(forward)undo.push(redo.pop());else redo.push(undo.pop());
    state=JSON.parse(undo.at(-1));
    remember();render();drawPanel();applyWall();
  }
}
function openEditor(id=null,tab=id?'modules':'appearance'){
  Motion.clearPointer();
  hidePop();before=JSON.stringify(state);editing=true;selected=id;page=tab;
  undo=[];redo=[];remember();$('editor').hidden=false;
  document.body.classList.add('editing');render();drawPanel();
}
function finish(saveChanges){
  if(saveChanges&&!save())return;
  Motion.clearPointer();
  if(!saveChanges)state=JSON.parse(before);
  const original=JSON.parse(before);
  if(saveChanges)for(const m of state.items){
    if(m.type!=='focus')continue;
    const prior=original.items.find(item=>item.id===m.id);
    if(prior&&prior.minutes!==m.minutes)write(m.id,Model.retimeFocus(read(m.id,{}),m.minutes));
  }
  const oldFile=original.wall.fileId;
  Appearance.finishFonts(original.look.fontId);
  for(const key of new Set([oldFile,...uploaded.splice(0)])){
    if(key&&key!==state.wall.fileId)mediaDB('delete',key).catch(()=>{});
  }
  editing=false;selected=null;undo=[];redo=[];before='';
  document.body.classList.remove('editing');$('editor').hidden=true;
  $('panel').replaceChildren();
  if(['#edit','#effects'].includes(location.hash))try{history.replaceState(null,'',location.pathname+location.search);}catch{}
  render();applyWall();
}
function preview(on){
  Motion.clearPointer();
  previewing=on;
  document.body.classList.toggle('editing',!on);
  document.body.classList.toggle('previewing',on);
  $('editor').hidden=on;$('backToEdit').hidden=!on;
  $('board').inert=on;
  layout();
  $(on?'backToEdit':'preview').focus();
}
function position(m,node){
  const w=Math.min(m.w*scale,innerWidth-20),h=Math.min(m.h*scale,innerHeight-20);
  const left=clamp(m.x*innerWidth/100-w/2,8,innerWidth-w-8);
  const top=clamp(m.y*innerHeight/100-h/2,8,innerHeight-h-8);
  if(m.type==='clock'||m.type==='date')Motion.place(m.id,left,top,w,h);
  Object.assign(node.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px'});
  const content=node.firstElementChild;
  Object.assign(content.style,{width:w/scale+'px',height:h/scale+'px',transform:'scale('+scale+')',
    color:m.ink,fontSize:m.size+'px',backgroundColor:m.background+Math.round(m.alpha*2.55).toString(16).padStart(2,'0'),
    backdropFilter:m.alpha&&m.frost?'blur('+m.frost+'px)':'none',borderRadius:m.radius+'px'});
  content.classList.toggle('pane',m.alpha>0);
  Appearance.ink(m,content);
  if(m.type==='clock'){
    const parts=m.seconds?3:2;
    const fitWidth=w/scale/((m.face==='flip'?1.36:1.31)*parts);
    content.style.fontSize=Math.min(m.size,fitWidth,h/scale*.87)+'px';
  }
}
function layout(){
  Motion.resetLayout();
  const w=innerWidth,h=innerHeight;
  scale=mobile()?Math.min(1,w/380,h/740):clamp(Math.min(w/1380,h/850),.65,1.5);
  let left=0,top=0;zoom=1;
  if(editing&&!previewing){
    const areaW=mobile()?w:$('editor').querySelector('aside').offsetLeft-8;
    const areaH=mobile()?$('editor').querySelector('aside').offsetTop-68:h-146;
    zoom=Math.max(.12,Math.min((areaW-(mobile()?24:48))/w,areaH/h));
    left=(areaW-zoom*w)/2;top=(mobile()?54:75)+(areaH-zoom*h)/2;
  }
  $('stage').style.transform=`translate(${left}px,${top}px) scale(${zoom})`;
  $('stage').style.setProperty('--inv',1/zoom);
  state.items.forEach(m=>position(m,$(m.id)));
  hidePop();
}
function fillItem(m,node){
  const el=node.firstElementChild;
  el.replaceChildren();delete el.tick;
  el.className='content '+m.type+' '+(m.font||'');
  el.inert=editing;
  node.classList.toggle('locked',editing&&m.locked);
  widgets[m.type](m,el);
}
function refreshItem(m){
  const node=$(m.id);
  fillItem(m,node);position(m,node);
  if(m.type==='clock'||m.type==='focus')scheduleTicks();
}
function render(){
  Services.cancelWeather();
  Appearance.paint();Appearance.syncFont();
  $('custom').hidden=editing||!state.gear.visible;
  $('custom').classList.toggle('left',state.gear.side==='left');
  $('board').replaceChildren();
  for(const m of state.items){
    const node=document.createElement('section');
    node.id=m.id;node.className='slot';node.dataset.type=m.type;
    const el=document.createElement('div');
    node.append(el);$('board').append(node);fillItem(m,node);
    if(editing){
      const handle=document.createElement('button');
      handle.className='grab';handle.title='拖动'+Model.types[m.type][0];handle.ariaLabel=handle.title;
      node.append(handle);
      node.insertAdjacentHTML('beforeend',svgBtn('resize','拖动调整大小','data-resize'));
      handle.onpointerdown=e=>dragWidget(e,m,node,false);
      handle.onclick=e=>{if(e.detail===0)select(m.id);};
      node.lastChild.onpointerdown=e=>dragWidget(e,m,node,true);
      node.classList.toggle('selected',selected===m.id);
    }
  }
  layout();scheduleTicks();
}
function select(id){
  selected=id;page='modules';
  for(const n of $('board').children)n.classList.toggle('selected',n.id===id);
  drawPanel();
}
function dragWidget(event,m,node,resizing){
  if(event.button!==0)return;
  event.preventDefault();select(m.id);
  if(m.locked)return;
  const handle=event.currentTarget;
  handle.setPointerCapture(event.pointerId);
  const startX=node.offsetLeft,startY=node.offsetTop,w=node.offsetWidth,h=node.offsetHeight;
  const guides={X:[innerWidth/2],Y:[innerHeight/2]};
  if(state.gear.snap)for(const other of $('board').children){
    if(other===node)continue;
    const x=other.offsetLeft,y=other.offsetTop,w=other.offsetWidth,h=other.offsetHeight;
    guides.X.push(x,x+w/2,x+w);guides.Y.push(y,y+h/2,y+h);
  }
  function adjust(e){
    const dx=(e.clientX-event.clientX)/zoom,dy=(e.clientY-event.clientY)/zoom;
    const width=resizing?clamp((w+dx)/scale,48,Math.min(1500,(innerWidth-startX-8)/scale))*scale:w;
    const height=resizing?clamp((h+dy)/scale,32,Math.min(950,(innerHeight-startY-8)/scale))*scale:h;
    const snap=(n,half,axis)=>{
      let distance=6/zoom,offset=0,mark=null;
      if(!e.altKey&&!resizing)for(const target of guides[axis]){
        for(const edge of state.gear.snap?[0,-half,half]:[0]){
          const delta=target-n-edge;
          if(Math.abs(delta)<distance){
            distance=Math.abs(delta);offset=delta;mark=target;
          }
        }
      }
      const line=$('guide'+axis);
      line.hidden=mark===null;
      if(mark!==null)line.style[axis==='X'?'left':'top']=mark+'px';
      return n+offset;
    };
    const x=snap(startX+width/2+(resizing?0:dx),width/2,'X');
    const y=snap(startY+height/2+(resizing?0:dy),height/2,'Y');
    m.x=+(clamp(x,width/2+8,innerWidth-width/2-8)*100/innerWidth).toFixed(2);
    m.y=+(clamp(y,height/2+8,innerHeight-height/2-8)*100/innerHeight).toFixed(2);
    if(resizing){m.w=Math.round(width/scale);m.h=Math.round(height/scale);}
    position(m,node);
  }
  handle.onpointermove=adjust;
  handle.onlostpointercapture=()=>{
    handle.onpointermove=null;$('guideX').hidden=$('guideY').hidden=true;remember();drawPanel();
  };
}
function add(type,copy=false){
  if(state.items.length>=32)return toast('每页最多 32 个模块');
  const offset=state.items.length%7;
  const m=copy?{...structuredClone(active()),id:uid(),locked:false,y:clamp(active().y+8,8,92)}:
    Model.moduleOf(type,50,55+offset*4,mobile()&&type==='clock'?{size:76,w:340}:{});
  if(!copy&&type==='links'&&mobile())Object.assign(m,{iconSize:46,h:186});
  if(!copy&&state.items.length){
    // Prefer the nearest empty part of the page before falling back to overlap.
    const occupied=Array.from($('board').children,n=>[n.offsetLeft,n.offsetTop,n.offsetWidth,n.offsetHeight]);
    const w=Math.min(innerWidth-20,m.w*scale),h=Math.min(innerHeight-20,m.h*scale);
    let score=Infinity;
    for(let y=10;y<=90;y+=5)for(let x=10;x<=90;x+=5){
      const left=clamp(x*innerWidth/100-w/2,8,innerWidth-w-8);
      const top=clamp(y*innerHeight/100-h/2,8,innerHeight-h-8);
      let cost=Math.abs(x-50)+Math.abs(y-61);
      for(const [a,b,c,d] of occupied){
        const dx=Math.min(a+c+8,left+w)-Math.max(a-8,left);
        const dy=Math.min(b+d+8,top+h)-Math.max(b-8,top);
        if(dx>0&&dy>0)cost+=100+dx*dy;
      }
      if(cost<score){score=cost;m.x=x;m.y=y;}
    }
  }
  state.items.push(m);selected=m.id;remember();render();drawPanel();
}
function remove(){
  if(active()?.locked)return toast('请先解锁模块');
  state.items=state.items.filter(m=>m.id!==selected);
  selected=null;remember();render();drawPanel();
}
function control(obj,key,label,kind,opts=''){
  const v=obj[key],attr='data-prop="'+key+'" aria-label="'+esc(label)+'"';
  let input='';
  if(kind==='switch')input=`<input type="checkbox" ${attr} ${v?'checked':''}>`;
  if(kind==='select')input=`<select ${attr}>${Object.entries(opts).map(([id,name])=>`<option value="${esc(id)}" ${String(v)===id?'selected':''}>${esc(name)}</option>`).join('')}</select>`;
  if(kind==='range')input=`<output>${v}</output><input type="range" ${attr} min="${opts[0]}" max="${opts[1]}" step="${opts[2]||1}" value="${v}">`;
  if(kind==='color')input=`<input type="color" ${attr} value="${v}">`;
  if(kind==='text')input=`<input type="text" ${attr} value="${esc(v)}" placeholder="${esc(opts)}" maxlength="512">`;
  return `<label class="field ${kind}"><span>${label}</span>${input}</label>`;
}
function connect(obj,fn){
  $('panel').querySelectorAll('[data-prop]').forEach(input=>{
    const key=input.dataset.prop;
    input.oninput=()=>{
      obj[key]=input.type==='checkbox'?input.checked:typeof obj[key]==='number'?Number(input.value):input.value;
      const output=input.parentNode.querySelector('output');
      if(output) output.value=input.value;
      fn(key);
    };
    input.onchange=()=>remember();
  });
}
function inspect(m){
  const field=(...args)=>control(m,...args);
  let props='';
  if('text'in m)props+=field('text','显示文字','text');
  if('title'in m)props+=field('title','标题','text');
  if('font'in m)props+=field('font','字体','select',{light:'纤细',normal:'简洁',serif:'衬线',mono:'等宽'});
  if(m.type==='clock')props+=field('face','时钟样式','select',{plain:'数字',flip:'翻页'})+field('format','时间制式','select',{'12':'12 小时','24':'24 小时'})+field('seconds','显示秒数','switch');
  if(m.type==='date')props+=field('year','显示年份','switch')+field('lunar','显示农历','switch');
  if(m.type==='link')props+=field('url','目标网址','text')+field('newTab','新标签页打开','switch');
  if(['logo','link'].includes(m.type))props+='<button id="uploadLogo" class="lineBtn">'+icon('upload')+'上传图片或标志</button><p>支持 350 KB 以内的 PNG、JPEG 或 WebP。</p>';
  if(m.type==='search')props+=field('placeholder','提示文字','text')+
    field('engine','搜索引擎','select',{...Object.fromEntries(Object.entries(Model.engines).map(([id,v])=>[id,v[0]])),custom:'自定义'})+
    field('custom','自定义搜索网址，用 %s 代替关键词','text','https://example.com/?q=%s')+
    field('ai','AI 助手入口','switch')+field('newTab','新标签页打开结果','switch');
  if(m.type==='weather')props+=field('city','城市','text','如 北京 或 London')+'<p>保存后点击天气卡片，选择仅查询一次或允许自动更新。天气服务由 Open-Meteo 提供。</p>';
  if(m.type==='focus')props+=field('minutes','专注时长（分钟）','range',Model.focusRange);
  if(m.type==='links')props+=field('labels','显示名称','switch')+field('add','显示添加按钮','switch')+field('pack','图标风格','select',{native:'原彩',glass:'琉璃',mono:'单色'})+field('iconSize','图标大小','range',[24,100])+field('roundness','图标圆角 %','range',[0,50])+field('gap','图标间距','range',[0,60])+
    '<div class="linkList">'+m.links.map(([name],i)=>`<button data-link="${i}">${esc(name)} ${icon('right')}</button>`).join('')+
    (m.links.length<48?`<button data-link="${m.links.length}">添加网站 ${icon('plus')}</button>`:'')+'</div>';
  $('panel').innerHTML=`<div class="row titleRow"><button id="list">${icon('back')}${Model.types[m.type][0]}</button>
    ${svgBtn('copy','复制模块','id="duplicate"')}${svgBtn('trash','移除模块','id="remove"')}</div>
    <div class="group">${props}</div><h4>外观</h4><div class="group">
    ${'autoInk'in m?field('autoInk','根据背景调整文字明暗','switch'):''}
    ${m.type!=='logo'?field('size','字号','range',[10,m.type==='clock'?220:80])+field('ink','文字颜色','color'):''}
    ${field('background','底色','color')+field('alpha','底色不透明度','range',[0,100])+field('frost','背景虚化','range',[0,40])+field('radius','圆角','range',[0,120])}</div>
    <h4>位置与尺寸</h4><div class="group">${field('locked','锁定位置与大小','switch')}
    ${field('x','水平位置','range',[0,100,.1])+field('y','垂直位置','range',[0,100,.1])+field('w','宽度','range',[48,1500])+field('h','高度','range',[32,950])}
    <div class="row"><button id="under">置于底层</button><button id="over">置于顶层</button></div></div>`;
  $('list').onclick=()=>select(null);$('remove').onclick=remove;$('duplicate').onclick=()=>add(m.type,true);
  const lockControls=()=>{
    for(const key of ['x','y','w','h'])$('panel').querySelector('[data-prop="'+key+'"]').disabled=m.locked;
    $('remove').disabled=m.locked;
  };
  lockControls();
  for (const id of ['under','over']) $(id).onclick=()=>{
    state.items=state.items.filter(item=>item!==m);
    state.items[id==='over'?'push':'unshift'](m);remember();render();
  };
  document.querySelectorAll('[data-link]').forEach(b=>b.onclick=()=>linkEditor(m,+b.dataset.link));
  if($('uploadLogo'))$('uploadLogo').onclick=()=>{
    $('logoFile').onchange=()=>{
      const file=$('logoFile').files[0];if(!file)return;
      if(file.size>350000||!/^image\/(png|webp|jpeg)$/.test(file.type))return toast('请选择 350 KB 以内的 PNG、JPEG 或 WebP');
      const reader=new FileReader();
      reader.onload=()=>{m.src=reader.result;remember();render();};
      reader.readAsDataURL(file);
    };
    $('logoFile').value='';$('logoFile').click();
  };
  connect(m,key=>{
    if(key==='ink'&&m.autoInk){
      m.autoInk=false;$('panel').querySelector('[data-prop=autoInk]').checked=false;
    }
    if(key==='engine'&&m.engine==='custom'&&!m.custom)toast('请在下方填写搜索网址');
    if(key==='seconds'){
      m.w=m.seconds?Math.max(m.w,550):m.w;
      if(m.seconds&&mobile())m.size=Math.min(m.size,67);
    }
    if(key==='locked')lockControls();
    if(['x','y','w','h','ink','background','size','alpha','frost','radius'].includes(key))position(m,$(m.id));
    else refreshItem(m);
  });
}
function modulePanel(){
  const m=active();if(m)return inspect(m);
  $('panel').innerHTML=`<h2>添加模块</h2><div class="tileGrid">${Object.entries(Model.types).map(([key,[label,g]])=>
    `<button data-add="${key}">${icon(g)}<span>${label}</span></button>`).join('')}</div>
    <h4>当前布局 · ${state.items.length}</h4><div class="group list">
    ${state.items.map(m=>`<button data-id="${m.id}">${icon(Model.types[m.type][1])}<span>${esc(m.title||m.text||Model.types[m.type][0])}</span>${icon(m.locked?'lock':'right')}</button>`).join('')||'<p>空白画布，选择上方模块开始。</p>'}</div>`;
  document.querySelectorAll('[data-add]').forEach(btn=>btn.onclick=()=>add(btn.dataset.add));
  document.querySelectorAll('[data-id]').forEach(btn=>btn.onclick=()=>select(btn.dataset.id));
}
function settingsPanel(){
  $('panel').innerHTML=`<h2>布局预设</h2><div class="templates">${[['orbit','星环'],['minimal','极简'],['via','图标导航'],['studio','工作台'],['blank','空白']].map(([type,name])=>
    `<button data-layout="${type}"><div class="mini ${type}"><b></b><i></i><s></s><u></u></div>${name}</button>`).join('')}</div>
    <p>切换会替换当前模块，可以撤销。便笺和待办不会随新布局显示。</p>
    <h4>编辑与显示</h4><div class="group">${control(state.gear,'visible','显示自定义按钮','switch')+control(state.gear,'side','按钮位置','select',{left:'左下角',right:'右下角'})+control(state.gear,'wallLabel','显示壁纸入口','switch')+control(state.gear,'snap','模块间对齐吸附','switch')}</div>
    <p>按 E、右击或长按空白处，都能再次编辑。按 / 聚焦搜索。</p>
    <h4>配置文件</h4><div class="group">
    <button class="lineBtn" id="export">${icon('download')}导出布局</button>
    <button class="lineBtn" id="import">${icon('upload')}导入布局</button></div>
    <p>导出包含模块文字、城市、网址、Logo、快捷图标和样式。不会导出便笺、待办、聊天、密钥、本地壁纸、字体文件或联网和同步授权。</p>
    <h4>隐私与联网</h4><div class="group">
    <a class="lineBtn" href="privacy.html" target="_blank" rel="noreferrer">${icon('note')}隐私政策</a>
    <button class="lineBtn" id="revoke">${icon('lock')}撤销联网授权</button></div>
    <p>撤销立即生效，独立于布局的保存和取消。</p>`;
  $('revoke').onclick=()=>$('revokeDialog').showModal();
  document.querySelectorAll('[data-layout]').forEach(b=>b.onclick=()=>{
    state.items=Model.template(b.dataset.layout,mobile());remember();render();
  });
  connect(state.gear,()=>{});
  $('export').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(Model.portable(state),null,2)],{type:'application/json'}));
    a.download='nebulatab-layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  $('import').onclick=()=>{$('configFile').value='';$('configFile').click();};
}
$('configFile').onchange=async()=>{
  const file=$('configFile').files[0];if(!file)return;
  try{
    if(file.size>4000000) throw Error('配置文件过大');
    state=Model.validate(JSON.parse(await file.text()),true);
    remember();render();drawPanel();applyWall();toast('已载入布局，点击完成保存');
  }catch{toast('无法读取此配置，请选择有效的星页布局文件');}
};
const tabs=[['appearance','palette','外观',Appearance.panel],['modules','grid','模块',modulePanel],['wall','image','壁纸',wallPanel],['effects','spark','动效',effectPanel],['settings','layout','布局',settingsPanel]];
function drawPanel(){
  $('tabs').innerHTML=tabs.map(([key,g,label])=>`<button class="${page===key?'active':''}" data-tab="${key}">${icon(g)}${label}</button>`).join('');
  $('tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{
    page=b.dataset.tab;selected=null;
    $('board').querySelector('.selected')?.classList.remove('selected');drawPanel();
  });
  tabs.find(row=>row[0]===page)[3]();$('panel').scrollTop=0;
}
for(const [id,key] of Object.entries({preview:'eye',undo:'undo',redo:'redo',wide:'expand'}))$(id).innerHTML=icon(key);
$('custom').innerHTML=icon('pencil')+'<span>自定义</span>';
$('done').innerHTML=icon('check')+'完成';
$('wallLabel').onclick=()=>openEditor(null,'wall');
$('preview').onclick=()=>preview(true);
$('backToEdit').onclick=()=>preview(false);
document.querySelectorAll('.close').forEach(btn=>{btn.innerHTML=icon('x');btn.onclick=()=>btn.closest('dialog').close();});
$('custom').onclick=()=>openEditor();
$('done').onclick=()=>finish(true);
$('cancel').onclick=()=>finish(false);
$('undo').onclick=()=>travel(false);
$('redo').onclick=()=>travel(true);
$('stage').oncontextmenu=e=>{
  if(e.target.closest('.slot'))return;
  e.preventDefault();if(!editing)openEditor();
};
let hold;
$('stage').addEventListener('pointerdown',e=>{
  if(previewing||e.target.closest('.slot'))return;
  if(editing) {if(selected)select(null);}
  else if(e.pointerType==='touch')hold=setTimeout(()=>openEditor(),650);
});
for(const key of ['pointerup','pointercancel','pointermove'])addEventListener(key,()=>clearTimeout(hold));
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||e.isComposing)return;
  if(previewing){if(e.key==='Escape')preview(false);return;}
  if(e.key==='Escape'){if($('pop'))hidePop();else if(editing)selected?select(null):finish(false);return;}
  if(e.target.matches('input,textarea,select'))return;
  if(editing&&(e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();travel(e.shiftKey);return;}
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(!editing&&e.key.toLowerCase()==='e'){e.preventDefault();openEditor();}
  if(!editing&&e.key==='/'){e.preventDefault();document.querySelector('.search input')?.focus();}
  if(editing&&selected&&e.key==='Delete')remove();
});
addEventListener('resize',layout);
addEventListener('storage',e=>{
  if(e.key!=='nebula.'+layoutKey||!e.newValue||editing||document.querySelector('dialog[open]'))return;
  try{state=Model.validate(JSON.parse(e.newValue));render();applyWall();}catch{}
});
try{const data=read(layoutKey);if(data)state=Model.validate(data);else if(matchMedia('(prefers-reduced-motion: reduce)').matches)state.wall.fps=0;}
catch{toast('已使用默认布局，原配置暂时无法读取');}
render();applyWall();
if(location.hash==='#edit')openEditor();
else if(location.hash==='#effects')openEditor(null,'effects');
else Motion.enter();
