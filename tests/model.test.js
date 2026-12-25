'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const model=require('../app/model.js');
const fs=require('node:fs');
const path=require('node:path');
test('all templates round-trip with fresh ids on import',()=>{
  for(const mobile of [true,false])for(const template of ['minimal','via','studio','blank']){
    const config=model.create(mobile);
    config.items=model.template(template,mobile);
    assert.deepEqual(model.validate(config),config);
    const file=model.validate(config,true);
    assert.equal(config.items.length,file.items.length);
    for(let i=0;i<config.items.length;i++)assert.notEqual(config.items[i].id,file.items[i].id);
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
test('Manifest V3 points at local assets with no mandatory host access',()=>{
  const base=path.resolve(__dirname,'../app');
  const manifest=JSON.parse(fs.readFileSync(path.join(base,'manifest.json')));
  assert.equal(manifest.manifest_version,3);
  assert.equal(manifest.host_permissions,undefined);
  const html=fs.readFileSync(path.join(base,manifest.chrome_url_overrides.newtab),'utf8');
  for(const [,src] of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(fs.existsSync(path.join(base,src)),src);
  assert.doesNotMatch(html,/<script[^>]*>\s*[^<\s]/);
});
