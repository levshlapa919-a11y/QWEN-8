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
  const pages={
    home:['Обзор','Твоя игровая площадка YZITUP. Здесь будут собраны профиль, предметы и игровые режимы.'],
    upgrade:['Апгрейд','Раздел будет подключён на следующем этапе. Сейчас это только каркас интерфейса.'],
    inventory:['Инвентарь','Твой каталог предметов появится на этапе инвентаря.'],
    market:['Каталог','Каталог скинов и карточки предметов появятся на следующих этапах.'],
    profile:['Профиль','Подробная статистика и настройки профиля появятся на этапе профиля.']
  };
  function showPage(key){
    const p=pages[key]||pages.home;
    title.textContent=p[0];desc.textContent=p[1];
    tabs.forEach(t=>{const on=t.dataset.yuPage===key;t.classList.toggle('active',on);t.setAttribute('aria-pressed',String(on));});
    root.querySelectorAll('[data-yu-action]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.yuAction),{once:true}));
  }
  tabs.forEach(t=>t.addEventListener('click',()=>showPage(t.dataset.yuPage)));
  root.querySelectorAll('[data-yu-action]').forEach(b=>b.addEventListener('click',()=>showPage(b.dataset.yuAction)));
  showPage('home');
})();