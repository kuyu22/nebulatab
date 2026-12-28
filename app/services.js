'use strict';
// Only user-initiated API conversations need optional host access. Weather uses public CORS endpoints.
const Services=(()=>{
  const activeWeather=new Map();
  const permissions=globalThis.chrome?.permissions;
  const resetKey='networkReset';
  async function allowOrigin(url){
    if(!permissions?.request)return true;
    const target=new URL(url);
    const grant={origins:[target.protocol+'//'+target.hostname+'/*']};
    const before=read(resetKey);
    const approved=await permissions.request(grant);
    if(approved&&before!==read(resetKey)){
      // A different tab revoked consent while the native prompt was open.
      await permissions.remove(grant);
      return false;
    }
    return approved;
  }
  function cancelWeather(){
    for(const request of activeWeather.values())request.abort();
    activeWeather.clear();
  }
  function weatherWidget(m,el){
    const city=m.city.trim(),cacheKey='weather.'+city,autoKey='weatherAuto.'+m.id;
    el.innerHTML=title(m,city||'天气','cloud')+'<button class="weatherData"></button>';
    const btn=el.querySelector('button');
    function display(data){
      btn.textContent=data.temp+'°C  ·  '+data.label;
      btn.title='Open-Meteo · '+new Date(data.time).toLocaleTimeString()+' 更新，点击刷新';
    }
    if(!city){btn.textContent='设置城市';btn.onclick=()=>openEditor(m.id);return;}
    const cache=read(cacheKey);
    if(cache)display(cache);
    else btn.textContent='点击获取天气';
    async function refresh(){
      if(!btn.isConnected||editing||activeWeather.has(m.id))return;
      const controller=new AbortController();
      activeWeather.set(m.id,controller);
      const timeout=setTimeout(()=>controller.abort(),15000);
      btn.textContent='正在更新…';
      const get=async url=>{
        const response=await fetch(url,{signal:controller.signal,credentials:'omit',redirect:'error'});
        if(!response.ok)throw Error();
        return response.json();
      };
      try{
        const result=await get('https://geocoding-api.open-meteo.com/v1/search?language=zh&count=1&name='+encodeURIComponent(city));
        const {latitude,longitude}=result.results[0];
        if(!Number.isFinite(latitude)||!Number.isFinite(longitude))throw Error();
        const {current}=await get('https://api.open-meteo.com/v1/forecast?current=temperature_2m,weather_code&latitude='+latitude+'&longitude='+longitude);
        const code=current.weather_code;
        if(!Number.isFinite(current.temperature_2m)||!Number.isFinite(code))throw Error();
        const label=code===0?'晴':code<=3?'多云':code<50?'雾':code<70?'雨':code<80?'雪':code<=82?'阵雨':code<=86?'阵雪':'雷雨';
        const value={time:Date.now(),temp:Math.round(current.temperature_2m),label};
        controller.signal.throwIfAborted();
        write(cacheKey,value);display(value);
      }catch{
        if(activeWeather.get(m.id)===controller)btn.textContent='暂时无法获取，点击重试';
      }finally{
        clearTimeout(timeout);
        if(activeWeather.get(m.id)===controller)activeWeather.delete(m.id);
      }
    }
    const optedIn=()=>read(autoKey)===city;
    btn.onclick=()=>{
      if(optedIn())return refresh();
      const dialog=$('weatherDialog');
      $('weatherCity').textContent=city;
      $('weatherOnce').onclick=()=>{dialog.close();refresh();};
      $('weatherAuto').onclick=()=>{dialog.close();if(write(autoKey,city))refresh();};
      dialog.showModal();
    };
    if(!editing&&!document.hidden&&optedIn()&&(!cache||Date.now()-cache.time>1800000))refresh();
  }
  function stop(){
    cancelWeather();
    $('weatherDialog').close();
    request?.abort();request=null;
    keys.clear();conversations.clear();promptDraft='';
    aiDialog.close();aiRoot.replaceChildren();
    for(const btn of document.querySelectorAll('.weatherData')){
      if(btn.textContent!=='设置城市'){btn.textContent='点击获取天气';btn.title='';}
    }
  }
  addEventListener('storage',e=>{
    if(e.key==='nebula.'+resetKey||e.key===null)stop();
  });
  $('keepAccess').onclick=()=>$('revokeDialog').close();
  $('confirmRevoke').onclick=async()=>{
    $('revokeDialog').close();
    stop();
    try{
      for(const key of Object.keys(localStorage)){
        if(key.startsWith('nebula.weather.')||key.startsWith('nebula.weatherAuto.'))localStorage.removeItem(key);
      }
      if(!write(resetKey,uid()))throw Error();
      if(permissions?.getAll){
        const {origins}=await permissions.getAll();
        if(origins?.length&&!await permissions.remove({origins}))throw Error();
      }
      toast('已停止自动更新并撤销联网授权');
    }catch{
      toast('未能完成全部撤销，请检查浏览器存储和扩展站点权限');
    }
  };
  return {allowOrigin,weatherWidget,cancelWeather};
})();
