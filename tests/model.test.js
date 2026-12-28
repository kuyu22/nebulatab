'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const model=require('../app/model.js');
const fs=require('node:fs');
const path=require('node:path');
test('duration changes preserve elapsed time and do not restart completed sessions',()=>{
  const now=2_000_000;
  const running={minutes:25,end:now+20*60_000};
  assert.deepEqual(model.retimeFocus(running,40,now),{minutes:40,end:now+35*60_000});
  assert.ok(model.retimeFocus(running,4,now).end<=now);
  assert.deepEqual(model.retimeFocus({minutes:25,left:601},20,now),{minutes:20,left:301});
  assert.deepEqual(model.retimeFocus({minutes:25,left:601},5,now),{minutes:5,left:0});
  assert.deepEqual(model.retimeFocus({minutes:25,end:now-1},45,now),{minutes:45});
  assert.deepEqual(model.retimeFocus({},15,now),{minutes:15});
});
test('each focus timer keeps its own whole-minute duration through import',()=>{
  const state=model.create(false);
  state.items=[0,17,45.8,121].map(minutes=>model.moduleOf('focus',50,50,{minutes}));
  assert.deepEqual(model.validate(model.portable(state),true).items.map(m=>m.minutes),[1,17,46,120]);
});
test('all templates round-trip with fresh ids on import',()=>{
  for(const mobile of [true,false])for(const template of ['orbit','minimal','via','studio','blank']){
    const config=model.create(mobile);
    config.items=model.template(template,mobile);
    assert.deepEqual(model.validate(config),config);
    const file=model.validate(config,true);
    assert.equal(config.items.length,file.items.length);
    for(let i=0;i<config.items.length;i++)assert.notEqual(config.items[i].id,file.items[i].id);
  }
});
test('all shortcut presets use the new sites in the same slots',()=>{
  const expected=[
    ['GitHub','https://github.com/','github'],['哔哩哔哩','https://www.bilibili.com/','bilibili'],
    ['YouTube','https://www.youtube.com/','youtube'],['X','https://x.com/','x'],
    ['Gmail','https://mail.google.com/','gmail'],['ChatGPT','https://chatgpt.com/','chatgpt'],
    ['谷歌翻译','https://translate.google.com/','translate']
  ];
  for(const mobile of [true,false])for(const template of ['orbit','via','studio']){
    const row=model.template(template,mobile).find(item=>item.type==='links');
    assert.deepEqual(row.links,expected);
  }
  assert.deepEqual(model.moduleOf('links').links,expected);
  for(const [name,,key] of expected)assert.equal(model.linkIcons.get(key),name);
});
test('upgrade only a pristine legacy shortcut list, preserving imports and edits',()=>{
  const original=model.create(false);
  const row=original.items.find(item=>item.type==='links');
  delete row.linksVersion;
  row.links[3]=['知乎','https://www.zhihu.com/','zhihu'];
  row.links[5]=['Figma','https://www.figma.com/','figma'];
  row.links[6]=['Notion','https://www.notion.so/','notion'];
  const restored=config=>model.validate(config).items.find(item=>item.type==='links');
  const migrated=restored(original);
  assert.deepEqual(migrated.links,model.moduleOf('links').links);
  assert.equal(migrated.id,row.id);
  assert.equal(migrated.pack,row.pack);
  assert.deepEqual(restored(model.validate(original,true)).links,row.links);
  for(const edit of [a=>a.reverse(),a=>a.pop(),a=>a[3][1]='https://example.org/',a=>a[6][0]='Notes',a=>a[5][2]='google']){
    const changed=structuredClone(original);
    const links=changed.items.find(item=>item.type==='links').links;
    edit(links);
    assert.deepEqual(restored(changed).links,links);
  }
  for(const [name,,key] of row.links)assert.equal(model.linkIcons.get(key),name);
});
test('0.1 layouts keep module IDs, custom colors and the original shortcuts',()=>{
  const old={version:1,items:[
    {id:'mabc',type:'clock',size:118,font:'mono'},
    {id:'mdef',type:'links',links:[['My site','https://example.org/','']],background:'#123abc'},
    {id:'mghi',type:'memo',title:'日记'}
  ],gear:{visible:false,side:'left'},wall:{kind:'dawn'}};
  const result=model.validate(old);
  assert.equal(result.look.mode,'system');
  assert.deepEqual(result.gear,{visible:false,side:'left',wallLabel:false,snap:true});
  for(const [i,item] of old.items.entries()){
    for(const [key,value] of Object.entries(item))assert.deepEqual(result.items[i][key],value);
  }
  assert.equal(result.items[1].pack,'native');
});
test('appearance recipes preserve module content, IDs, layout and unrelated settings',()=>{
  const config=model.create(false);
  const original=structuredClone(config);
  const [clock,,search,links]=config.items;
  model.styleItems(config.items,'clock','flip');
  model.styleItems(config.items,'search','smoke');
  model.styleItems(config.items,'links','mono');
  assert.equal(clock.face,'flip');
  assert.equal(search.ink,'#ffffff');
  assert.equal(links.pack,'mono');
  for(const [i,item] of original.items.entries()){
    for(const key of ['id','x','y','w','h','size','engine','ai','links','format']){
      assert.deepEqual(config.items[i][key],item[key]);
    }
  }
  assert.throws(()=>model.styleItems(config.items,'clock','constructor'));
  assert.deepEqual(model.validate(config),config);
});
test('portable styles exclude local media and font references, including file names',()=>{
  const config=model.create(true);
  Object.assign(config.look,{mode:'dark',fontId:'font-mabc',fontName:'private.woff2',motion:false,accent:'#10aaff'});
  Object.assign(config.wall,{kind:'local',fileId:'mxyz'});
  const copy=model.portable(config);
  assert.equal(copy.look.fontName,'');assert.equal(copy.look.fontId,'');
  assert.equal(copy.wall.fileId,'');
  assert.equal(config.look.fontName,'private.woff2');
  assert.deepEqual(model.validate(config,true).look,copy.look);
  assert.deepEqual(model.validate(config).look,config.look);
});
test('invalid style names and colors cannot reach CSS',()=>{
  for(const look of [{mode:'custom'},{accent:'red'},{accent:'url(example)'},{motion:1}]){
    assert.throws(()=>model.validate({...model.create(false),look}));
  }
  const c=model.create(false);
  c.items[3].gap=-5;c.items[3].roundness=200;
  const links=model.validate(c).items[3];
  assert.equal(links.gap,0);assert.equal(links.roundness,50);
  c.items[3].pack='made-up';
  assert.throws(()=>model.validate(c));
});
test('motion settings round-trip and older layouts gain bounded defaults',()=>{
  const config=model.create(false);
  const old={...config,wall:{particles:'petal',fps:0,parallax:false,trail:false,ripple:false}};
  const {wall}=model.validate(old);
  assert.equal(wall.fps,0);
  assert.equal(wall.fxSpeed,1);
  assert.equal(wall.fxLight,80);
  assert.equal(wall.trail,false);
  for(const particles of ['stars','snow','rain','petal','firefly','none']){
    Object.assign(config.wall,{particles,fxSpeed:.45,fxLight:33,meteors:false,aurora:false});
    assert.deepEqual(model.validate(model.portable(config),true).wall,config.wall);
  }
  Object.assign(config.wall,{fxSpeed:4,fxLight:-30});
  assert.equal(model.validate(config).wall.fxSpeed,2);
  assert.equal(model.validate(config).wall.fxLight,10);
  for(const extra of [{particles:'unknown'},{meteors:1},{fxSpeed:Infinity},{aurora:'yes'}]){
    assert.throws(()=>model.validate({...config,wall:{...config.wall,...extra}}));
  }
});
test('independent module copies keep their own settings',()=>{
  const a=model.moduleOf('links'),b=model.moduleOf('links');
  a.links.pop();
  assert.equal(b.links.length,7);
  assert.notEqual(a.id,b.id);
});
test('import cannot activate sync or supply remote image URLs',()=>{
  const config=model.create(false);
  config.wall.kind='sync';
  config.wall.fileId='m123';
  assert.equal(model.validate(config,true).wall.kind,'orbit');
  assert.equal(model.validate(config,true).wall.fileId,'');
  config.items.push(model.moduleOf('logo',50,50,{src:'https://example.org/image.jpg'}));
  assert.throws(()=>model.validate(config,true));
});
test('invalid modules, switches and duplicate identities are rejected',()=>{
  const config=model.create(false);
  config.items.push(config.items[0]);
  assert.throws(()=>model.validate(config));
  config.items=[{type:'__proto__'}];
  assert.throws(()=>model.validate(config));
  config.items=[model.moduleOf('ai',{x:0})];
  assert.throws(()=>model.validate(config));
  config.items=[];
  config.wall.fps=300;
  assert.throws(()=>model.validate(config));
});
test('links only navigate to web addresses',()=>{
  assert.equal(model.address('example.org'),'https://example.org/');
  assert.equal(model.address('http://localhost:8123/'),'http://localhost:8123/');
  for(const value of ['javascript:alert(1)','file:///etc/passwd','abc def','data:text/html,hi','https://u:p@example.com','chrome://newtab']){
    assert.equal(model.address(value),null);
  }
});
test('shortcut uploads accept only bounded inline PNGs',()=>{
  const state=model.create(false);
  const row=state.items[3].links[0];
  row[2]='data:image/png;base64,YWJj';
  assert.deepEqual(model.validate(state),state);
  for(const value of ['https://example.org/a.png','data:image/svg+xml;base64,YWJj','data:image/png;base64,'+'a'.repeat(100000)]){
    row[2]=value;
    assert.throws(()=>model.validate(state));
  }
});
test('Manifest V3 points at local assets with no mandatory host access',()=>{
  const base=path.resolve(__dirname,'../app');
  const manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.json')));
  assert.equal(manifest.manifest_version,3);
  assert.equal(manifest.host_permissions,undefined);
  assert.equal(manifest.permissions,undefined);
  assert.equal(manifest.version,require('../package.json').version);
  for(const lang of [manifest.default_locale,'en']){
    const messages=JSON.parse(fs.readFileSync(path.join(base,'_locales',lang,'messages.json')));
    for(const field of ['name','description']){
      const key=manifest[field].match(/^__MSG_(\w+)__$/)[1];
      assert.ok(messages[key].message.length>0&&messages[key].message.length<=(field==='name'?75:132));
    }
  }
  for(const size of [16,32,48,128]){
    const png=fs.readFileSync(path.join(base,manifest.icons[size]));
    assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);
  }
  const html=fs.readFileSync(path.join(base,manifest.chrome_url_overrides.newtab),'utf8');
  for(const [,src] of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(fs.existsSync(path.join(base,src)),src);
  assert.doesNotMatch(html,/<script[^>]*>\s*[^<\s]/);
});
