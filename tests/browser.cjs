'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {readFileSync}=require('node:fs');

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
 try{
 const errors=[];
 async function setup(width,height){
   const page=await browser.newPage({viewport:{width,height}});
   page.on('pageerror',error=>{errors.push(error.message);console.error(error);});
   page.setDefaultTimeout(5000);
   await page.route('**/*',async route=>{
     const url=new URL(route.request().url());
     if(url.hostname==='localhost'){
       const path=url.pathname.slice(1)||'index.html';
       if(!/^(assets\/[a-zA-Z0-9.\-]+|[a-z]+\.(html|js|css))$/.test(path))return route.abort();
       return route.fulfill({path:resolve('app/'+path)});
     }
     if(url.hostname==='api.example.com'&&url.pathname==='/v1/chat/completions'){
       assert.equal(route.request().headers().authorization,'Bearer test-only');
       return route.fulfill({status:200,contentType:'text/event-stream',headers:{'Access-Control-Allow-Origin':'*'},
         body:'data: {"choices":[{"delta":{"content":"你好"}}]}\n\ndata: [DONE]\n\n'});
     }
     errors.push(url.href);return route.abort();
   });
   await page.goto('http://localhost/');
   await page.waitForSelector('.content.clock');
   await page.evaluate(()=>document.fonts.ready);
   return page;
 }
 const p=await setup(1440,900);
 async function shot(page,key){
   if(!process.env.SHOTS)return;
   await page.waitForTimeout(300);
   await page.screenshot({path:'docs/'+key+'.png'});
 }
 await shot(p,'home');
 await p.click('#custom');await shot(p,'editor');
 await p.click('[data-tab=settings]');await p.click('[data-layout=blank]');
 assert.equal(await p.locator('.slot').count(),0);
 await p.click('#undo');assert.equal(await p.locator('.slot').count(),3);
 await p.click('#redo');await p.click('[data-tab=modules]');await p.click('[data-add=text]');
 await p.fill('[data-prop=text]','属于我的主页');await p.locator('[data-prop=text]').blur();
 const box=await p.locator('.grab').boundingBox();
 await p.mouse.move(box.x+20,box.y+20);await p.mouse.down();await p.mouse.move(box.x+120,box.y+100,{steps:5});await p.mouse.up();
 const moved=await p.locator('.grab').boundingBox();
 assert.ok(Math.abs(moved.x-box.x-100)<3);
 const handle=await p.locator('[data-resize]').boundingBox();
 await p.mouse.move(handle.x+8,handle.y+8);await p.mouse.down();await p.mouse.move(handle.x+85,handle.y+23,{steps:5});await p.mouse.up();
 assert.ok((await p.locator('.grab').boundingBox()).width>box.width+65);
 await p.click('#duplicate');await p.click('#remove');await p.click('#done');await p.reload();
 assert.equal(await p.locator('.text').first().textContent(),'属于我的主页');
 console.log('✓ Edit, add, drag, resize, undo/redo, duplicate, remove, persist');
 await p.keyboard.press('e');await p.click('[data-tab=settings]');await p.click('[data-layout=studio]');
 const output=p.waitForEvent('download');await p.click('#export');
 const file=await output;const config=JSON.parse(readFileSync(await file.path(),'utf8'));
 assert.equal(config.items.length,7);
 await p.click('[data-layout=blank]');await p.setInputFiles('#configFile',await file.path());
 await p.waitForSelector('.slot[data-type=memo]');
 await p.click('#done');await shot(p,'studio');
 await p.fill('.memo textarea','本地内容');await p.fill('.taskAdd input','测试');await p.press('.taskAdd input','Enter');
 await p.reload();assert.equal(await p.inputValue('.memo textarea'),'本地内容');
 assert.equal(await p.textContent('.task span'),'测试');
 await p.click('.site:has(.add)');await p.fill('#linkName','test');await p.fill('#linkUrl','example.org');await p.click('#linkForm .primary');
 assert.equal(await p.getAttribute('a[title=test]','href'),'https://example.org/');
 console.log('✓ Layout transfer, notes, tasks and shortcuts');
 await p.fill('.search input','测试问题');await p.click('.ask');await p.click('[data-mode=config]');
 await p.selectOption('#provider','自定义');
 await p.fill('#base','https://api.example.com/v1');await p.fill('#model','test');
 await p.fill('#apiKey','test-only');await p.click('#apiConfig .primary');await p.click('#sendBtn');
 await p.getByText('你好',{exact:true}).waitFor();
 assert.ok(!(await p.evaluate(()=>JSON.stringify(localStorage))).includes('test-only'));
 await p.press('#prompt','Escape');
 console.log('✓ Mock streaming API with no persistent key');
 await p.click('#custom');await p.click('[data-tab=wall]');
 await p.setInputFiles('#mediaFile','app/assets/orbit.png');await p.waitForSelector('#picture img[src^="blob:"]');
 await p.click('[data-tab=effects]');await p.selectOption('[data-prop=particles]','snow');
 await p.selectOption('[data-prop=fps]','0');await p.click('#done');await p.reload();
 await p.waitForSelector('#picture img[src^="blob:"]');
 assert.ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('nebula.layout.v1')).wall.fps===0));
 console.log('✓ Local wallpaper, effects and power preferences');
 const phone=await setup(390,844);
 await shot(phone,'phone');await phone.click('#custom');await shot(phone,'mobile-editor');
 await phone.click('[data-add=memo]');await phone.click('#done');
 await phone.fill('.memo textarea','移动端');
 assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),390);
 assert.deepEqual(errors,[]);console.log('✓ Mobile editor');
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
