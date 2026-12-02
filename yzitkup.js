(function(){
'use strict';
const $=s=>document.querySelector(s),fmt=n=>Number(n||0).toLocaleString('ru-RU');
let modal=null,state=null,tab='shop',filter='Все',search='',busy=false,rolling=false,upgradeFrom=null;
const call=async(name,args={})=>{const r=await sb.rpc(name,args);if(r.error)throw r.error;return r.data;};
const errorText=e=>{const m=String(e&&e.message||e);if(m.includes('not_enough_yzc'))return 'Не хватает YZC';if(m.includes('need_two_items'))return 'Нужно два одинаковых предмета';if(m.includes('bonus_already_claimed'))return 'Бонус уже забран';if(m.includes('user_not_found'))return 'Пользователь не найден';if(m.includes('cannot_gift_self'))return 'Нельзя отправить подарок себе';if(m.includes('item_not_owned'))return 'Этого предмета нет в инвентаре';return 'Не удалось выполнить действие';};
async function refresh(){state=await call('yzitkup_get_state');}
function notice(t){const e=$('#yuNotice');if(e){e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2600);}}
function art(i){
 const tier=Math.max(1,Math.min(4,Number(i.tier)||1));
 const palettes={1:['#a9b5c7','#52647c','#dce6f4'],2:['#5ce1e6','#1b6d8b','#b8ffff'],3:['#ff8b55','#8e294d','#ffd1a6'],4:['#ffe08a','#92611e','#fff2c2']};
 const p=palettes[tier],id=String(i.id||'');
 const skin=i.category==='Скин';
 const pattern=id.includes('abyss')?'M0 16L220 86M0 48L220 118M0 80L220 150':id.includes('ember')?'M0 130L60 65L92 112L150 30L220 100':id.includes('crown')?'M15 22L55 52L80 12L112 52L150 12L175 52L210 22': 'M0 20L220 120M0 70L130 140M70 0L220 80';
 const artSvg=skin?'<svg viewBox="0 0 240 160" role="img" aria-label="Иллюстрация игрового скина"><defs><linearGradient id="g'+tier+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+p[0]+'"/><stop offset=".55" stop-color="'+p[1]+'"/><stop offset="1" stop-color="#101827"/></linearGradient><pattern id="pat'+tier+'" width="38" height="38" patternUnits="userSpaceOnUse"><path d="'+pattern+'" fill="none" stroke="'+p[2]+'" stroke-width="5" opacity=".8"/></pattern></defs><circle cx="185" cy="38" r="52" fill="'+p[0]+'" opacity=".15"/><circle cx="42" cy="130" r="60" fill="'+p[1]+'" opacity=".3"/><g transform="translate(9 35) rotate(-8 110 45)"><path d="M22 52L42 34L88 34L101 23L151 25L166 36L211 38L221 48L215 59L164 58L151 68L104 67L90 59L60 65L51 84L32 83L36 62Z" fill="url(#g'+tier+')" stroke="#e9f4ff" stroke-width="2"/><path d="M22 52L42 34L88 34L101 23L151 25L166 36L211 38L221 48L215 59L164 58L151 68L104 67L90 59L60 65L51 84L32 83L36 62Z" fill="url(#pat'+tier+')" opacity=".82"/><path d="M106 65L125 67L119 104L99 104Z" fill="#172334" stroke="'+p[2]+'" stroke-width="2"/><path d="M44 38L80 38M168 41L205 43" stroke="'+p[2]+'" stroke-width="4" stroke-linecap="round"/><path d="M139 27L148 9L159 10L160 29" fill="'+p[0]+'" stroke="#f5f7ff" stroke-width="2"/><circle cx="77" cy="49" r="6" fill="#fff" opacity=".9"/></g><path d="M18 18H76M18 24H52" stroke="'+p[2]+'" stroke-width="2" opacity=".55"/></svg>':'<svg viewBox="0 0 240 160" role="img" aria-label="Коллекционный предмет"><defs><linearGradient id="c'+tier+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+p[0]+'"/><stop offset="1" stop-color="'+p[1]+'"/></linearGradient></defs><circle cx="120" cy="78" r="55" fill="url(#c'+tier+')" opacity=".2"/><path d="M120 18L174 48L174 108L120 138L66 108L66 48Z" fill="url(#c'+tier+')" stroke="'+p[2]+'" stroke-width="3"/><path d="M120 34L157 55L157 101L120 122L83 101L83 55Z" fill="none" stroke="#fff" stroke-width="2" opacity=".7"/><path d="M120 18V138M66 48L174 108M174 48L66 108" stroke="#fff" stroke-width="1" opacity=".28"/></svg>';
 return '<div class="yu-art yu-rarity-'+String(i.rarity||'Обычный').toLowerCase().replace('ё','е')+(skin?' yu-art-skin':'')+'">'+artSvg+'<small>'+String(i.category||'COLLECTIBLE').toUpperCase()+'</small></div>';
}
function card(i,inv){
 const q=inv?Number(i.quantity||0):0;
 return '<article class="yu-item">'+art(i)+'<div class="yu-item-info"><div class="yu-item-top"><b>'+i.name+'</b><em>'+i.rarity+'</em></div><small>'+i.collection+' · '+fmt(i.value)+' YZC</small><p>'+ (i.description||'Коллекционный предмет YzitkUp')+'</p><div class="yu-item-actions">'+(inv?'<button class="yu-action" data-gift="'+i.id+'">Подарить</button><button class="yu-action secondary" data-up="'+i.id+'" '+(q<2||i.tier>=4?'disabled':'')+'>Апгрейд ×2</button><span class="yu-qty">×'+q+'</span>':'<button class="yu-action" data-buy="'+i.id+'">Купить · '+fmt(i.value)+' YZC</button>')+'</div></div></article>';
}
function bindCards(root){
 root.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>act('yzitkup_buy',{p_item:b.dataset.buy},'Добавлено в инвентарь'));
 root.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>act('yzitkup_upgrade',{p_item:b.dataset.up},'Апгрейд завершён'));
 root.querySelectorAll('[data-gift]').forEach(b=>b.onclick=async()=>{const name=prompt('Username получателя (без @):');if(!name)return;try{await call('yzitkup_send_gift',{p_username:name.trim().replace(/^@/,''),p_item:b.dataset.gift});await refresh();render();notice('Подарок отправлен пользователю @'+name.replace(/^@/,''));}catch(e){notice(errorText(e));}});
}
function upgradePanel(inv,items){
 const eligible=inv.filter(x=>Number(x.quantity||0)>=2&&Number(x.tier||0)<4);
 let from=eligible.find(x=>x.id===upgradeFrom)||eligible[0]||null;
 if(from)upgradeFrom=from.id;
 const targets=from?items.filter(x=>x.category===from.category&&Number(x.tier)===Number(from.tier)+1).sort((a,b)=>Number(a.sort)-Number(b.sort)):[];
 const to=targets[0]||null;
 const choices=eligible.length?eligible.map(x=>'<button class="yu-up-choice '+(from&&from.id===x.id?'active':'')+'" data-select-up="'+x.id+'">'+art(x)+'<span><b>'+x.name+'</b><small>'+x.rarity+' · есть ×'+x.quantity+'</small></span></button>').join(''):'<div class="yu-empty">Нужны два одинаковых предмета одного типа. Купи два экземпляра в магазине.</div>';
 return '<section class="yu-section"><div class="yu-kicker">UPGRADE WORKSHOP</div><h3>Мастерская апгрейдов</h3><p class="yu-help">Выбери предмет из инвентаря. Два одинаковых экземпляра гарантированно превращаются в предмет следующего уровня — без случайного результата.</p><div class="yu-up-layout"><div class="yu-up-select"><b class="yu-up-label">1 · ТВОЙ ПРЕДМЕТ</b><div class="yu-up-choices">'+choices+'</div></div><div class="yu-up-preview"><div class="yu-up-side">'+(from?art(from):'<div class="yu-up-placeholder">?</div>')+'<b>'+(from?from.name:'Не выбран')+'</b><small>'+(from?from.rarity:'Выбери предмет')+'</small></div><div class="yu-up-arrow">➜</div><div class="yu-up-side">'+(to?art(to):'<div class="yu-up-placeholder">★</div>')+'<b>'+(to?to.name:'Следующий уровень')+'</b><small>'+(to?to.rarity:'Нет доступной цели')+'</small></div></div><div class="yu-up-guarantee"><span>ГАРАНТИРОВАННЫЙ РЕЗУЛЬТАТ</span><b>'+(to?to.name:'Выбери предмет с доступным следующим уровнем')+'</b><small>Требуется: 2 шт. · Потеря при неудаче: отсутствует</small></div><button class="yu-up-submit" data-do-upgrade '+(!from||!to?'disabled':'')+'>Улучшить предмет ×2</button></div></section>';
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
 upgradePanel(inv,items))+
 '<div id="yuNotice" class="yu-notice"></div><footer class="yu-foot">YZC не имеет денежной стоимости и не обменивается на деньги.</footer></div>';
 body.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});
 body.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>{filter=b.dataset.filter;render();});
 const si=$('#yuSearch');if(si)si.oninput=()=>{search=si.value;const pos=si.selectionStart;render();const n=$('#yuSearch');n.focus();n.setSelectionRange(pos,pos);};
 bindCards(body);
 body.querySelectorAll('[data-select-up]').forEach(b=>b.onclick=()=>{upgradeFrom=b.dataset.selectUp;render();});
 const upBtn=body.querySelector('[data-do-upgrade]');if(upBtn)upBtn.onclick=()=>{const src=(state.inventory||[]).find(x=>x.id===upgradeFrom);const dst=src?(state.items||[]).filter(x=>x.category===src.category&&Number(x.tier)===Number(src.tier)+1).sort((a,b)=>Number(a.sort)-Number(b.sort))[0]:null;if(src&&dst)act('yzitkup_upgrade',{p_item:src.id},'Гарантированно получено: '+dst.name);};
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