'use strict';
const Model = (() => {
  const engines = {
    google:['Google','https://www.google.com/search?q='],
    bing:['必应','https://www.bing.com/search?q='],
    baidu:['百度','https://www.baidu.com/s?wd='],
    duck:['DuckDuckGo','https://duckduckgo.com/?q='],
    github:['GitHub','https://github.com/search?q=']
  };
  const defaultLinks = [
    ['GitHub','https://github.com/','github'],['哔哩哔哩','https://www.bilibili.com/','bilibili'],
    ['YouTube','https://www.youtube.com/','youtube'],['X','https://x.com/','x'],
    ['Gmail','https://mail.google.com/','gmail'],['ChatGPT','https://chatgpt.com/','chatgpt'],
    ['谷歌翻译','https://translate.google.com/','translate']
  ];
  const previousLinks=[
    ...defaultLinks.slice(0,3),['知乎','https://www.zhihu.com/','zhihu'],
    defaultLinks[4],['Figma','https://www.figma.com/','figma'],['Notion','https://www.notion.so/','notion']
  ];
  // Keep icons selectable even when their sites leave the default row.
  const linkIcons=new Map([['','首字母']]);
  for(const [name,,key] of [...defaultLinks,...previousLinks])linkIcons.set(key,name);
  linkIcons.set('google','Google');
  function isPreviousDefault(links){
    return links.length===previousLinks.length&&previousLinks.every((row,i)=>row.every((value,j)=>value===links[i][j]));
  }
  const types = {
    clock:['时钟','clock',460,160,112,{alpha:0,format:'24',seconds:false,font:'light',face:'plain',autoInk:false}],
    date:['日期','calendar',480,48,18,{alpha:0,lunar:true,year:false,autoInk:false}],
    search:['搜索框','search',676,66,16,{ink:'#262734',background:'#ffffff',alpha:95,radius:50,engine:'google',ai:true,placeholder:'搜索或输入网址',newTab:false,custom:''}],
    links:['快捷方式','grid',688,106,14,{alpha:0,links:defaultLinks,linksVersion:2,labels:true,add:true,iconSize:54,pack:'native',roundness:28,gap:28}],
    text:['文字','type',480,76,30,{alpha:0,text:'今天，想做点什么？',font:'normal'}],
    logo:['自定图标','image',160,130,18,{alpha:0,src:''}],
    memo:['便笺','note',312,226,16,{title:'随手记'}],
    tasks:['待办','checkBox',312,256,16,{title:'今天要做'}],
    focus:['专注计时','timer',312,188,16,{minutes:25}],
    weather:['天气','cloud',312,130,16,{city:''}],
    link:['独立链接','external',170,62,16,{text:'常用网站',url:'https://github.com/',src:'',newTab:true}],
    ai:['AI 助手','spark',158,56,16,{text:'AI 助手',radius:48,alpha:48}]
  };
  const themes = {orbit:'星环湖畔',dawn:'远山晨雾',dusk:'松林月夜',color:'纯色',gradient:'渐变'};
  const appearance={mode:'system',accent:'auto',motion:true,fontId:'',fontName:''};
  // Recipes only change visual properties. IDs, positions and user content stay intact.
  const recipes={
    clock:{
      light:{font:'light',face:'plain'},modern:{font:'normal',face:'plain'},
      serif:{font:'serif',face:'plain'},flip:{font:'normal',face:'flip'}
    },
    search:{
      pearl:{ink:'#272537',background:'#ffffff',alpha:87,frost:24,radius:60},
      smoke:{ink:'#ffffff',background:'#13152a',alpha:52,frost:22,radius:60},
      clear:{ink:'#ffffff',background:'#ffffff',alpha:17,frost:16,radius:18},
      paper:{ink:'#232331',background:'#ffffff',alpha:100,frost:0,radius:13}
    },
    links:{native:{pack:'native'},glass:{pack:'glass'},mono:{pack:'mono'}}
  };
  function styleItems(items,type,name){
    if(!Object.hasOwn(recipes,type)||!Object.hasOwn(recipes[type],name))throw Error('未知样式');
    for(const item of items)if(item.type===type)Object.assign(item,recipes[type][name]);
  }
  const wall = {fileId:'',kind:'orbit',color:'#212345',color2:'#a270b7',dim:12,blur:0,volume:0,rate:1,fit:'cover',
    fps:30,particles:'stars',parallax:true,trail:true,ripple:true,amount:45,idle:true,battery:true,
    fxSpeed:1,fxLight:80,aurora:true,meteors:true};
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  let counter=0;
  const uid = () => 'm'+Date.now().toString(36)+(counter++).toString(36);
  function moduleOf(type,x=50,y=50,extra={}) {
    const [,,w,h,size,defaults]=types[type];
    return {id:uid(),type,x,y,w,h,size,locked:false,radius:24,alpha:36,background:'#12142e',ink:'#ffffff',frost:18,...structuredClone(defaults),...extra};
  }
  function template(name,mobile=false) {
    const group=[];
    const add=(type,x,y,props={}) => {
      const item=moduleOf(type,x,y,props);
      if('autoInk' in item)item.autoInk=true;
      group.push(item);
    };
    if(name==='blank') return group;
    if(name==='orbit'){
      add('clock',50,mobile?24:27,mobile?{size:82,h:112,w:346}:{h:148});
      add('date',50,mobile?33:37,{size:mobile?14:16,h:42,w:mobile?354:480});
      add('search',50,mobile?45:48,{...recipes.search.pearl,w:mobile?350:656,h:mobile?54:60,size:mobile?14:16});
      add('links',50,mobile?63:61,{w:mobile?350:688,h:mobile?192:106,iconSize:mobile?46:50,
        size:13,pack:'glass',gap:32,roundness:31});
    } else if(name==='studio' && !mobile) {
      add('clock',50,25,{w:448,h:148,size:104});
      add('date',50,36);
      add('search',50,48,{w:630});
      add('links',50,63,{w:640,iconSize:50});
      add('tasks',14,53);
      add('memo',86,49);
      add('focus',86,76);
    } else if(name==='via') {
      add('logo',50,33,{h:128});
      add('search',50,48,{ai:false,w:596});
      add('links',50,64,{labels:false,iconSize:46});
    } else {
      const simple=name==='minimal';
      add('clock',50,simple?31:25,mobile?{size:80,h:108,w:344}:{});
      add('date',50,simple?43:37,mobile?{w:350,size:15}:{});
      add('search',50,simple?55:49,mobile?{h:54,size:14}:{});
      if (!simple) add('links',50,mobile?67:65,mobile?{w:348,h:182,iconSize:46}:{});
      if (name==='studio' && mobile) add('memo',50,88,{w:340,h:150});
    }
    return group;
  }
  function address(raw) {
    const input=raw.trim();
    if(!input || /[\s\\]/.test(input)) return null;
    try {
      const url=new URL(/^https?:\/\//i.test(input)?input:'https://'+input);
      return ['http:','https:'].includes(url.protocol) && !url.username && !url.password &&
        (url.hostname.includes('.') || url.hostname==='localhost' || url.hostname==='[::1]') ? url.href : null;
    } catch { return null; }
  }
  const uploadedIcon=value=>typeof value==='string'&&value.length<100000&&/^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(value);
  function safeLink(row) {
    return Array.isArray(row) && row.length===3 && row.every(v=>typeof v==='string')
      && row[0].length<=20 && row[1].length<=1024 && address(row[1])
      && (/^[a-z]{0,16}$/.test(row[2])||uploadedIcon(row[2]));
  }
  const ranges={fxSpeed:[.25,2],fxLight:[10,100],x:[0,100],y:[0,100],w:[48,1500],h:[32,950],size:[10,220],radius:[0,120],alpha:[0,100],
    frost:[0,40],iconSize:[24,100],roundness:[0,50],gap:[0,60],minutes:[1,120],dim:[0,95],blur:[0,32],amount:[0,100],rate:[0.25,2],volume:[0,100]};
  const enums={engine:[...Object.keys(engines),'custom'], format:['12','24'],font:['normal','light','serif','mono'],
    mode:['system','dark','light'],pack:['native','glass','mono'],face:['plain','flip'],
    particles:['none','stars','firefly','snow','rain','petal'],fit:['cover','contain'],fps:[0,15,30,60,120]};
  // Running sessions store a deadline in milliseconds. Paused sessions store seconds left.
  function retimeFocus(timer,minutes,now=Date.now()){
    if(timer.minutes===minutes)return timer;
    const change=(minutes-timer.minutes)*60;
    if(Number.isFinite(change)){
      if(timer.end>now)return {minutes,end:timer.end+change*1000};
      if(timer.left>0)return {minutes,left:Math.max(0,timer.left+change)};
    }
    return {minutes};
  }
  function clean(input,base) {
    const out={...base};
    for(const [k,def] of Object.entries(base)){
      if(!Object.hasOwn(input,k)) continue;
      const v=input[k];
      if(typeof def!==typeof v) throw Error('类型不匹配');
      if(Object.hasOwn(ranges,k)){
        if (!Number.isFinite(v)) throw Error('无效数值');
        out[k]=clamp(k==='minutes'?Math.round(v):v,...ranges[k]); continue;
      }
      if(Object.hasOwn(enums,k) && !enums[k].includes(v)) throw Error('不支持的选项');
      if(k==='links' && !(Array.isArray(v)&&v.length<=48&&v.every(safeLink))) throw Error('无效快捷方式');
      if(['ink','background','color','color2'].includes(k) && !/^#[a-f0-9]{6}$/i.test(v)) throw Error('无效颜色');
      if(k==='src' && v && !/^data:image\/(png|jpeg|webp);base64,[a-zA-Z0-9+/=]+$/.test(v)) throw Error('无效图片');
      if(typeof v==='string' && v.length>(k==='src'?480000:2048)) throw Error('内容过长');
      out[k]=v;
    }
    return out;
  }
  function validate(data,fromFile=false) {
    if(data.version!==1 || !Array.isArray(data.items) || data.items.length>32) throw Error('布局格式不受支持');
    const ids=new Set();
    const items=data.items.map(raw=>{
      if(typeof raw.type!=='string'||!Object.hasOwn(types,raw.type)) throw Error('未知模块');
      const entry=clean(raw,moduleOf(raw.type));
      // Only upgrade a pristine pre-0.3.1 row. Mark imported rows as current, even on subsequent reloads.
      if(entry.type==='links'&&!fromFile&&raw.linksVersion===undefined&&isPreviousDefault(entry.links)){
        entry.links=structuredClone(defaultLinks);
      }
      if(!/^m[0-9a-z]+$/.test(entry.id)||ids.has(entry.id)) throw Error('无效模块编号');
      ids.add(entry.id);
      if(fromFile) entry.id=uid();
      return entry;
    });
    const bg=clean(data.wall,wall);
    if(fromFile)bg.fileId='';
    if(!/^m[a-z0-9]+$/.test(bg.fileId))bg.fileId='';
    if(!Object.hasOwn(themes,bg.kind) && (fromFile || !['local','sync'].includes(bg.kind))) bg.kind='orbit';
    const gear=clean(data.gear||{}, {visible:true,side:'right',wallLabel:false,snap:true});
    if(gear.side!=='left')gear.side='right';
    const look=clean(data.look||{},appearance);
    if(look.accent!=='auto'&&!/^#[a-f0-9]{6}$/i.test(look.accent))throw Error('无效主题色');
    if(fromFile||!/^font-m[a-z0-9]+$/.test(look.fontId)){
      look.fontId='';look.fontName='';
    }
    return {version:1,items,wall:bg,gear,look};
  }
  function create(mobile) {
    return {version:1,items:template('orbit',mobile),wall:{...wall},gear:{visible:true,side:'right',wallLabel:true,snap:true},look:{...appearance}};
  }
  function portable(state){
    return {...state,wall:{...state.wall,fileId:''},look:{...state.look,fontId:'',fontName:''}};
  }
  return {types,themes,engines,linkIcons,recipes,styleItems,portable,uploadedIcon,clamp,create,template,moduleOf,validate,address,uid,
    retimeFocus,focusRange:ranges.minutes};
})();
if (typeof module==='object') module.exports=Model;
