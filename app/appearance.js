'use strict';
// Style changes are part of the same transaction as layout edits.
const Appearance=(()=>{
  const root=document.documentElement;
  const scheme=matchMedia('(prefers-color-scheme: dark)');
  const builtIn={orbit:'#a094ff',dawn:'#459992',dusk:'#679fdb'};
  const suggested=['#9584ff','#499af4','#20af95','#f48b53','#eb78a5'];
  const labels={
    clock:{light:'纤细',modern:'简洁',serif:'衬线',flip:'翻页'},
    search:{pearl:'珠光',smoke:'暗夜',clear:'透亮',paper:'白纸'},
    links:{native:'原彩',glass:'琉璃',mono:'单色'}
  };
  let sampled='',frame=null,loadedFont=null,fontKey='',revision=0;
  const pendingFonts=new Set();
  const hex=n=>Math.round(n).toString(16).padStart(2,'0');
  const rgb=color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
  function automatic(){
    const w=state.wall;
    if(Object.hasOwn(builtIn,w.kind))return builtIn[w.kind];
    if(w.kind==='color')return w.color;
    if(w.kind==='gradient'){
      const end=rgb(w.color2);
      return '#'+rgb(w.color).map((v,i)=>hex((v+end[i])/2)).join('');
    }
    return sampled||builtIn.orbit;
  }
  const luma=([r,g,b])=>r*.299+g*.587+b*.114;
  function brightness(m){
    const w=state.wall;
    if(w.kind==='color')return luma(rgb(w.color));
    if(w.kind==='gradient'){
      const t=(m.x*.4+m.y*.6)/100;
      return luma(rgb(w.color))*(1-t)+luma(rgb(w.color2))*t;
    }
    if(w.kind==='dawn')return m.y<45?220:105;
    if(!frame||!['local','sync'].includes(w.kind))return 70;
    const {width,height,pixels}=frame;
    const ratio=(w.fit==='cover'?Math.max:Math.min)(innerWidth/width,innerHeight/height);
    const x=Math.floor(12+24*(m.x/100-.5)*innerWidth/(width*ratio));
    const y=Math.floor(12+24*(m.y/100-.5)*innerHeight/(height*ratio));
    let sum=0,n=0;
    for(let i=Math.max(0,x-2);i<=Math.min(23,x+2);i++){
      for(let j=Math.max(0,y-1);j<=Math.min(23,y+1);j++){
        const index=(j*24+i)*4;
        if(pixels[index+3]>127){sum+=luma(pixels.subarray(index,index+3));n++;}
      }
    }
    return n?sum/n:luma(rgb(w.color));
  }
  function ink(m,el){
    if(!('autoInk' in m))return;
    const alpha=m.alpha/100;
    const light=m.autoInk&&m.face!=='flip'&&(
      brightness(m)*(1-state.wall.dim/100)*(1-alpha)+luma(rgb(m.background))*alpha>148
    );
    el.classList.toggle('dark-ink',light);
    el.style.color=m.autoInk?(light?'#17243a':'#ffffff'):m.ink;
  }
  function paint(){
    const look=state.look;
    root.dataset.scheme=look.mode==='system'?(scheme.matches?'dark':'light'):look.mode;
    root.dataset.motion=look.motion&&state.wall.fps?'on':'off';
    root.style.setProperty('--tone',look.accent==='auto'?automatic():look.accent);
    for(const item of state.items){
      if(item.autoInk&&$(item.id))ink(item,$(item.id).firstElementChild);
    }
    const btn=$('wallLabel');
    btn.hidden=editing||!state.gear.wallLabel||!state.items.length;
    btn.classList.toggle('left',state.gear.side!=='left');
    const title=Model.themes[state.wall.kind]||(state.wall.kind==='local'?'本地壁纸':'桌面同步');
    if(btn.dataset.kind!==state.wall.kind){
      btn.dataset.kind=state.wall.kind;
      btn.innerHTML=icon('image')+'<span>'+title+'</span>'+icon('right');
    }
  }
  scheme.addEventListener('change',paint);
  // Sample a single, tiny frame on media changes. Never sample inside the animation loop.
  function sample(media){
    sampled='';frame=null;paint();
    if(!media||!['local','sync'].includes(state.wall.kind))return;
    media.addEventListener(media.tagName==='VIDEO'?'loadeddata':'load',()=>{
      if(!media.isConnected)return;
      try{
        const canvas=document.createElement('canvas');canvas.width=canvas.height=24;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(media,0,0,24,24);
        const pixels=ctx.getImageData(0,0,24,24).data,bins=new Map();
        frame={pixels,width:media.naturalWidth||media.videoWidth,height:media.naturalHeight||media.videoHeight};
        for(let i=0;i<pixels.length;i+=4){
          if(pixels[i+3]<128)continue;
          const r=pixels[i],g=pixels[i+1],b=pixels[i+2];
          const high=Math.max(r,g,b),low=Math.min(r,g,b);
          if(high<35||low>225)continue;
          const k=(r>>5)*64+(g>>5)*8+(b>>5);
          const bin=bins.get(k)||[0,0,0,0,0];
          bin[0]+=r;bin[1]+=g;bin[2]+=b;bin[3]++;bin[4]+=10+high-low;
          bins.set(k,bin);
        }
        const best=[...bins.values()].sort((a,b)=>b[4]-a[4])[0];
        if(best)sampled='#'+best.slice(0,3).map(n=>hex(n/best[3])).join('');
        paint();
      }catch{/* Local media may prohibit canvas readback. Keep the default accent. */}
    },{once:true});
  }
  async function syncFont(){
    const key=state.look.fontId;
    if(fontKey===key)return;
    fontKey=key;
    const token=++revision;
    if(loadedFont)document.fonts.delete(loadedFont);
    loadedFont=null;root.classList.remove('local-font');
    if(!key)return;
    try{
      const file=await mediaDB('get',key);
      const face=await new FontFace('NebulaLocal',await file.arrayBuffer()).load();
      if(token!==revision)return;
      document.fonts.add(face);loadedFont=face;root.classList.add('local-font');
    }catch{if(token===revision)toast('无法加载本地字体，请重新选择');}
  }
  async function importFont(file){
    if(!file)return;
    if(!/\.(ttf|otf|woff2?)$/i.test(file.name)||file.size>24*1024*1024)return toast('请选择 24 MB 以内的 TTF、OTF 或 WOFF 字体');
    const current=state;
    try{
      await new FontFace('NebulaTest',await file.arrayBuffer()).load();
      const key='font-'+uid();
      await mediaDB('put',key,file);
      if(!editing||current!==state){await mediaDB('delete',key);return;}
      pendingFonts.add(key);
      Object.assign(state.look,{fontId:key,fontName:file.name});
      remember();syncFont();if(page==='appearance')refreshPanel();
    }catch{toast('字体无法加载或本地空间不足');}
  }
  function finishFonts(old){
    if(old)pendingFonts.add(old);
    for(const key of pendingFonts)if(key!==state.look.fontId)mediaDB('delete',key).catch(()=>{});
    pendingFonts.clear();
  }
  function sampleHTML(type,name){
    if(type==='clock')return name==='flip'?'<b>10</b><b>08</b>':'10:08';
    if(type==='search')return '<i>'+icon('search')+'<u></u></i>';
    return ['github','bilibili','youtube'].map(key=>'<b class="tile '+key+'">'+brand(key)+'</b>').join('');
  }
  function choices(type,title){
    const items=state.items.filter(m=>m.type===type);
    const choices=Object.entries(labels[type]).map(([name,label])=>{
      const values=Object.entries(Model.recipes[type][name]);
      const pressed=items.every(m=>values.every(([key,v])=>m[key]===v));
      return '<button data-recipe="'+type+'" data-value="'+name+'" aria-pressed="'+pressed+'">'+
        '<span class="sample '+name+'" data-pack="'+name+'">'+sampleHTML(type,name)+'</span>'+label+'</button>';
    }).join('');
    return '<h4>'+title+(items.length>1?'<small>应用到同类模块</small>':'')+'</h4>'+
      (items.length?'<div class="choices '+type+'-choices">'+choices+'</div>':
        '<button class="emptyType" data-insert="'+type+'">'+icon('plus')+'添加'+Model.types[type][0]+'</button>');
  }
  function refreshPanel(){
    const top=$('panel').scrollTop;
    panel();$('panel').scrollTop=top;
  }
  function panel(){
    const look=state.look;
    const modes=[['system','跟随系统','system'],['light','浅色','sun'],['dark','深色','moon']];
    const custom=look.accent!=='auto'&&!suggested.includes(look.accent);
    const first=state.items.find(m=>m.type==='links');
    $('panel').innerHTML='<h2>外观</h2><h4>界面模式</h4><div class="modes">'+
      modes.map(([value,label,glyph])=>'<button data-mode-ui="'+value+'" aria-pressed="'+(value===look.mode)+'">'+icon(glyph)+label+'</button>').join('')+
      '</div><h4>主题色<small id="toneLabel"></small></h4><div class="swatches">'+
      ['auto',...suggested].map((color,i)=>'<button data-tone="'+color+'" title="'+['跟随壁纸','鸢尾紫','晴空蓝','薄荷绿','日落橙','樱花粉'][i]+'" style="--swatch:'+(i?color:automatic())+'">'+(i?icon('check'):icon('image'))+'</button>').join('')+
      '<label class="wheel" title="自定义主题色">'+icon('plus')+'<input id="accentInput" aria-label="自定义主题色" type="color" value="'+(custom?look.accent:automatic())+'"></label></div>'+
      choices('clock','时钟样式')+choices('search','搜索框')+choices('links','快捷图标')+
      (first?'<div class="group iconSizing">'+control(first,'iconSize','图标大小','range',[24,100])+control(first,'roundness','圆角 %','range',[0,50])+control(first,'gap','图标间距','range',[0,60])+'</div>':'')+
      '<h4>主页字体</h4><div class="group"><div class="row"><button class="lineBtn" id="pickFont">'+icon('type')+'<span>'+esc(look.fontName||'导入本地字体')+'</span>'+icon('upload')+'</button>'+
      (look.fontId?svgBtn('x','恢复模块字体','id="removeFont"'):'')+'</div></div><p>支持 TTF、OTF、WOFF 和 WOFF2，最大 24 MB。字体只保存在本机。</p>'+
      '<div class="group">'+control(look,'motion','界面过渡动画','switch')+'</div>';
    function swatches(){
      $('toneLabel').textContent=look.accent==='auto'?'跟随壁纸':look.accent.toUpperCase();
      for(const b of $('panel').querySelectorAll('[data-tone]'))b.setAttribute('aria-pressed',b.dataset.tone===look.accent);
      $('accentInput').parentElement.classList.toggle('chosen',look.accent!=='auto'&&!suggested.includes(look.accent));
    }
    swatches();
    for(const b of $('panel').querySelectorAll('[data-mode-ui]'))b.onclick=()=>{
      look.mode=b.dataset.modeUi;remember();paint();refreshPanel();
    };
    for(const b of $('panel').querySelectorAll('[data-tone]'))b.onclick=()=>{
      look.accent=b.dataset.tone;remember();paint();swatches();$('accentInput').value=look.accent==='auto'?automatic():look.accent;
    };
    $('accentInput').oninput=e=>{look.accent=e.target.value;paint();swatches();};
    $('accentInput').onchange=remember;
    for(const b of $('panel').querySelectorAll('[data-recipe]'))b.onclick=()=>{
      const type=b.dataset.recipe;
      Model.styleItems(state.items,type,b.dataset.value);
      remember();for(const m of state.items)if(m.type===type)refreshItem(m);
      refreshPanel();
    };
    for(const b of $('panel').querySelectorAll('[data-insert]'))b.onclick=()=>add(b.dataset.insert);
    for(const input of $('panel').querySelectorAll('[data-prop]')){
      const prop=input.dataset.prop;
      input.oninput=()=>{
        if(prop==='motion'){look.motion=input.checked;paint();return;}
        input.parentNode.querySelector('output').value=input.value;
        for(const m of state.items)if(m.type==='links'){
          m[prop]=Number(input.value);styleLinks(m,$(m.id).firstElementChild);
        }
      };
      input.onchange=remember;
    }
    $('pickFont').onclick=()=>{$('fontFile').value='';$('fontFile').click();};
    if($('removeFont'))$('removeFont').onclick=()=>{
      look.fontId=look.fontName='';remember();syncFont();refreshPanel();
    };
  }
  $('fontFile').onchange=e=>importFont(e.target.files[0]);
  return {paint,panel,sample,ink,syncFont,finishFonts};
})();
