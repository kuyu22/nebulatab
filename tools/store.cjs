'use strict';
// Local-only, using the real editor. No profile, network, fonts or image services required.
const {chromium}=require('playwright');
const {readFileSync,writeFileSync}=require('node:fs');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const url=path=>pathToFileURL(resolve(path)).href;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  try{
    const p=await browser.newPage({viewport:{width:1280,height:800},colorScheme:'dark',locale:'zh-CN'});
    const issues=[];
    p.on('pageerror',e=>issues.push(e.message));
    await p.route(/^https?:/,r=>{issues.push(r.request().url());return r.abort();});
    p.setDefaultTimeout(7000);
    await p.clock.setFixedTime(new Date('2026-12-27T20:36:00'));
    await p.goto(url('app/index.html'));
    await p.waitForSelector('.content.clock');
    await p.evaluate(()=>document.fonts.ready);
    const svg=readFileSync('app/assets/mark.svg','base64');
    for(const size of [16,32,48,128,300]){
      const png=await p.evaluate(async ({size,svg})=>{
        const img=new Image();
        img.src='data:image/svg+xml;base64,'+svg;
        await img.decode();
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=size;
        canvas.getContext('2d').drawImage(img,0,0,size,size);
        return canvas.toDataURL().split(',')[1];
      },{size,svg});
      writeFileSync(size===300?'store/logo-300.png':'app/assets/icon'+size+'.png',Buffer.from(png,'base64'));
    }
    console.log('Rendered icons');
    const click=selector=>p.click(selector);
    const shot=async name=>{
      await p.mouse.move(0,799);
      await p.waitForSelector('#toast',{state:'hidden'});
      await p.waitForTimeout(1250);
      await p.screenshot({path:'store/'+name+'.png'});
      console.log(name);
    };
    const panel=tab=>click('[data-tab='+tab+']');
    const recipe=(type,value)=>click('[data-recipe='+type+'][data-value='+value+']');
    await shot('01-orbit');
    await click('#custom');
    await recipe('clock','flip');await recipe('search','smoke');await recipe('links','native');
    await shot('02-editor');
    await click('#cancel');
    await click('#custom');await panel('settings');await click('[data-layout=studio]');await click('#done');
    for(const task of ['给相机充电','选一条沿湖路线','整理周末的照片']){
      await p.fill('.taskAdd input',task);await p.press('.taskAdd input','Enter');
    }
    await p.locator('.task input').first().check();
    await p.fill('.memo textarea','周末去看星星\n\n日落前到湖边，带上三脚架。\n记得留一点时间等月亮。');
    await click('.timerHead .duration');await click('#durationPresets [value="45"]');await click('#durationForm .primary');
    await shot('03-studio');
    await click('.timerHead .duration');await click('#durationPresets [value="60"]');
    await shot('04-timer');await click('#durationCancel');
    await click('#custom');await panel('settings');await click('[data-layout=orbit]');
    await panel('wall');await click('[data-wall=dawn]');
    await panel('effects');await click('[data-fx=petal]');
    await panel('appearance');await recipe('clock','serif');await recipe('search','smoke');await recipe('links','mono');
    await click('#done');
    await shot('05-dawn');
    await click('#custom');await panel('wall');await click('[data-wall=dusk]');
    await panel('settings');await click('[data-layout=minimal]');
    await panel('appearance');await recipe('search','clear');await panel('effects');await click('[data-fx=firefly]');
    await shot('06-effects');
    for(const lang of ['zh','en']){
      for(const [width,height] of [[1400,560],[440,280]]){
        await p.setViewportSize({width,height});
        await p.goto(url('store/promo.html')+'?'+lang);
        await p.evaluate(()=>Promise.all([document.fonts.ready,...[...document.images].map(img=>img.decode())]));
        await p.screenshot({path:'store/promo-'+lang+'-'+width+'.png'});
      }
    }
    assert.deepEqual(issues,[]);
    console.log('Bilingual promo tiles ready');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
