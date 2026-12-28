'use strict';
const Motion=(()=>{
  const {light,glint,turn,curve,noise}=Scenery;
  const canvas=$('particles'),g=canvas.getContext('2d');
  const scenes={},reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const tail=[],waves=[],regions=new Map();
  let raf=0,previous=0,elapsed=0,mode='',fade=null,changed=0,lastConfig;
  let targetX=0,targetY=0,px=0,py=0,mouse=null,demo=null;
  function resize(){
    const ratio=Math.min(devicePixelRatio,1.5,Math.sqrt(3400000/(innerWidth*innerHeight)));
    canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio);
    g.setTransform(canvas.width/innerWidth,0,0,canvas.height/innerHeight,0,0);
    clearPointer();
  }
  function clearPointer(){
    tail.length=waves.length=0;demo=mouse=null;
    targetX=targetY=px=py=0;
  }
  // Cache the true bounds after layout. There are no layout reads during drawing.
  function place(id,x,y,width,height){
    regions.set(id,{x:x-width*.15,y:y-height*.5,w:width*1.3,h:height*2});
  }
  function keepDrawing(){
    const w=state.wall;
    return (w.particles!=='none'&&w.amount>0)||fade||tail.length||waves.length||demo;
  }
  function request(){
    if(!raf&&keepDrawing())raf=requestAnimationFrame(paint);
  }
  function sync(){
    const w=state.wall;
    if(mode!==w.particles){
      fade=lastConfig&&lastConfig.amount>0&&mode!=='none'&&!reduce.matches?{config:lastConfig,time:elapsed}:null;
      changed=performance.now();mode=w.particles;elapsed=0;
    }
    lastConfig={...w};
    if(!w.trail){tail.length=0;mouse=null;}
    if(!w.ripple)waves.length=0;
    if(!motionFPS()){
      clearPointer();fade=null;
    }
    if(!keepDrawing()||!motionFPS()){
      cancelAnimationFrame(raf);raf=previous=0;
      g.clearRect(0,0,innerWidth,innerHeight);return;
    }
    request();
  }
  // Resample pointer motion by distance so a slow device and a high-rate mouse
  // leave a similar continuous stroke. Break on gaps, jumps and module edges.
  function trace(x,y,time){
    const distance=mouse?Math.hypot(x-mouse.x,y-mouse.y):Infinity;
    if(distance<2&&time-mouse.time<65)return;
    const gap=!mouse||time-mouse.time>96||distance>225;
    const steps=gap?1:Math.ceil(distance/7);
    for(let j=1;j<=steps;j++){
      const f=j/steps;
      tail.push({x:gap?x:mouse.x+(x-mouse.x)*f,y:gap?y:mouse.y+(y-mouse.y)*f,
        time:gap?time:mouse.time+(time-mouse.time)*f,split:gap,spark:Math.random()});
    }
    if(tail.length>86)tail.splice(0,tail.length-86);
    mouse={x,y,time};
  }
  function burst(x,y,time){
    if(waves.length>=6)waves.shift();
    waves.push({x,y,time});
  }
  function drawTouches(now,opacity){
    while(tail.length&&now-tail[0].time>520)tail.shift();
    while(waves.length&&now-waves[0].time>950)waves.shift();
    g.save();g.lineCap='round';
    for(let i=0;i<tail.length;i++){
      const pt=tail[i],age=curve((now-pt.time)/520),a=(1-age)**2*opacity;
      if(i&&!pt.split){
        g.beginPath();g.moveTo(tail[i-1].x,tail[i-1].y);g.lineTo(pt.x,pt.y);
        g.strokeStyle='#928bff';g.lineWidth=7*(1-age)+.1;g.globalAlpha=a*.18;g.stroke();
        g.strokeStyle='#ebfaff';g.lineWidth=2.35*(1-age)+.1;g.globalAlpha=a*.9;g.stroke();
      }
      if(pt.spark>.66){
        const x=pt.x+Math.cos(pt.spark*72)*age*22,y=pt.y-age*(10+30*pt.spark);
        light(g,x,y,6,pt.spark>.85?'pink':'ice',a*.85);
      }
    }
    if(tail.length){
      const tip=tail.at(-1);
      light(g,tip.x,tip.y,16,'lilac',curve(1-(now-tip.time)/220)*opacity);
    }
    for(const {x,y,time} of waves){
      const p=curve((now-time)/950),a=(1-p)**2*opacity;
      light(g,x,y,56*(.6+p),'ice',a*.75);
      for(let i=0;i<2;i++){
        const s=curve((p-.11*i)*1.12);
        if(!s)continue;
        const r=5+74*(1-(1-s)**3);
        g.beginPath();g.arc(x,y,r,0,turn);g.lineWidth=1.7-s;
        g.strokeStyle=i?'#d9baff':'#bbf8ff';g.globalAlpha=(1-s)**2*(i?.72:.95)*opacity;g.stroke();
      }
      for(let i=0;i<14;i++){
        const angle=turn*i/14+.4*noise(i),r=(25+76*noise(i+10))*(1-(1-p)**3);
        const x1=x+Math.cos(angle)*r,y1=y+Math.sin(angle)*r+25*p*p;
        const color=i%3===0?'gold':i%3===1?'ice':'pink';
        if(i%3===0)glint(g,x1,y1,(2+5*noise(i+38))*(1-p),color,a);
        else light(g,x1,y1,9*(1-p),color,a);
      }
    }
    g.restore();
  }
  function previewTouch(now,w){
    const p=curve((now-demo)/1120);
    const x=innerWidth*(.24+.51*p),y=innerHeight*(.8+.067*Math.sin(turn*p));
    if(w.trail)trace(x,y,now);
    if(p===1){if(w.ripple)burst(x,y,now);demo=mouse=null;}
  }
  function paint(now){
    raf=0;
    const fps=motionFPS(),w=state.wall;
    if(!fps){tune();return;}
    if(previous&&now-previous<1000/fps-1){request();return;}
    const dt=previous?Math.min(.1,(now-previous)*.001):0;
    previous=now;elapsed+=dt*w.fxSpeed;
    const follow=1-Math.exp(-dt*5);
    px+=(targetX-px)*follow;py+=(targetY-py)*follow;
    g.clearRect(0,0,innerWidth,innerHeight);
    if(demo!==null)previewTouch(now,w);
    let mix=1;
    if(fade){
      mix=curve((now-changed)/390);
      if(mix>=1)fade=null;
      else{
        fade.time+=dt*fade.config.fxSpeed;
        Scenery.draw(scenes,g,innerWidth,innerHeight,fade.config,fade.time,px,py,1-mix);
      }
    }
    Scenery.draw(scenes,g,innerWidth,innerHeight,w,elapsed,px,py,mix);
    if(fade||w.particles!=='none')Scenery.soften(g,regions);
    if(tail.length||waves.length)drawTouches(now,w.fxLight/100);
    if(keepDrawing())request();
    else previous=0;
  }
  function coords(e){
    if(!editing||previewing)return [e.clientX,e.clientY];
    const box=$('stage').getBoundingClientRect();
    return [(e.clientX-box.left)/zoom,(e.clientY-box.top)/zoom];
  }
  $('stage').addEventListener('pointermove',e=>{
    if(!motionFPS()||demo!==null)return;
    const [x,y]=coords(e);
    targetX=x/innerWidth-.5;targetY=y/innerHeight-.5;
    if(!state.wall.trail||e.target.closest('.slot')||e.buttons){mouse=null;return;}
    trace(x,y,performance.now());request();
  });
  $('stage').addEventListener('pointerleave',()=>{mouse=null;targetX=targetY=0;});
  $('stage').addEventListener('pointerdown',e=>{
    wake();
    if(e.button!==0||!state.wall.ripple||!motionFPS()||e.target.closest('.slot'))return;
    burst(...coords(e),performance.now());request();
  });
  function play(){
    if(!motionFPS())return;
    clearPointer();elapsed=0;demo=performance.now();request();
  }
  // Animate only once at startup, never when a module is edited or a key is pressed.
  function enter(){
    if(editing||!state.look.motion||!motionFPS()||reduce.matches)return;
    $('board').querySelectorAll('.slot').forEach((node,i)=>{
      node.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],
        {duration:470,delay:Math.min(i,4)*48,easing:'cubic-bezier(.2,.75,.2,1)',fill:'backwards'});
    });
  }
  addEventListener('resize',()=>{resize();sync();});
  resize();
  return {sync,clearPointer,play,enter,place,resetLayout:()=>regions.clear()};
})();
function startFX(){Motion.sync();}
function effectPanel(){
  const w=state.wall;
  const field=(...args)=>control(w,...args);
  const names={stars:'极光星河',firefly:'夏夜流萤',petal:'风吹落樱',snow:'初雪',rain:'细雨',none:'关闭'};
  const cards=Object.entries(names).map(([type,title])=>
    '<button data-fx="'+type+'" aria-pressed="'+(type===w.particles)+'">'+
    (type==='none'?icon('x'):'<canvas width="190" height="96" aria-hidden="true"></canvas>')+
    '<span>'+title+'</span>'+icon('check')+'</button>').join('');
  $('panel').innerHTML='<div class="row"><h2>环境动效</h2><button id="tryFX">'+icon('play')+'试播</button></div>'+
    '<div class="fxCards">'+cards+'</div>'+
    '<button id="resumeFX" class="lineBtn">'+icon('play')+'当前为静态模式，开启 30 FPS</button>'+
    '<div class="group" id="fxStyle">'+
      field('amount','粒子密度','range',[0,100])+field('fxSpeed','漂移速度 ×','range',[.25,2,.05])+
      field('fxLight','光效亮度 %','range',[10,100])+
      field('aurora','极光光幕','switch')+field('meteors','流星','switch')+
    '</div><h4>交互</h4><div class="group">'+
      field('parallax','粒子视差','switch')+field('trail','星尘拖尾','switch')+field('ripple','点击涟漪','switch')+
    '</div><h4>性能与功耗</h4><div class="group">'+
      field('fps','目标帧率','select',{0:'静态 · 暂停',15:'节能 · 15 FPS',30:'均衡 · 30 FPS',60:'流畅 · 60 FPS',120:'高刷 · 120 FPS'})+
      field('idle','闲置一分钟后暂停','switch')+field('battery','用电池时限制为 15 FPS','switch')+
    '</div><p>页面隐藏时暂停粒子和视频。帧率上限仅影响动效。电池策略依赖浏览器支持。</p>';
  const buttons=$('panel').querySelectorAll('[data-fx]');
  function reflect(){
    for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.fx===w.particles);
    const off=w.particles==='none';
    for(const name of ['aurora','meteors','amount','fxSpeed']){
      const row=$('fxStyle').querySelector('[data-prop="'+name+'"]').parentElement;
      row.hidden=off||(['aurora','meteors'].includes(name)&&w.particles!=='stars');
    }
    $('resumeFX').hidden=!!w.fps;
    $('tryFX').disabled=!w.fps||((off||!w.amount)&&!w.trail&&!w.ripple);
  }
  for(const b of buttons){
    const type=b.dataset.fx;
    const sample=b.querySelector('canvas');
    if(sample){
      const ctx=sample.getContext('2d');
      const gradient=ctx.createLinearGradient(0,0,190,96);
      gradient.addColorStop(0,({stars:'#0e1156',petal:'#7b385d',snow:'#183b6b',rain:'#172045',firefly:'#073432'})[type]);
      gradient.addColorStop(1,({stars:'#6942a1',petal:'#e587aa',snow:'#8ab7ce',rain:'#526e95',firefly:'#578260'})[type]);
      ctx.fillStyle=gradient;ctx.fillRect(0,0,190,96);
      Scenery.draw({},ctx,190,96,{...w,particles:type,fxLight:100,kind:'orbit',amount:85,aurora:true,meteors:true},.94,0,0,1,true);
    }
    b.onclick=()=>{w.particles=type;remember();reflect();startFX();};
  }
  $('tryFX').onclick=Motion.play;
  $('resumeFX').onclick=()=>{
    w.fps=30;$('panel').querySelector('[data-prop=fps]').value='30';remember();reflect();tune();
  };
  reflect();
  connect(w,key=>{
    reflect();
    if(['fps','idle','battery'].includes(key))tune();
    else startFX();
  });
}
