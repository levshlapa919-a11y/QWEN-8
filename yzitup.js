(function(){
  'use strict';
  const root=document.getElementById('yzitupRoot');
  const launch=document.getElementById('yzitupLaunch');
  if(!root||!launch)return;
  const close=()=>{root.classList.remove('open');root.setAttribute('aria-hidden','true');};
  launch.addEventListener('click',()=>{root.classList.add('open');root.setAttribute('aria-hidden','false');});
  root.querySelectorAll('[data-yu-close]').forEach(b=>b.addEventListener('click',close));
  root.addEventListener('click',e=>{if(e.target===root)close();});
  const title=root.querySelector('#yuPageTitle');
  const desc=root.querySelector('#yuPageDesc');
  const tabs=[...root.querySelectorAll('[data-yu-page]')];
  const home=root.querySelector('#yuHomeContent');
  const profile=root.querySelector('#yuProfileContent');
  const pages={
    home:['Обзор','Твоя игровая площадка YZITUP. Здесь будут собраны профиль, предметы и игровые режимы.'],
    upgrade:['Апгрейд','Раздел будет подключён на следующем этапе.'],
    inventory:['Инвентарь','Твой каталог предметов появится на этапе инвентаря.'],
    market:['Каталог','Каталог скинов и карточки предметов появятся на следующих этапах.'],
    profile:['Профиль игрока','Твой игровой профиль и статистика аккаунта YZITK.']
  };
  let statsLoadedFor=null;
  function text(id,value){const el=root.querySelector('#'+id);if(el)el.textContent=value==null?'—':String(value);}
  function safeDate(value){
    if(!value)return 'Не указана';
    const d=new Date(value);
    if(Number.isNaN(d.getTime()))return 'Не указана';
    return d.toLocaleDateString('ru-RU',{day:'2-digit',month:'long',year:'numeric'});
  }
  async function renderProfile(){
    const me=typeof ME!=='undefined'?ME:null;
    if(!me){text('yuProfileName','Войди в YZITK');text('yuProfileUsername','');text('yuProfileAbout','Профиль станет доступен после входа в аккаунт.');return;}
    const ava=root.querySelector('#yuProfileAvatar');
    if(ava){ava.innerHTML=typeof avatarHTML==='function'?avatarHTML(me,'l'):'YU';}
    text('yuProfileName',me.display_name||me.username||'Игрок');
    text('yuProfileUsername',me.username?'@'+me.username:'Юзернейм не задан');
    text('yuProfileAbout',me.about||'Описание профиля пока не добавлено.');
    text('yuProfileId',String(me.id||'').slice(0,8).toUpperCase()||'—');
    text('yuProfileJoined',safeDate(me.created_at));
    text('yuProfileChats',Array.isArray(CHATS)?CHATS.length:0);
    text('yuProfileStatus',me.is_banned?'Ограничен': 'Активен');
    text('yuProfileMessages','…');
    if(statsLoadedFor===me.id)return;
    statsLoadedFor=me.id;
    try{
      if(typeof sb!=='undefined'&&me.id){
        const result=await sb.from('messages').select('id',{count:'exact',head:true}).eq('sender_id',me.id);
        if(result.error)throw result.error;
        text('yuProfileMessages',result.count??0);
      }else{text('yuProfileMessages','—');}
    }catch(err){text('yuProfileMessages','—');console.warn('YZITUP profile stats:',err);}
  }
  function showPage(key){
    const p=pages[key]||pages.home;
    title.textContent=p[0];desc.textContent=p[1];
    tabs.forEach(t=>{const on=t.dataset.yuPage===key;t.classList.toggle('active',on);t.setAttribute('aria-pressed',String(on));});
    if(home)home.hidden=key!=='home';
    if(profile)profile.hidden=key!=='profile';
    if(key==='profile')renderProfile();
  }
  tabs.forEach(t=>t.addEventListener('click',()=>showPage(t.dataset.yuPage)));
  root.querySelectorAll('[data-yu-action]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.yuAction)));
  const edit=root.querySelector('#yuEditProfile');
  if(edit)edit.addEventListener('click',()=>{
    close();
    if(typeof openMyProfile==='function')openMyProfile();
  });
  showPage('home');
})();