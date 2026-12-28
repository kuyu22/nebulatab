'use strict';
// Only the visible tab holds credentials. Layout imports cannot change a model endpoint.
const providers={
  OpenAI:['https://api.openai.com/v1','gpt-4o-mini'],
  DeepSeek:['https://api.deepseek.com/v1','deepseek-chat'],
  Gemini:['https://generativelanguage.googleapis.com/v1beta/openai','gemini-2.5-flash'],
  Ollama:['http://localhost:11434/v1','llama3.2'],
  '自定义':['','']
};
const accountSites={
  ChatGPT:'https://chatgpt.com/',DeepSeek:'https://chat.deepseek.com/',
  Gemini:'https://gemini.google.com/',Claude:'https://claude.ai/',
  '豆包':'https://www.doubao.com/',Kimi:'https://www.kimi.com/'
};
const conversations=new Map(),keys=new Map();
let apiProfiles=read('profiles',{}),provider=read('provider','OpenAI');
if(!Object.hasOwn(providers,provider))provider='OpenAI';
let promptDraft='',request,aiPage=read('aiTab','accounts');
const aiDialog=$('aiPanel'),aiRoot=$('aiBody');
$('wide').onclick=()=>aiDialog.classList.toggle('wide');
aiDialog.querySelector('.starIcon').innerHTML=icon('spark');
aiDialog.onclose=()=>{request?.abort();aiRoot.replaceChildren();};
function openAI(text=''){
  promptDraft=text||promptDraft;
  aiDialog.showModal();
  showAI(aiPage);
}
function profile(){
  const [base,model]=providers[provider];
  return apiProfiles[provider]||{base,model};
}
function endpoint(base){
  const url=new URL(base);
  if(url.username||url.password||url.search||url.hash||
    !(url.protocol==='https:'||(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))))
    throw Error('请使用 HTTPS 接口地址，或本机的 HTTP 地址。');
  return url.href.replace(/\/+$/,'')+'/chat/completions';
}
function providerChoices(){
  return '<select id="provider" aria-label="服务商">'+Object.keys(providers).map(p=>`<option ${p===provider?'selected':''}>${p}</option>`).join('')+'</select>';
}
function showAI(tab){
  if(request){request.abort();request=null;}
  aiPage=tab;
  aiRoot.innerHTML='<nav>'+[['accounts','账号入口'],['chat','API 对话'],['config','模型配置']].map(([k,v])=>
    `<button data-mode="${k}" class="${k===tab?'active':''}">${v}</button>`).join('')+'</nav><div id="aiView"></div>';
  aiRoot.querySelectorAll('nav button').forEach(btn=>btn.onclick=()=>showAI(btn.dataset.mode));
  const view=$('aiView');
  if(tab==='accounts'){
    write('aiTab','accounts');
    view.innerHTML=`<h2>使用自己的账号</h2><p>在服务商官网登录并对话，星页不会读取你的登录信息。</p>
      <div class="accounts">${Object.entries(accountSites).map(([name,url])=>`<a href="${url}" target="_blank" rel="noreferrer"><b>${name[0]}</b>${name}${icon('external')}</a>`).join('')}</div>
      <h4>准备提问</h4><textarea id="draft" maxlength="16000" placeholder="可以先在这里写下问题，再复制到官网。"></textarea>
      <div class="row"><button id="copyPrompt">${icon('copy')}复制问题</button><button id="toChat" class="primary">在这里对话</button></div>`;
    $('draft').value=promptDraft;$('draft').oninput=e=>{promptDraft=e.target.value;};
    $('copyPrompt').onclick=async()=>{
      if(!promptDraft)return $('draft').focus();
      try{await navigator.clipboard.writeText(promptDraft);toast('问题已复制');}
      catch{$('draft').select();toast('请手动复制选中的文字');}
    };
    $('toChat').onclick=()=>showAI('chat');return;
  }
  const cfg=profile();
  if(tab==='config'){
    view.innerHTML=`<form id="apiConfig" autocomplete="off">
      <label>服务商${providerChoices()}</label>
      <label>Base URL<input id="base" type="url" required value="${esc(cfg.base)}" placeholder="https://api.example.com/v1"></label>
      <label>模型 ID<input id="model" required value="${esc(cfg.model)}" placeholder="模型名称"></label>
      <label>API Key<input id="apiKey" type="password" placeholder="仅保留在当前标签页内存中" autocomplete="off"></label>
      <p>支持 OpenAI 兼容的 Chat Completions 接口。仅填写可信地址。发送时会把本轮上下文和密钥直接交给选定服务商，可能产生费用。请在本地安装后使用真实密钥。</p>
      <p class="error"></p><div class="actions"><button type="button" id="forget">清除密钥</button><button class="primary">保存并对话</button></div>
      </form>`;
    $('apiKey').value=keys.get(provider)||'';
    $('base').oninput=()=>{$('apiKey').value='';};
    $('forget').onclick=()=>{keys.delete(provider);$('apiKey').value='';toast('已清除当前服务的密钥');};
    $('apiConfig').onsubmit=e=>{
      e.preventDefault();
      const base=$('base').value.trim(),model=$('model').value.trim();
      try{endpoint(base);if(!model)throw Error('请填写模型 ID');}
      catch{view.querySelector('.error').textContent='请检查模型和地址。仅接受 HTTPS 或本机 HTTP 地址。';return;}
      if(cfg.base!==base||cfg.model!==model)conversations.delete(provider);
      keys.set(provider,$('apiKey').value.trim());
      apiProfiles[provider]={base,model};
      write('profiles',apiProfiles);write('provider',provider);showAI('chat');
    };
  }else{
    write('aiTab','chat');
    const history=conversations.get(provider)||[];
    conversations.set(provider,history);
    view.className='chat';
    view.innerHTML=`<div class="row">${providerChoices()}<button id="clear">新对话</button></div>
      <p id="destination"></p><div id="messages"></div>
      <p class="transferNote">点击发送会将问题、最近最多 20 条消息和已填密钥发给上方接口。可在「布局」撤销授权。<a href="privacy.html" target="_blank" rel="noreferrer">隐私政策</a></p>
      <form id="send"><textarea maxlength="16000" rows="3" id="prompt" placeholder="输入问题，Shift + Enter 换行"></textarea>
      <div class="row"><button type="button" id="useConfig">${icon('tune')}配置模型</button><button class="primary" id="sendBtn">发送 ${icon('up')}</button></div></form>`;
    $('destination').textContent=cfg.model+' · '+cfg.base;
    $('useConfig').onclick=()=>showAI('config');
    $('clear').onclick=()=>{conversations.delete(provider);promptDraft='';showAI('chat');};
    const body=$('messages');
    function message(role,text){
      const node=document.createElement('div');node.className=role;node.textContent=text;body.append(node);
      body.scrollTop=body.scrollHeight;return node;
    }
    history.forEach(msg=>message(msg.role,msg.content));
    if(!history.length)message('intro','在星页直接提问\n选择服务商，在模型配置中填写自己的 API Key。使用本地 Ollama 时可留空。');
    const input=$('prompt');input.value=promptDraft;input.oninput=()=>{promptDraft=input.value;};
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey){e.preventDefault();if(!request)$('send').requestSubmit();}};
    $('send').onsubmit=async e=>{
      e.preventDefault();
      if(request){request.abort();return;}
      const question=input.value.trim();
      if(!question)return input.focus();
      const key=keys.get(provider);
      if(!cfg.base||(!key&&provider!=='Ollama'&&provider!=='自定义')){showAI('config');return;}
      const controller=new AbortController();request=controller;
      const timeout=setTimeout(()=>controller.abort(),120000);
      const send=$('sendBtn');send.textContent='停止';
      const user={role:'user',content:question};
      let reply;
      try{
        const url=endpoint(cfg.base);
        if(!await Services.allowOrigin(url))throw Error('尚未授权接口访问。');
        controller.signal.throwIfAborted();
        body.querySelector('.intro')?.remove();message('user',question);
        input.value=promptDraft='';
        reply=message('assistant','…');
        const response=await fetch(url,{
          method:'POST',signal:controller.signal,credentials:'omit',redirect:'error',
          headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},
          body:JSON.stringify({model:cfg.model,messages:[...history.slice(-20),user],stream:true})
        });
        if(!response.ok)throw Error('接口返回 HTTP '+response.status+'，请检查地址、密钥和模型。');
        let answer='';
        if(response.headers.get('content-type')?.includes('application/json')){
          answer=(await response.json()).choices?.[0]?.message?.content;
        }else{
          const reader=response.body.pipeThrough(new TextDecoderStream()).getReader();
          let rest='';
          stream:while(true){
            const {value,done}=await reader.read();
            const lines=(rest+(value||'')).split('\n');
            rest=done?'':lines.pop();
            for(const line of lines){
              if(!line.startsWith('data:'))continue;
              const data=line.slice(5).trim();if(data==='[DONE]')break stream;
              if(data) answer+=JSON.parse(data).choices?.[0]?.delta?.content||'';
            }
            reply.textContent=answer;body.scrollTop=body.scrollHeight;
            if(done)break;
          }
        }
        if(!answer)throw Error('服务商没有返回文本，请检查模型兼容性。');
        reply.textContent=answer;history.push(user,{role:'assistant',content:answer});
      }catch(err){
        if(request!==controller)return;
        const text=controller.signal.aborted?'已停止或超时':err instanceof TypeError?'请求失败，请检查网络和接口跨域设置。':err.message;
        if(reply){reply.textContent=text;reply.className='error';}else message('error',text);
        if(!input.value)input.value=promptDraft=question;
      }finally{
        clearTimeout(timeout);
        if(request===controller)request=null;
        send.innerHTML='发送 '+icon('up');
        body.scrollTop=body.scrollHeight;
      }
    };
  }
  $('provider').onchange=e=>{provider=e.target.value;write('provider',provider);showAI(tab);};
}
