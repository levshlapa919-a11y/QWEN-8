(function(){
'use strict';
const $=s=>document.querySelector(s), fmt=n=>Number(n||0).toLocaleString('ru-RU');
let modal=null,state=null,tab='shop',busy=false;
const call=async(name,args={})=>{const r=await sb.rpc(name,args);if(r.error)throw r.error;return r.data;};
const err=e=>{const m=String(e&&e.message||e);if(m.includes('not_enough_yzc'))return 'Недостаточно YZC';if(m.includes('need_two_items'))return 'Для апгрейда нужны 2 одинаковых предмета';if(m.includes('bonus_already_claimed'))return 'Бонус уже получен. Возвращайся позже';return 'Не удалось выполнить действие';};
async function refresh(){state=await call('yzitkup_get_state');}
function notice(t){const e=$('#yuNotice');if(e){e.textContent=t;e.classList.add('show');setTimeout(()=>e.classList.remove('show'),2300);}}
function card(i,inv){const q=inv?Number(i.quantity||0):0;return '<article class="yu-item"><div class="yu-item-emoji">'+i.emoji+'</div><div class="yu-item-info"><b>'+i.name+'</b><small>'+i.rarity+' · ценность '+fmt(i.value)+' YZC'+(inv?' · у тебя: '+q:'')+'</small></div>'+(inv?'<button class="yu-action" data-up="'+i.id+'" '+(q<2||i.tier>=4?'disabled':'')+'>Апгрейд ×2</button>':'<button class="yu-action" data-buy="'+i.id+'">Купить</button>')+'</article>';}
function render(){
if(!modal||!modal.ov)return;
const body=modal.ov.querySelector('#yuBody');if(!body)return;
const items=state.items||[],inv=state.inventory||[];
body.innerHTML='<header class="yu-head"><div><div class="yu-kicker">YZITK ECOSYSTEM</div><h2>Yzitk<span>Up</span></h2><p>Коллекционируй. Собирай. Улучшай.</p></div><div class="yu-wallet"><small>ТВОЙ БАЛАНС</small><b>◈ '+fmt(state.balance)+' <i>YZC</i></b></div></header>'+
'<nav class="yu-tabs"><button data-tab="shop" class="'+(tab==='shop'?'active':'')+'">Магазин</button><button data-tab="inventory" class="'+(tab==='inventory'?'active':'')+'">Инвентарь</button><button data-tab="upgrade" class="'+(tab==='upgrade'?'active':'')+'">Апгрейд</button></nav>'+
'<div class="yu-bonus"><div><b>🎁 Ежедневный бонус</b><small>Забирай 100 YZC раз в 24 часа</small></div><button id="yuDaily" '+(!state.daily_available?'disabled':'')+'>'+(state.daily_available?'Забрать +100':'Уже получен')+'</button></div>'+
(tab==='shop'?'<section class="yu-section"><h3>Предметы коллекции</h3><div class="yu-grid">'+items.map(i=>card(i,false)).join('')+'</div><div class="yu-pack"><div class="yu-pack-icon">🎁</div><div><b>Стартовый набор</b><small>100 YZC · гарантированно содержит Синий кристалл 🔷</small></div><button id="yuPack">Открыть</button></div></section>':
tab==='inventory'?'<section class="yu-section"><h3>Твоя коллекция</h3>'+(inv.length?'<div class="yu-grid">'+inv.map(i=>card(i,true)).join('')+'</div>':'<div class="yu-empty">🎒<b>Инвентарь пока пуст</b><small>Загляни в магазин за первым предметом.</small></div>')+'</section>':
'<section class="yu-section"><h3>Мастерская апгрейдов</h3><p class="yu-help">Обменивай 2 одинаковых предмета на один предмет следующего уровня. Результат всегда известен заранее — без случайных исходов.</p><div class="yu-grid">'+inv.map(i=>card(i,true)).join('')+'</div>'+(inv.length?'':'<div class="yu-empty">Сначала собери предметы в магазине.</div>')+'</section>')+
'<div id="yuNotice" class="yu-notice"></div><footer class="yu-foot">YZC — отдельная виртуальная валюта YzitkUp. Не имеет денежной стоимости.</footer>';
body.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render();});
body.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>act('yzitkup_buy',{p_item:b.dataset.buy},'Предмет добавлен в инвентарь'));
body.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>act('yzitkup_upgrade',{p_item:b.dataset.up},'Апгрейд готов!'));
$('#yuDaily').onclick=()=>act('yzitkup_daily_bonus',{},'Начислено +100 YZC');
$('#yuPack').onclick=()=>act('yzitkup_open_pack',{},'Набор открыт: Синий кристалл 🔷');
}
async function act(fn,args,msg){if(busy)return;busy=true;try{await call(fn,args);await refresh();render();notice(msg);}catch(e){notice(err(e));}finally{busy=false;}}
async function open(){if(!ME||!sb)return;if(modal)modal.close();try{await refresh();}catch(e){if(typeof toast==='function')toast('YzitkUp: '+err(e),'red');return;}
tab='shop';modal=window.F2.modal('YzitkUp','<div id="yuBody"></div>',ov=>ov.classList.add('yu-overlay'));render();}
const BOT_ID='00000000-0000-4000-8000-00000000b006';
function isBotChat(){try{const c=CHATS.find(x=>x.id===CURRENT);return !!(c&&c.type==='direct'&&c.members.some(m=>m.id===BOT_ID));}catch(e){return false;}}
function injectBotCard(){
 if(!isBotChat())return;
 const host=$('#messages');if(!host||host.querySelector('.yu-bot-welcome'))return;
 const card=document.createElement('div');card.className='yu-bot-welcome';
 card.innerHTML='<div class="yu-bot-mark">💎</div><div class="yu-bot-copy"><b>YzitkUp</b><span>Твой виртуальный магазин предметов</span><small>YzCoins · коллекция · инвентарь · апгрейды</small></div><button type="button" class="yu-bot-launch" data-yu-launch>Открыть</button>';
 host.appendChild(card);host.scrollTop=host.scrollHeight;
}
document.addEventListener('click',e=>{if(e.target.closest('[data-yu-launch]')){e.preventDefault();open();}});
const _openChat=window.openChat;
if(typeof _openChat==='function')window.openChat=async function(id){const out=await _openChat.apply(this,arguments);setTimeout(injectBotCard,80);return out;};
async function ensureBot(){
 if(typeof ME==='undefined'||!ME||!sb||window.__yuBotReady)return;
 window.__yuBotReady=true;
 try{await sb.rpc('ensure_yzitkup_chat');await loadChats();renderChatList();if(isBotChat())injectBotCard();}
 catch(e){window.__yuBotReady=false;console.warn('YzitkUp bot init',e);}
}
window.YZITKUP_OPEN=open;
const boot=setInterval(()=>{if(typeof ME!=='undefined'&&ME&&typeof sb!=='undefined'&&typeof loadChats==='function'){clearInterval(boot);ensureBot();}},500);
})();