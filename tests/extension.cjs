'use strict';
// Launch an isolated Edge profile. Optional argument: unpacked Edge release directory.
const {chromium}=require('playwright');
const {resolve}=require('node:path');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {version}=require('../package.json');
(async()=>{
  const app=resolve(process.argv[2]||'app');
  const context=await chromium.launchPersistentContext('',{
    headless:true,
    ...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'msedge'}),
    args:['--disable-extensions-except='+app,'--load-extension='+app],
    ignoreDefaultArgs:['--disable-extensions'],
    viewport:{width:1280,height:800}
  });
  try{
    const errors=[];
    context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    await context.route(/^https?:/,route=>route.abort());
    const p=await context.newPage();
    p.setDefaultTimeout(7000);
    await p.goto('edge://newtab/');
    if(!await p.locator('.content.clock').count()){
      await p.goto('edge://extensions/');
      const id=await p.waitForFunction(()=>{
        const find=node=>{
          for(const item of node.querySelectorAll('extensions-item')){
            if(item.id&&item.shadowRoot?.textContent.includes('NebulaTab'))return item.id;
          }
          for(const el of node.querySelectorAll('*')){
            if(el.shadowRoot){const result=find(el.shadowRoot);if(result)return result;}
          }
        };
        return find(document);
      },null,{timeout:3500}).then(handle=>handle.jsonValue()).catch(()=>null);
      if(id)await p.goto('chrome-extension://'+id+'/index.html');
      else await p.goto('edge://newtab/');
      console.log(id?'Loaded extension page via installed ID':'Reopened new tab');
    }else console.log('Loaded through edge://newtab/');
    await p.waitForSelector('.content.clock');
    const manifest=await p.evaluate(()=>chrome.runtime.getManifest());
    assert.equal(manifest.version,version);
    assert.equal(manifest.chrome_url_overrides.newtab,'index.html');
    assert.ok(manifest.name.includes('NebulaTab'));
    assert.ok(!manifest.description.includes('__MSG_'));
    assert.deepEqual(await p.evaluate(async()=>(await chrome.permissions.getAll()).origins),[]);
    for(const [name,address,key] of [
      ['X','https://x.com/','x'],
      ['ChatGPT','https://chatgpt.com/','chatgpt'],
      ['谷歌翻译','https://translate.google.com/','translate']
    ]){
      const shortcut=p.locator('.site a[title="'+name+'"]');
      assert.equal(await shortcut.getAttribute('href'),address);
      assert.ok(await shortcut.locator('.tile.'+key+' svg').isVisible());
      await shortcut.click({button:'right'});
      assert.equal(await p.inputValue('#linkUrl'),address);
      assert.equal(await p.inputValue('#linkIcon'),key);
      await p.click('#linkDialog .close');
    }
    console.log('✓ New shortcut labels, local icons, destinations and editor');
    await p.click('#custom');await p.click('[data-mode-ui=dark]');
    await p.click('[data-recipe=clock][data-value=flip]');await p.click('#done');
    await p.reload();await p.waitForSelector('.content.clock[data-face=flip]');
    await p.click('#custom');await p.click('[data-tab=settings]');
    const popup=context.waitForEvent('page',{timeout:6000});
    await p.click('a[href="privacy.html"]');
    const policy=await popup;
    await policy.waitForSelector('#en h1');
    assert.ok(policy.url().startsWith('chrome-extension://'));
    await policy.close();
    await p.click('[data-layout=studio]');await p.click('#done');
    await p.click('.timerHead .duration');await p.fill('#durationMinutes','42');await p.press('#durationMinutes','Enter');
    await p.reload();await p.waitForSelector('.countdown');
    assert.equal(await p.textContent('.countdown'),'42:00');
    // Exercise the power policy without changing the host battery or clock.
    const power=await p.evaluate(()=>{
      const previousBattery=onBattery;
      onBattery=true;
      const battery=motionFPS();
      lastActivity=Date.now()-61000;
      const idle=motionFPS();
      wake();
      const awake=motionFPS();
      onBattery=previousBattery;
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
      const hidden=motionFPS(),timerPaused=tickTimer===null;
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
      return {battery,idle,awake,hidden,timerPaused};
    });
    assert.deepEqual(power,{battery:15,idle:0,awake:15,hidden:0,timerPaused:true});
    console.log('✓ Simulated battery, idle, wake, background animation and clock suspension');
    await p.click('#custom');await p.click('[data-tab=effects]');await p.selectOption('[data-prop=fps]','0');
    await p.click('#done');
    assert.ok(await p.evaluate(()=>motionFPS()===0&&tickTimer!=null));
    await p.click('#custom');await p.click('[data-tab=settings]');
    await p.click('#revoke');await p.click('#confirmRevoke');
    await p.waitForFunction(()=>document.querySelector('#toast').textContent.includes('已停止自动更新'));
    console.log('✓ Edge '+version+' metadata, site permissions, offline policy, theme, timer, static mode, reset');
    const preview=await context.newPage();
    preview.setDefaultTimeout(5000);
    await preview.goto(pathToFileURL(resolve('store/index.html')).href);
    await preview.click('button[data-lang=en]');
    await preview.waitForSelector('#en:visible');
    assert.ok(await preview.evaluate(()=>document.querySelector('pre#en').textContent.length>=250));
    await preview.click('button[data-lang=zh]');await preview.click('summary');
    await preview.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())));
    for(const width of [1280,390]){
      await preview.setViewportSize({width,height:800});
      await preview.evaluate(()=>window.scrollTo(0,0));
      assert.equal(await preview.evaluate(()=>document.documentElement.scrollWidth),width);
      if(process.env.REVIEW)await preview.screenshot({path:'dist/review-'+width+'.png'});
    }
    assert.deepEqual(errors,[]);
    console.log('✓ Store preview, bilingual listing, all images, desktop and mobile');
  }finally{await context.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
