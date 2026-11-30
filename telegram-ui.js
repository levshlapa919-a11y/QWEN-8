/* YZITK fresh Telegram-inspired shell. Existing backend handlers remain the source of truth. */
(function(){
 'use strict';
 const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
 const icon={chats:'<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-5.5a8.5 8.5 0 1 1 16.1-4z"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5M17 11a3 3 0 1 0 0-6M17 15c2.8.2 4.5 2 4.5 4.5"/>',calls:'<path d="M5 4h3.5l2 5-2.4 1.5a12 12 0 0 0 5.4 5.4l1.5-2.4 5 2V19a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/>',profile:'<circle cx="12" cy="8" r="3.5"/><path d="M4 21c0-4.1 3.1-6.5 8-6.5s8 2.4 8 6.5"/>',settings:'<path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/><path d="m19.4 15 .1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5v.2a2 2 0 1 1-4 0V19a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3 1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8 1.7 1.7 0 0 0 1.5 1h.2a2 2 0 1 1 0 4H21a1.7 1.7 0 0 0-1.6 1z"/>'};
 function svg(p){return '<svg viewBox="0 0 24 24" width="23" height="23" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+p+'</svg>'}
 function ensureFolders(){
  const list=$('#chatList'); if(!list||$('#tgFolders'))return;
  const el=document.createElement('nav');el.id='tgFolders';el.setAttribute('aria-label','Фильтр чатов');
  el.innerHTML='<div class="tg-folder-main"><button class="active" data-filter="all">Все чаты</button><button data-filter="direct">Личные</button><button data-filter="group">Группы</button></div><button type="button" id="tgMoreBtn" aria-expanded="false">Прочее <span>⌄</span></button>';
  list.before(el);
  const menu=document.createElement('div');menu.id='tgMoreMenu';menu.hidden=true;menu.innerHTML='<div class="tg-more-title">ДЕЙСТВИЯ</div>';
  ['btnNewChat','btnNewGroup','btnPlatform','btnAdmin','btnSettings','btnLogout'].forEach(id=>{const b=document.getElementById(id);if(b)menu.appendChild(b)});
  el.after(menu);
  const more=el.querySelector('#tgMoreBtn');
  more.addEventListener('click',()=>{const open=menu.hidden;menu.hidden=!open;more.setAttribute('aria-expanded',String(open));more.querySelector('span').textContent=open?'⌃':'⌄'});
  el.addEventListener('click',e=>{const b=e.target.closest('button[data-filter]');if(!b)return;$('button[data-filter]',el).forEach(x=>x.classList.toggle('active',x===b));applyFilter()});
  document.addEventListener('click',e=>{if(!el.contains(e.target)&&!menu.contains(e.target)){menu.hidden=true;more.setAttribute('aria-expanded','false');more.querySelector('span').textContent='⌄'}});

 }
 let filter='all';
 function applyFilter(){
  const f=$('#tgFolders .active')?.dataset.filter||'all';
  const rows=$$('.chat-item');
  rows.forEach(row=>{let c=null;try{c=CHATS.find(x=>x.id===row.dataset.id)}catch(e){};row.hidden=!!(f!=='all'&&c&&c.type!==f)});
 }
 function nav(){
  const n=$('#m3Nav');if(!n||n.dataset.tgReady)return;
  n.dataset.tgReady='1';
  const items=[['chats','Чаты'],['users','Контакты'],['calls','Звонки'],['user','Профиль'],['set','Настройки']];
  n.innerHTML='<div class="np">'+items.map(([k,t])=>'<button type="button" data-k="'+k+'" class="'+(k==='chats'?'on':'')+'">'+svg(icon[k])+'<span>'+t+'</span></button>').join('')+'</div><button class="ns" data-k="search" aria-label="Поиск">'+svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>')+'</button>';
  n.addEventListener('click',e=>{
   const b=e.target.closest('[data-k="calls"]');if(!b)return;
   e.preventDefault();e.stopImmediatePropagation();
   const tab=$$('.stab').find(x=>/звон|call/i.test(x.textContent||''));if(tab)tab.click();else {const c=$$('.s2r').find(x=>/звон/i.test(x.textContent||''));if(c)c.click();else if(typeof toast==='function')toast('Раздел звонков пока недоступен');}
  },true);
 }
 function addA11y(){
  const inp=$('#searchInput');if(inp){inp.setAttribute('aria-label','Поиск чатов');inp.placeholder='Поиск';}
  const send=$('#sendBtn');if(send)send.setAttribute('aria-label','Отправить сообщение');
  const attach=$('#attachBtn');if(attach)attach.setAttribute('aria-label','Прикрепить файл');
 }
 function init(){ensureFolders();nav();addA11y();applyFilter();}
 const obs=new MutationObserver(()=>{init();});
 function start(){init();obs.observe(document.body,{childList:true,subtree:true});const list=$('#chatList');if(list)new MutationObserver(()=>applyFilter()).observe(list,{childList:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 window.addEventListener('resize',()=>{});
})();
