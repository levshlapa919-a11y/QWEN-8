(function(){
'use strict';
const $=s=>document.querySelector(s),fmt=n=>Number(n||0).toLocaleString('ru-RU');
let modal=null,state=null,tab='shop',filter='Все',search='',busy=false,rolling=false;
const call=async(name,args={})=>{const r=await sb.rpc(name,args);if(r.error)throw r.error;return r.data;};
const errorText=e=>{const m=String(e&&e.message||e);if(m.includes('not_enough_yzc'))return 'Не хватает YZC';if(m.includes('need_two_items'))return 'Нужно два одинаковых предмета';if(m.includes('bonus_already_claimed'))return 'Бонус уже забран';if(m.includes('user_not_found'))return 'Пользователь не найден';if(m.includes('cannot_gift_self'))return 'Нельзя отправить подарок себе';if(m.includes('item_not_owned'))return 'Этого предмета нет в инвентаре';return 'Не удалось выполнить действие';};
async function refresh(){state=await call('yzitkup_get_state');}
function notice(t){const e=$('#yuNotice');if(e){e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2600);}}
function art(i){return '<div class="yu-art yu-rarity-'+String(i.rarity||'Обычный').toLowerCase().replace('ё','е')+'"><span>'+i.emoji+'</span><i></i><small>'+String(i.category||'COLLECTIBLE').toUpperCase()+'</small></div>';}
function card(i,inv){
 const q=inv?Number(i.quantity||0):0;
 return '<article class="yu-item">'+art(i)+'<div class="yu-item-info"><div class="yu-item-top"><b>'+i.name+'</b><em>'+i.rarity+'</em></div><small>'+i.collection+' · '+fmt(i.value)+' YZC</small><p>'+ (i.description||'Коллекционный предмет YzitkUp')+'</p><div class="yu-item-actions">'+(inv?'<button class="yu-action" data-gift="'+i.id+'">Подарить</button><button class="yu-action secondary" data-up="'+i.id+'" '+(q<2||i.tier>=4?'disabled':'')+'>Апгрейд ×2</button><span class="yu-qty">×'+q+'</span>':'<button class="yu-action" data-buy="'+i.id+'">Купить · '+fmt(i.value)+' YZC</button>')+'</div></div></article>';
}
function bindCards(root){
 root.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>act('yzitkup_buy',{p_item:b.dataset.buy},'Добавлено в инвентарь'));
 root.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>act('yzitkup_upgrade',{p_item:b.dataset.up},'Апгрейд завершён'));
 root.querySelectorAll('[data-gift]').forEach(b=>b.onclick=async()=>{const name=prompt('Username получателя (без @):');if(!name)return;try{await call('yzitkup_send_gift',{p_username:name.trim().replace(/^@/,''),p_item:b.dataset.gift});await refresh();render();notice('Подарок отправлен пользователю @'+name.replace(/^@/,''));}catch(e){notice(errorText(e));}});
}
function render(){
 if(!modal||!modal.ov)return;
 const body=modal.ov.querySelector('#yuBody');if(!body)return;
 const items=state.items||[],inv=state.inventory||[],cats=['Все',...new Set(items.map(i=>i.category||'Коллекция'))];
 let shop=items.filter(i=>(filter==='Все'||i.category===filter)&&(!search||[i.name,i.collection,i.description].join(' ').toLowerCase().includes(search.toLowerCase())));
 body.innerHTML='<div class="yu-shell"><header class="yu-head"><div class="yu-brand"><div class="yu-brand-icon">💎</div><div><div class="yu-kicker">YZITK ORIGINALS</div><h2>Yzitk<span>Up</span></h2><p>Твоя коллекционная вселенная</p></div></div><div class="yu-wallet"><small>БАЛАНС</small><b>◈ '+fmt(state.balance)+' <i>YZC</i></b><span>виртуальные монеты</span></div></header>'+
 '<nav class="yu-tabs"><button data-tab="shop" class="'+(tab==='shop'?'active':'')+'">Магазин</button><button data-tab="cases" class="'+(tab==='cases'?'active':'')+'">Апдейт</button><button data-tab="inventory" class="'+(tab==='inventory'?'active':'')+'">Инвентарь <small>'+inv.reduce((a,x)=>a+Number(x.quantity||0),0)+'</small></button><button data-tab="upgrade" class="'+(tab==='upgrade'?'active':'')+'">Апгрейд</button></nav>'+
 '<div class="yu-bonus"><div class="yu-bonus-icon">🎁</div><div><b>Ежедневный бонус</b><small>+100 YZC раз в 24 часа</small></div><button id="yuDaily" '+(!state.daily_available?'disabled':'')+'>'+(state.daily_available?'Забрать':'Получен')+'</button></div>'+
 (tab==='shop'?'<section class="yu-section"><div class="yu-section-head"><div><div class="yu-kicker">MARKETPLACE</div><h3>Каталог предметов</h3></div><span class="yu-count">'+items.length+' предметов</span></div><input id="yuSearch" class="yu-search" placeholder="Поиск по коллекции..." value="'+search.replace(/"/g,'&quot;')+'"><div class="yu-filters">'+cats.map(x=>'<button data-filter="'+x+'" class="'+(filter===x?'active':'')+'">'+x+'</button>').join('')+'</div><div class="yu-grid">'+(shop.length?shop.map(i=>card(i,false)).join(''):'<div class="yu-empty">Ничего не найдено</div>')+'</div></section>':
 tab==='cases'?'<section class="yu-section"><div class="yu-kicker">FEATURED DROP</div><h3>Апдейт — коллекционный выпуск</h3><div class="yu-case"><div class="yu-case-glow"></div><div class="yu-case-icon">📦</div><div class="yu-case-title">UPDATE <b>2026</b></div><p>Фиксированная награда для каждого открытия. Никакого случайного выигрыша.</p><div class="yu-case-guarantee"><span>ГАРАНТИРОВАНО</span><strong>🟩 Неоновый рейнджер</strong><small>Персонаж · Редкий</small></div><div class="yu-roll-window" id="yuRoll"><div class="yu-roll-track"><span>🌌</span><span>🦊</span><span>🟩</span><span>🥷</span><span>❄️</span><span>🟩</span><span>🌿</span></div><div class="yu-roll-pointer"></div></div><button class="yu-open-case" id="yuPack" '+(rolling?'disabled':'')+'>'+(rolling?'Открываем…':'Открыть · 100 YZC')+'</button><small class="yu-case-note">Результат заранее известен: Неоновый рейнджер. Анимация — только оформление.</small></div></section>':
 tab==='inventory'?'<section class="yu-section"><div class="yu-section-head"><div><div class="yu-kicker">YOUR COLLECTION</div><h3>Мой инвентарь</h3></div><span class="yu-count">'+inv.length+' видов</span></div>'+(inv.length?'<div class="yu-grid">'+inv.map(i=>card(i,true)).join('')+'</div>':'<div class="yu-empty"><b>Инвентарь пуст</b><small>Выбери предметы в магазине или открой выпуск «Апдейт».</small></div>')+'</section>':
 '<section class="yu-section"><div class="yu-kicker">WORKSHOP</div><h3>Мастерская апгрейдов</h3><p class="yu-help">Обменивай 2 одинаковых предмета на предмет следующего уровня. Результат указан заранее.</p><div class="yu-grid">'+(inv.length?inv.map(i=>card(i,true)).join(''):'<div class="yu-empty">Пока нечего улучшать</div>')+'</div></section>')+
 '<div id="yuNotice" class="yu-notice"></div><footer class="yu-foot">YZC не имеет денежной стоимости и не обменивается на деньги.</footer></div>';
 body.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});
 body.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render();});
 const si=$('#yuSearch');if(si)si.oninput=()=>{search=si.value;const pos=si.selectionStart;render();const n=$('#yuSearch');n.focus();n.setSelectionRange(pos,pos);};
 bindCards(body);
 $('#yuDaily').onclick=()=>act('yzitkup_daily_bonus',{},'Начислено +100 YZC');
 const pack=$('#yuPack');if(pack)pack.onclick=openCase;
}
async function act(fn,args,msg){if(busy)return;busy=true;try{await call(fn,args);await refresh();render();notice(msg);}catch(e){notice(errorText(e));}finally{busy=false;}}
async function openCase(){
 if(busy||rolling)return;
 busy=true;rolling=true;render();
 try{
  await call('yzitkup_open_pack');
  const track=$('.yu-roll-track');if(track){track.innerHTML='<span>🌌</span><span>🦊</span><span>🥷</span><span>🌿</span><span>🟩</span><span>❄️</span><span>🟩</span>';track.classList.add('yu-spinning');}
  await new Promise(r=>setTimeout(r,2400));
  await refresh();rolling=false;render();notice('Получено: Неоновый рейнджер 🟩');
 }catch(e){rolling=false;render();notice(errorText(e));}
 finally{busy=false;}
}
async function open(){
 if(!ME||!sb)return;
 if(modal)modal.close();
 try{await refresh();}catch(e){if(typeof toast==='function')toast('YzitkUp: '+errorText(e),'red');return;}
 tab='shop';filter='Все';search='';
 modal=window.F2.modal('YzitkUp','<div id="yuBody"></div>',ov=>ov.classList.add('yu-overlay'));render();
}
const BOT_ID='00000000-0000-4000-8000-00000000b006';
function isBotChat(){try{const c=CHATS.find(x=>x.id===CURRENT);return !!(c&&c.type==='direct'&&c.members.some(m=>m.id===BOT_ID));}catch(e){return false;}}
function injectBotCard(){
 if(!isBotChat())return;
 const host=$('#messages');if(!host||host.querySelector('.yu-bot-welcome'))return;
 const card=document.createElement('div');card.className='yu-bot-welcome';
 card.innerHTML='<div class="yu-bot-mark">💎</div><div class="yu-bot-copy"><b>YzitkUp</b><span>Магазин коллекционных предметов</span><small>Персонажи · питомцы · баннеры · подарки</small></div><button type="button" class="yu-bot-launch" data-yu-launch>Открыть</button>';
 host.appendChild(card);host.scrollTop=host.scrollHeight;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-yu-launch]')){e.preventDefault();open();}});
const _openChat=window.openChat;
if(typeof _openChat==='function')window.openChat=async function(id){const out=await _openChat.apply(this,arguments);setTimeout(injectBotCard,80);return out;};
async function ensureBot(){if(typeof ME==='undefined'||!ME||!sb||window.__yuBotReady)return;window.__yuBotReady=true;try{await sb.rpc('ensure_yzitkup_chat');await loadChats();renderChatList();if(isBotChat())injectBotCard();}catch(e){window.__yuBotReady=false;console.warn('YzitkUp bot init',e);}}
window.YZITKUP_OPEN=open;
const boot=setInterval(()=>{if(typeof ME!=='undefined'&&ME&&typeof sb!=='undefined'&&typeof loadChats==='function'){clearInterval(boot);ensureBot();}},500);
})();