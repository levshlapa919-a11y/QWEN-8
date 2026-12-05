/* YZITK group classroom calls: mesh WebRTC, screen share, participant roster and shared chat. */
(function () {
  'use strict';
  if (window.__yzGroupCalls) return;
  window.__yzGroupCalls = true;
  const $ = (s, r=document) => r.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const me = () => window.ME || null;
  const client = () => window.sb || null;
  const groupChat = () => (window.CHATS || []).find(c => c.id === window.CURRENT && (c.type === 'group' || c.type === 'direct'));
  const label = p => p && (p.display_name || p.username || 'Участник') || 'Участник';
  const ICE = { iceServers: [
    { urls: ['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478'] },
    { urls: ['turn:openrelay.metered.ca:80','turns:openrelay.metered.ca:443?transport=tcp'], username:'openrelayproject', credential:'openrelayproject' }
  ]};
  const channels = new Map();
  let active = null, invite = null, poll = null, rosterTimer = null;

  const style = document.createElement('style');
  style.textContent = `
   #callAudioBtn,#callVideoBtn{display:none!important} #yzgc{position:fixed;inset:0;z-index:12000;background:#101319;color:#f4f6fb;display:none;flex-direction:column;font:14px system-ui,sans-serif}
  #yzgc.open{display:flex}#yzgcTop{height:58px;display:flex;align-items:center;gap:12px;padding:0 18px;border-bottom:1px solid #ffffff18;background:#191e27}
  #yzgcTitle{font-weight:750;flex:1;min-width:0}#yzgcState{font-size:12px;color:#8da2b8}
  #yzgcBody{display:grid;grid-template-columns:minmax(0,1fr) 310px;min-height:0;flex:1}
  #yzgcStage{min-width:0;min-height:0;display:flex;flex-direction:column;padding:14px;gap:12px}
  #yzgcScreen{flex:1;min-height:180px;background:#07090d;border-radius:14px;display:grid;place-items:center;overflow:hidden;position:relative}
  #yzgcScreen video{width:100%;height:100%;max-height:calc(100vh - 220px);object-fit:contain}
  #yzgcScreenHint{color:#8794a5;text-align:center;padding:20px}
  #yzgcTiles{display:flex;gap:10px;overflow-x:auto;min-height:94px}
  .yzgc-tile{min-width:120px;max-width:180px;flex:1;background:#202733;border:1px solid #ffffff14;border-radius:12px;padding:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;position:relative}
  .yzgc-tile video{width:100%;max-height:105px;object-fit:contain;border-radius:8px;background:#050608}
  .yzgc-avatar{width:36px;height:36px;border-radius:50%;background:#344256;display:grid;place-items:center;font-size:17px}
  .yzgc-name{font-size:12px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  #yzgcSide{border-left:1px solid #ffffff18;display:flex;flex-direction:column;min-height:0;background:#171c24}
  #yzgcSideHead{padding:14px;font-weight:700;border-bottom:1px solid #ffffff18;display:flex;gap:10px}
  #yzgcMessages{flex:1;overflow:auto;padding:12px;display:flex;flex-direction:column;gap:10px}
  .yzgc-msg{background:#242c38;border-radius:10px;padding:9px 11px;overflow-wrap:anywhere}
  .yzgc-msg b{display:block;font-size:11px;color:#9eb4ca;margin-bottom:4px}
  #yzgcComposer{display:flex;gap:8px;padding:10px;border-top:1px solid #ffffff18}
  #yzgcInput{min-width:0;flex:1;background:#252d39;color:#fff;border:0;border-radius:10px;padding:11px}
  #yzgcControls{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;padding:12px;background:#191e27;border-top:1px solid #ffffff18}
  .yzgc-btn{border:0;border-radius:999px;background:#303a49;color:#fff;padding:11px 15px;font-weight:650;cursor:pointer}
  .yzgc-btn.primary{background:#387dff}.yzgc-btn.danger{background:#d94b59}.yzgc-btn.active{background:#e8a73c;color:#171717}
  #yzgcInvite{position:fixed;z-index:12001;left:50%;top:18px;transform:translateX(-50%);background:#202a38;color:white;padding:16px;border:1px solid #ffffff30;border-radius:14px;box-shadow:0 12px 40px #0008;display:none;max-width:min(92vw,420px)}
  #yzgcInvite.show{display:block}#yzgcInvite button{margin:8px 6px 0 0}
  @media(max-width:760px){#yzgcBody{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) 220px}#yzgcSide{border-left:0;border-top:1px solid #ffffff18}#yzgcMessages{gap:6px}#yzgcStage{padding:8px}#yzgcScreen{min-height:130px}#yzgcControls{gap:7px;padding:9px}.yzgc-btn{padding:10px 12px;font-size:12px}}
  `;
  document.head.appendChild(style);

  const root = document.createElement('section');
  root.id = 'yzgc';
  root.innerHTML = `
    <header id="yzgcTop"><div id="yzgcTitle">Урок · видеоконференция</div><div id="yzgcState">Подключение…</div><button class="yzgc-btn" id="yzgcClose">Свернуть</button></header>
    <div id="yzgcBody">
      <main id="yzgcStage"><div id="yzgcScreen"><div id="yzgcScreenHint">Демонстрация экрана появится здесь</div></div><div id="yzgcTiles"></div></main>
      <aside id="yzgcSide"><div id="yzgcSideHead">Общий чат звонка <span id="yzgcCount"></span></div><div id="yzgcMessages"></div><form id="yzgcComposer"><input id="yzgcInput" maxlength="1500" placeholder="Написать сообщение…"><button class="yzgc-btn primary">Отправить</button></form></aside>
    </div>
    <footer id="yzgcControls"><button class="yzgc-btn" id="yzgcMic">Микрофон: вкл.</button><button class="yzgc-btn" id="yzgcCam">Камера: выкл.</button><button class="yzgc-btn" id="yzgcShare">Показать экран</button><button class="yzgc-btn" id="yzgcHand">Поднять руку</button><button class="yzgc-btn danger" id="yzgcLeave">Выйти</button></footer>`;
  document.body.appendChild(root);
  const inviteBox = document.createElement('div');
  inviteBox.id = 'yzgcInvite';
  document.body.appendChild(inviteBox);

  function status(s){ $('#yzgcState').textContent=s; }
  function toast(s){ try{window.toast(s);}catch(_){console.info('[YZITK group call]',s);} }
  function channelFor(chatId){
    if(channels.has(chatId)) return channels.get(chatId);
    const c = client(); if(!c) return null;
    const ch = c.channel('yz-group-call-'+chatId,{config:{broadcast:{self:false,ack:true},presence:{key:me().id}}});
    ch.on('broadcast',{event:'signal'},({payload})=>signal(payload));
    ch.on('presence',{event:'sync'},onPresence);
    ch.on('presence',{event:'join'},onPresence);
    ch.on('presence',{event:'leave'},onPresence);
    ch.on('broadcast',{event:'invite'},({payload})=>{
      if(!payload || payload.host_id===me().id || active || invite) return;
      invite={chatId,hostId:payload.host_id,hostName:payload.host_name||'Учитель',kind:payload.kind||'audio'};
      inviteBox.innerHTML='<b>'+esc(invite.hostName)+'</b> приглашает в групповой звонок.<br><button class="yzgc-btn primary" id="yzgcJoin">Присоединиться</button><button class="yzgc-btn" id="yzgcIgnore">Позже</button>';
      inviteBox.classList.add('show');
      $('#yzgcJoin',inviteBox).onclick=()=>joinGroup(invite.chatId,invite.kind,false);
      $('#yzgcIgnore',inviteBox).onclick=()=>{invite=null;inviteBox.classList.remove('show');};
    });
    ch.__yzReady = new Promise((resolve,reject)=>{
      let settled=false;
      const timer=setTimeout(()=>{
        if(!settled){settled=true;reject(new Error('Тайм-аут подключения Realtime (12 секунд)'));}
      },12000);
      ch.subscribe((state,err)=>{
        if(settled)return;
        if(state==='SUBSCRIBED'){
          settled=true;clearTimeout(timer);
          console.info('[YZITK group call] listening',chatId);
          resolve(ch);
        }else if(state==='CHANNEL_ERROR'||state==='TIMED_OUT'||state==='CLOSED'){
          settled=true;clearTimeout(timer);
          const detail=err&&(err.message||String(err));
          reject(new Error('Realtime: '+state+(detail?' — '+detail:'')));
        }
      });
    });
    channels.set(chatId,ch);
    return ch;
  }

  function syncListeners(){
    if(!me() || !client()) return;
    (window.CHATS||[]).filter(c=>c.type==='group'||c.type==='direct').slice(0,60).forEach(c=>channelFor(c.id));
  }
  setInterval(syncListeners,2500);

  function peerName(id){
    const c=active && (window.CHATS||[]).find(x=>x.id===active.chatId);
    const p=(c&&c.members||[]).find(x=>x.id===id) || (window.PROFILES||{})[id];
    return label(p);
  }
  function send(ch,event,payload){if(ch) ch.send({type:'broadcast',event,payload}).catch(e=>console.warn('[YZITK group call] send',e));}
  function renderRoster(){
    if(!active)return;
    const ids=Object.keys(active.channel.presenceState()).filter(id=>id!==me().id);
    $('#yzgcCount').textContent='· '+(ids.length+1)+' участников';
    const self='<div class="yzgc-tile"><div class="yzgc-avatar">Вы</div><div class="yzgc-name">'+esc(label(me()))+'</div></div>';
    $('#yzgcTiles').innerHTML=self+ids.map(id=>'<div class="yzgc-tile" data-peer="'+esc(id)+'"><div class="yzgc-avatar">●</div><div class="yzgc-name">'+esc(peerName(id))+'</div></div>').join('');
    if(active.host) $('#yzgcTiles').querySelectorAll('.yzgc-tile[data-peer]').forEach(tile=>{const id=tile.dataset.peer;const tools=document.createElement('div');tools.style.cssText='display:flex;gap:5px';tools.innerHTML='<button class="yzgc-btn" data-peer-action="mute" data-peer-id="'+esc(id)+'">Микрофон</button><button class="yzgc-btn danger" data-peer-action="kick" data-peer-id="'+esc(id)+'">Убрать</button>';tile.append(tools);});
    Object.entries(active.peers).forEach(([id,p])=>{
      const tile=$('.yzgc-tile[data-peer="'+CSS.escape(id)+'"]');
      if(tile && p.video && !tile.querySelector('video')){const v=document.createElement('video');v.autoplay=true;v.playsInline=true;v.srcObject=p.stream;tile.prepend(v);}
    });
  }
  async function loadMessages(){
    if(!active)return;
    const {data,error}=await client().from('messages').select('id,sender_id,content,created_at').eq('chat_id',active.chatId).order('created_at',{ascending:false}).limit(40);
    if(error){console.warn('[YZITK group call] chat load',error.message);return;}
    const rows=(data||[]).reverse();
    $('#yzgcMessages').innerHTML=rows.map(m=>'<div class="yzgc-msg"><b>'+esc(peerName(m.sender_id))+'</b>'+esc(m.content)+'<small style="display:block;color:#9ba8b8;margin-top:4px">'+new Date(m.created_at).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})+'</small></div>').join('');
    $('#yzgcMessages').scrollTop=$('#yzgcMessages').scrollHeight;
  }
  async function sendMessage(text){
    if(!active || !text.trim())return;
    const {error}=await client().from('messages').insert({chat_id:active.chatId,sender_id:me().id,content:text.trim()});
    if(error){toast('Не удалось отправить сообщение: '+error.message);return;}
    $('#yzgcInput').value=''; await loadMessages();
  }

  function createPeer(id, initiator){
    if(!active || active.peers[id])return active && active.peers[id];
    const pc=new RTCPeerConnection(ICE);
    const stream=new MediaStream();
    const entry={pc,stream,video:false,ice:[]};
    active.peers[id]=entry;
    pc.addTrack(active.audioTrack);
    const vt=pc.addTransceiver('video',{direction:'sendrecv'});
    entry.videoSender=vt.sender;
    if(active.videoTrack) vt.sender.replaceTrack(active.videoTrack).catch(()=>{});
    pc.ontrack=e=>{
      if(e.track.kind==='video'){entry.video=true;stream.addTrack(e.track);const stage=$('#yzgcScreen');if(stage && !stage.querySelector('[data-stage-peer]')){stage.innerHTML='';const big=document.createElement('video');big.dataset.stagePeer=id;big.autoplay=true;big.playsInline=true;big.srcObject=stream;stage.append(big);big.play().catch(()=>{});}renderRoster();}
      else stream.addTrack(e.track);
      const tile=$('.yzgc-tile[data-peer="'+CSS.escape(id)+'"]');
      if(tile){let v=tile.querySelector('video');if(!v){v=document.createElement('video');v.autoplay=true;v.playsInline=true;tile.prepend(v);}v.srcObject=stream;v.play().catch(()=>{});}
      if(e.track.kind==='audio'){let a=tile&&tile.querySelector('audio');if(!a){a=document.createElement('audio');a.autoplay=true;if(tile)tile.append(a);}a.srcObject=stream;a.play().catch(()=>{});}
    };
    pc.onicecandidate=e=>{if(e.candidate)send(active.channel,'signal',{to:id,from:me().id,data:{t:'ice',c:e.candidate}});};
    pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed'||pc.connectionState==='closed')dropPeer(id);};
    if(initiator) pc.createOffer().then(o=>pc.setLocalDescription(o)).then(()=>send(active.channel,'signal',{to:id,from:me().id,data:{t:'offer',sdp:pc.localDescription}})).catch(e=>console.warn(e));
    return entry;
  }
  async function signal(payload){
    if(!active || !payload || (payload.to!=='*' && payload.to!==me().id) || payload.from===me().id)return;
    const entry=createPeer(payload.from,false), pc=entry.pc, d=payload.data;
    try{
      if(d.t==='offer'){
        await pc.setRemoteDescription(d.sdp);
        for(const c of entry.ice.splice(0)) await pc.addIceCandidate(c).catch(()=>{});
        const a=await pc.createAnswer();await pc.setLocalDescription(a);
        send(active.channel,'signal',{to:payload.from,from:me().id,data:{t:'answer',sdp:pc.localDescription}});
      }else if(d.t==='answer'){await pc.setRemoteDescription(d.sdp);for(const c of entry.ice.splice(0))await pc.addIceCandidate(c).catch(()=>{});}
      else if(d.t==='ice'){if(pc.remoteDescription)await pc.addIceCandidate(d.c).catch(()=>{});else entry.ice.push(d.c);}
      else if(d.t==='kick'){leaveGroup(true);}
      else if(d.t==='leave'){dropPeer(payload.from);}
      else if(d.t==='mute'){if(active.audioTrack)active.audioTrack.enabled=false;$('#yzgcMic').textContent='Микрофон: выкл.';toast('Учитель попросил выключить микрофон');}
      else if(d.t==='hand'){toast(peerName(payload.from)+' поднял руку');}
    }catch(e){console.warn('[YZITK group call] signal error',e);}
  }
  function dropPeer(id){if(!active||!active.peers[id])return;try{active.peers[id].pc.close();}catch(_){}delete active.peers[id];renderRoster();}
  function onPresence(){
    if(!active)return;
    const state=active.channel.presenceState();
    Object.keys(state).filter(id=>id!==me().id).forEach(id=>{
      if(!active.peers[id] && me().id.localeCompare(id)<0)createPeer(id,true);
    });
    Object.keys(active.peers).forEach(id=>{if(!state[id])dropPeer(id);});
    renderRoster();
  }

  async function joinGroup(chatId,kind,host){
    if(active)return toast('Вы уже в звонке');
    const chat=(window.CHATS||[]).find(c=>c.id===chatId);
    if(!chat || !['group','direct'].includes(chat.type))return toast('Чат не найден');
    const ch=channelFor(chatId);if(!ch)return toast('Supabase не подключён');
    invite=null;inviteBox.classList.remove('show');
    status('Подключаем общий канал звонка…');
    try{await ch.__yzReady;}catch(e){
      console.error('[YZITK group call] channel subscribe failed',e);
      channels.delete(chatId);
      try{ch.unsubscribe();}catch(_){}
      status('Ошибка подключения канала');
      return toast('Не удалось подключить общий канал звонков: '+(e.message||e));
    }
    let media;
    try{media=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:kind==='video'?{facingMode:'user',width:{ideal:640},height:{ideal:480}}:false});}
    catch(e){return toast(e.name==='NotAllowedError'?'Разреши доступ к микрофону и камере':e.message||'Не удалось включить микрофон');}
    active={chatId,kind,host:!!host,channel:ch,peers:{},audioTrack:media.getAudioTracks()[0],videoTrack:media.getVideoTracks()[0]||null,media,screen:null};
    $('#yzgcTitle').textContent=(chat.name || (chat.members||[]).filter(p=>p.id!==me().id).map(label).join(', ') || 'Чат')+' · конференция';
    $('#yzgc').classList.add('open');status('Подключаем участников…');
    if(active.videoTrack){const v=document.createElement('video');v.autoplay=true;v.playsInline=true;v.muted=true;v.srcObject=media;v.style.cssText='position:absolute;right:10px;bottom:10px;width:120px;max-height:90px;object-fit:cover;border-radius:10px';$('#yzgcScreen').append(v);$('#yzgcScreenHint').textContent='Камера включена';}
    try{
      await ch.track({user_id:me().id,name:label(me()),joined_at:Date.now(),host:!!host});
      status('На связи');
      if(host){
        send(ch,'invite',{host_id:me().id,host_name:label(me()),kind});
        (chat.members||[]).filter(p=>p.id!==me().id).forEach(p=>{});
      }
      onPresence();await loadMessages();
      poll=setInterval(loadMessages,3500);
    }catch(e){leaveGroup(true);toast('Не удалось войти в конференцию: '+(e.message||e));}
  }
  async function startGroup(kind){
    const chat=groupChat();if(!chat)return;
    if(!me()||me().is_banned)return toast('Нет доступа к звонкам');
    await joinGroup(chat.id,kind,true);
  }
  async function leaveGroup(silent){
    if(!active)return;
    const a=active;active=null;
    clearInterval(poll);poll=null;
    try{send(a.channel,'signal',{to:'*',from:me().id,data:{t:'leave'}});await a.channel.untrack();}catch(_){}
    Object.values(a.peers).forEach(p=>{try{p.pc.close();}catch(_){}});
    try{a.screen&&a.screen.getTracks().forEach(t=>t.stop());}catch(_){}
    try{a.media.getTracks().forEach(t=>t.stop());}catch(_){}
    $('#yzgc').classList.remove('open');$('#yzgcTiles').innerHTML='';$('#yzgcScreen').innerHTML='<div id="yzgcScreenHint">Демонстрация экрана появится здесь</div>';
    if(!silent)toast('Вы вышли из звонка');
  }
  $('#yzgcClose').onclick=()=>leaveGroup(false);
  $('#yzgcLeave').onclick=()=>leaveGroup(false);
  $('#yzgcMic').onclick=()=>{if(!active)return;active.audioTrack.enabled=!active.audioTrack.enabled;$('#yzgcMic').textContent='Микрофон: '+(active.audioTrack.enabled?'вкл.':'выкл.');};
  $('#yzgcCam').onclick=()=>{if(!active)return;if(!active.videoTrack)return toast('Камера выключена при входе в звонок');active.videoTrack.enabled=!active.videoTrack.enabled;$('#yzgcCam').textContent='Камера: '+(active.videoTrack.enabled?'вкл.':'выкл.');};
  $('#yzgcShare').onclick=async()=>{
    if(!active)return;
    if(active.screen){active.screen.getTracks().forEach(t=>t.stop());active.screen=null;for(const p of Object.values(active.peers))await p.videoSender.replaceTrack(active.videoTrack||null).catch(()=>{});$('#yzgcScreen').innerHTML='<div id="yzgcScreenHint">Демонстрация экрана остановлена</div>';$('#yzgcShare').textContent='Показать экран';return;}
    if(!navigator.mediaDevices.getDisplayMedia)return toast('Демонстрация экрана не поддерживается этим браузером или устройством');
    try{
      const s=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:15,max:20}},audio:false});
      active.screen=s;const track=s.getVideoTracks()[0];
      for(const p of Object.values(active.peers))await p.videoSender.replaceTrack(track);
      $('#yzgcScreen').innerHTML='';const v=document.createElement('video');v.autoplay=true;v.playsInline=true;v.muted=true;v.srcObject=s;$('#yzgcScreen').append(v);
      $('#yzgcShare').textContent='Остановить показ';
      track.onended=()=>$('#yzgcShare').click();
    }catch(e){if(e.name!=='NotAllowedError')toast('Не удалось начать демонстрацию: '+(e.message||e));}
  };
  $('#yzgcHand').onclick=()=>{if(!active)return;send(active.channel,'signal',{to:'*',from:me().id,data:{t:'hand'}});toast('Рука поднята');};
  $('#yzgcComposer').onsubmit=e=>{e.preventDefault();sendMessage($('#yzgcInput').value);};
  $('#yzgcTiles').addEventListener('click',e=>{const b=e.target.closest('[data-peer-action]');if(!b||!active||!active.host)return;const id=b.dataset.peerId;send(active.channel,'signal',{to:id,from:me().id,data:{t:b.dataset.peerAction}});if(b.dataset.peerAction==='kick')setTimeout(()=>dropPeer(id),250);});
  function injectButtons(){
    const dots=$('#dotsBtn');if(!dots||$('#yzgcAudioBtn'))return;
    const mk=(id,title,kind)=>{const b=document.createElement('button');b.id=id;b.className='icon-btn hide';b.title=title;b.type='button';b.textContent=kind==='audio'?'☎':'▣';b.onclick=()=>startGroup(kind);dots.parentNode.insertBefore(b,dots);};
    mk('yzgcAudioBtn','Аудиозвонок с общим чатом','audio');mk('yzgcVideoBtn','Видеозвонок с общим чатом','video');
  }
  setInterval(()=>{
    injectButtons();
    const chat=groupChat(),show=!!(chat&&me()&&!me().is_banned);
    ['yzgcAudioBtn','yzgcVideoBtn'].forEach(id=>{const b=$('#'+id);if(b)b.classList.toggle('hide',!show);});
  },700);
  window.addEventListener('beforeunload',()=>{if(active){try{send(active.channel,'signal',{to:'*',from:me().id,data:{t:'leave'}});active.channel.untrack();}catch(_){}}});
})();