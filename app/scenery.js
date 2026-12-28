'use strict';
// Draw only procedural light and particles. The original wallpaper stays still.
const Scenery=(()=>{
  const {sin,cos,PI}=Math,turn=2*PI;
  const wrap=(x,n)=>x-Math.floor(x/n)*n;
  const unit=x=>x-Math.floor(x);
  const noise=i=>unit(sin(i*127.1+311.7)*43758.5453);
  const curve=x=>Math.max(0,Math.min(1,x));
  const field=Array.from({length:420},(_,i)=>({
    x:noise(i+1),y:noise(i+503),depth:noise(i+929),phase:turn*noise(i+1570),rate:noise(i+2107)
  }));
  function buffer(width,height){
    const c=document.createElement('canvas');c.width=width;c.height=height;return c;
  }
  // Build small reusable sprites, including the soft outer light, once per tab.
  const sprites=new Map();
  function sprite(type){
    if(sprites.has(type))return sprites.get(type);
    const image=buffer(96,96),g=image.getContext('2d');
    g.translate(48,48);
    if(type==='petal'){
      const color=g.createLinearGradient(-35,-24,30,22);
      color.addColorStop(0,'#fff9fd');color.addColorStop(.47,'#ffcee8');color.addColorStop(1,'#ff74b0');
      g.fillStyle=color;g.beginPath();g.moveTo(39,0);
      g.bezierCurveTo(3,-37,-43,-35,-31,-6);
      g.lineTo(-21,-2);g.quadraticCurveTo(-50,9,-23,21);
      g.quadraticCurveTo(8,31,39,0);g.fill();
      g.fillStyle='#fff8';g.beginPath();g.moveTo(-25,-5);
      g.quadraticCurveTo(1,-8,37,0);g.quadraticCurveTo(0,-3,-25,-5);g.fill();
    }else if(type==='snowflake'){
      g.strokeStyle='#f8fcff';g.lineWidth=4;g.lineCap='round';
      for(let i=0;i<6;i++){
        g.rotate(PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,41);
        g.moveTo(-10,33);g.lineTo(0,23);g.lineTo(10,33);g.stroke();
      }
    }else if(type==='shade'){
      const alpha=g.createRadialGradient(0,0,5,0,0,48);
      alpha.addColorStop(0,'#000e');alpha.addColorStop(.51,'#000c');alpha.addColorStop(1,'#0000');
      g.fillStyle=alpha;g.fillRect(-48,-48,96,96);
    }else{
      const hue={gold:'#ffc85a',mint:'#7affe2',pink:'#ff93c5',ice:'#84bcff',lilac:'#c7a2ff',snow:'#d8efff'}[type];
      const grd=g.createRadialGradient(0,0,0,0,0,48);
      grd.addColorStop(0,'white');grd.addColorStop(.08,'#fffefff5');
      grd.addColorStop(.19,hue+'9c');grd.addColorStop(.43,hue+'3c');grd.addColorStop(1,hue+'00');
      g.fillStyle=grd;g.fillRect(-48,-48,96,96);
    }
    sprites.set(type,image);return image;
  }
  function light(g,x,y,radius,color,alpha){
    if(alpha<.007)return;
    g.globalAlpha=Math.min(1,alpha);
    g.drawImage(sprite(color),x-radius,y-radius,2*radius,2*radius);
  }
  function glint(g,x,y,r,color,opacity){
    light(g,x,y,r*1.75,color,opacity*.85);
    g.globalAlpha=opacity;g.fillStyle='#fff';
    g.beginPath();g.moveTo(x-r,y);g.lineTo(x-r*.1,y-r*.09);g.lineTo(x,y-r*1.23);
    g.lineTo(x+r*.1,y-r*.09);g.lineTo(x+r,y);g.lineTo(x+r*.1,y+r*.09);
    g.lineTo(x,y+r*1.23);g.lineTo(x-r*.1,y+r*.09);g.fill();
  }
  // Each column of this texture is a vertical light profile. Shift the profile
  // over two independent folds, keeping the high-cost curtain at low resolution.
  let colors;
  function spectrum(){
    if(colors)return colors;
    colors=buffer(256,128);
    const g=colors.getContext('2d');
    const gradient=g.createLinearGradient(0,0,256,0);
    for(const [pos,color] of [[0,'#9596ff'],[.27,'#e78bff'],[.50,'#858aff'],[.72,'#45e8ff'],[.88,'#70ffd9'],[1,'#8b99ff']])gradient.addColorStop(pos,color);
    g.fillStyle=gradient;g.fillRect(0,0,256,128);g.globalCompositeOperation='destination-in';
    const alpha=g.createLinearGradient(0,0,0,128);
    for(const [y,a] of [[0,0],[.25,.07],[.56,.33],[.72,.61],[.78,.90],[.81,.69],[.88,.14],[1,0]])alpha.addColorStop(y,'rgba(255,255,255,'+a+')');
    g.fillStyle=alpha;g.fillRect(0,0,256,128);
    return colors;
  }
  function curtain(scene,g,t,w,h,amount){
    const small=w<400;
    const count=small?105:Math.max(180,Math.min(480,Math.ceil(w/3)));
    if(scene.sky?.width!==count){scene.sky=buffer(count,170);scene.last=-Infinity;}
    if(t-scene.last>1/18||t<scene.last){
      scene.last=t;
      const c=scene.sky.getContext('2d'),texture=spectrum();
      c.clearRect(0,0,count,170);
      for(let layer=0;layer<2;layer++){
        for(let i=0;i<count;i++){
          const u=i/count,a=u*8+t*.32+layer*2;
          const swirl=sin(a+sin(a*.64-t*.47)*1.6);
          const fold=sin(u*16.3-t*.64+swirl*1.7);
          const bottom=56+u*52+swirl*24+14*fold+6*sin(39*u+t*.53+fold*2)-layer*25;
          const length=91+sin(u*12+t*.6)*24+swirl*18+layer*24;
          const ray=.8+.09*sin(123*u+t+4*fold)+.06*sin(261*u-t*.84)+.05*sin(537*u+t);
          const gain=(.23+.77*curve((u-.29)*3))*(.7+.3*sin(u*12+layer+t*.58));
          c.globalAlpha=ray*gain*(layer?.48:.95);
          const col=Math.floor(255*curve(u*.9+.07+.065*sin(a)-layer*.24));
          c.drawImage(texture,col,0,1,128,i,bottom-.78*length,1,length);
        }
      }
    }
    g.save();g.globalAlpha=amount;
    g.transform(1,0,-.19,1,0,0);
    g.drawImage(scene.sky,0,0,w+.12*h,h*.47);g.restore();
  }
  function meteor(g,t,w,h,scale,lightness){
    // A new trajectory and duration for each crossing, with space between them.
    const cycle=Math.floor(t/5.6),k=cycle*7;
    const speed=1.18+noise(k+5)*.45;
    const age=(t-cycle*5.6-(cycle===0?.08:.25+noise(k)*1.55))/speed;
    if(age<=0||age>=1)return;
    const direction=cycle%4===2?1:-1;
    const origin=cycle===0?.94:.63+noise(k+11)*.34;
    const angle=.33+.27*noise(k+17);
    const dx=direction*cos(angle),dy=sin(angle);
    const distance=Math.min(w*.58,h*.76)*(.74+.22*noise(k+14));
    const travel=distance*(age*.68+.32*age*age);
    const x=w*(direction===1?1-origin:origin)+travel*dx;
    const y=h*(.025+noise(k+23)*.08)+travel*dy;
    const len=Math.min(travel,225*scale)*(1-.55*age);
    const flash=curve(age*5)*Math.pow(sin(PI*age),.85)*lightness;
    g.save();g.translate(x,y);g.rotate(Math.atan2(dy,dx));g.globalAlpha=flash;
    const tail=g.createLinearGradient(-len,0,0,0);
    tail.addColorStop(0,'#847cff00');tail.addColorStop(.38,'#c098ff38');
    tail.addColorStop(.8,'#aedfffbe');tail.addColorStop(1,'#ffffff');
    g.fillStyle=tail;g.beginPath();g.moveTo(-len,0);g.lineTo(0,-1.4*scale);g.lineTo(0,1.4*scale);g.fill();
    g.globalAlpha=flash*.48;g.drawImage(sprite('ice'),-len,-7*scale,len*1.5,14*scale);
    for(let j=1;j<30;j++){
      const s=unit(j*.618+t*.43);
      light(g,-len*s,(noise(j+3)-.5)*s*18*scale,(1+noise(j)*4)*scale,'lilac',flash*(1-s));
    }
    g.restore();light(g,x,y,25*scale,'ice',flash*.8);glint(g,x,y,7*scale,'ice',flash);
  }
  const starColors=['ice','lilac','pink','ice','gold'];
  function stars(scene,g,t,w,h,size,power,config,count,dx,dy){
    const intensity=curve(config.amount/45);
    if(config.aurora){
      curtain(scene,g,t,w,h,power*intensity*(config.kind==='dawn'?.32:.67));
    }
    for(let i=0;i<count;i++){
      const p=field[i],d=p.depth;
      const x=p.x*w+dx*d;
      const y=p.y*h*.63+sin(t*.35+p.phase)*1.4*size+dy*d;
      const fade=curve((.60-y/h)*6);
      const pulse=.5+.5*sin(t*(.8+1.6*p.rate)+p.phase);
      const a=power*fade*(.18+.82*pulse)*(.55+.45*d);
      if(a<.02)continue;
      const r=(.42+d*.86)*size;
      const color=starColors[i%5];
      if(d>.82)light(g,x,y,r*6,color,a);
      if(d>.924&&pulse>.58)glint(g,x,y,(3+5*p.rate)*size,color,a*curve((pulse-.58)*2.4));
      g.fillStyle='#fff';g.globalAlpha=a;g.beginPath();g.arc(x,y,r,0,turn);g.fill();
    }
    if(config.meteors)meteor(g,t,w,h,size,power*intensity);
  }
  function fireflies(g,t,w,h,size,power,count,dx,dy){
    for(let i=0;i<count;i++){
      const p=field[i],d=p.depth,s=t*(.46+p.rate*.5)+p.phase;
      const x=wrap(p.x*w+dx*d+size*(sin(s)*38+cos(s*1.67)*14)+60,w+120)-60;
      const y=wrap(p.y*h+dy*d+size*(cos(s*.82)*32+sin(s*2.3)*9-t*(4+8*d))+55,h+110)-55;
      const a=power*(.12+.88*(.5+.5*sin(s*2.4))**2)*(.6+.4*d);
      const color=i%4===0?'mint':'gold';
      const r=(3+11*d)*size;
      light(g,x,y,r*2,color,a*.42);light(g,x,y,r,color,a);
      if(d>.86)light(g,x,y,r*(1+.21*sin(s*13)),color,a*.65);
    }
  }
  function fall(g,t,w,h,size,power,count,dx,dy,mode){
    const petals=mode==='petal',rain=mode==='rain';
    const gust=sin(t*.71)*11+sin(t*.31)*22;
    for(let i=0;i<count;i++){
      const p=field[i],d=p.depth,k=.33+d*.94,phase=p.phase;
      const clock=t*(.65+p.rate*.56);
      const fallRate=rain?675:petals?55:39;
      const y=wrap(p.y*(h+110)+dy*d+size*(clock*k*fallRate+(rain?0:sin(clock*1.58+phase)*9)),h+110)-55;
      const amplitude=rain?0:petals?52:27;
      const drift=rain? -clock*k*fallRate*.18 : sin(clock+phase)*amplitude+cos(clock*1.83+phase)*11+(petals?clock*24:-clock*6);
      const x=wrap(p.x*(w+130)+dx*d+(drift+gust)*k*size,w+130)-65;
      const r=size*(.46+d*d*1.12);
      const a=power*(.34+.66*d);
      if(rain){
        const length=(18+18*p.rate)*r;
        g.strokeStyle='#d8edff';g.globalAlpha=a*.49;g.lineWidth=.55+.54*r;
        g.beginPath();g.moveTo(x+.18*length,y-length);g.lineTo(x,y);g.stroke();
        if(d>.77){
          g.globalAlpha=a*.72;g.beginPath();g.moveTo(x+.045*length,y-length*.25);g.lineTo(x,y);g.stroke();
        }
      }else if(petals){
        const spin=clock*(1.65+p.rate)+phase;
        const tilt=.12+.88*Math.abs(cos(spin));
        g.save();g.translate(x,y);g.rotate(phase+.54*sin(spin*.87)+clock*.86);
        g.globalAlpha=a*(.67+.33*tilt);g.scale(1,tilt);
        g.drawImage(sprite('petal'),-10*r,-10*r,20*r,20*r);g.restore();
      }else if(d>.94){
        g.save();g.translate(x,y);g.rotate(phase+clock*.5);g.globalAlpha=a*.8;
        g.drawImage(sprite('snowflake'),-5.4*r,-5.4*r,10.8*r,10.8*r);g.restore();
      }else{
        light(g,x,y,5*r,'snow',a*.83);
        g.fillStyle='#f7fcff';g.globalAlpha=a*.76;
        g.beginPath();g.arc(x,y,1.48*r,0,turn);g.fill();
      }
    }
    if(rain){
      // Ripples break up the lower part of the rain field.
      for(let i=0;i<Math.floor(count/6);i++){
        const p=field[i],phase=p.phase+t*(.88+p.rate*.82);
        const age=unit(phase);
        if(age>.58)continue;
        const r=age/.58,x=unit(p.x+Math.floor(phase)*.618)*w,y=(.80+p.y*.21)*h;
        g.strokeStyle='#dbf4ff';g.globalAlpha=power*(1-r)*.55;g.lineWidth=size;
        g.beginPath();g.ellipse(x,y,(2+16*r)*size,(.5+3*r)*size,0,0,turn);g.stroke();
      }
    }
  }
  const density={stars:155,rain:220,petal:57,snow:141,firefly:74};
  function draw(scene,g,w,h,config,t,px=0,py=0,opacity=1,mini=false){
    const mode=config.particles;
    if(mode==='none'||!config.amount||opacity<=0)return;
    const size=mini?(mode==='petal'?1.1:.78):Math.min(1.35,Math.max(.72,Math.sqrt(w*h/1180000)));
    const area=mini?.32:Math.max(.45,Math.min(1.6,Math.sqrt(w*h/1250000)));
    const count=Math.min(field.length,Math.ceil(density[mode]*area*config.amount/45));
    const power=config.fxLight/100*opacity;
    const dx=config.parallax?px*29:0,dy=config.parallax?py*20:0;
    g.save();
    if(mode==='stars')stars(scene,g,t,w,h,size,power,config,count,dx,dy);
    else if(mode==='firefly')fireflies(g,t,w,h,size,power,count,dx,dy);
    else fall(g,t,w,h,size,power,count,dx,dy,mode);
    g.restore();
  }
  function soften(g,regions){
    if(!regions.size)return;
    g.save();g.globalCompositeOperation='destination-out';
    const mask=sprite('shade');
    for(const region of regions.values())g.drawImage(mask,region.x,region.y,region.w,region.h);
    g.restore();
  }
  return {draw,soften,light,glint,curve,noise,turn};
})();
