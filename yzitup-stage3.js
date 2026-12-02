(function(){
'use strict';
const root=document.getElementById('yzitupRoot');if(!root)return;
const pages={home:root.querySelector('#yuHomeContent'),profile:root.querySelector('#yuProfileContent'),upgrade:root.querySelector('#yuUpgradeContent'),inventory:root.querySelector('#yuInventoryContent'),market:root.querySelector('#yuMarketContent')};
const title=root.querySelector('#yuPageTitle'),desc=root.querySelector('#yuPageDesc');
const nav=[...root.querySelectorAll('[data-yu-page]')];
const catalog=root.querySelector('#yuCatalogGrid'),inventory=root.querySelector('#yuInventoryGrid');
const search=root.querySelector('#yuCatalogSearch'),sort=root.querySelector('#yuCatalogSort'),filterBox=root.querySelector('#yuCatalogFilters');
const source=root.querySelector('#yuUpgradeSource'),target=root.querySelector('#yuUpgradeTarget');
const chanceText=root.querySelector('#yuUpgradeChance'),chanceBar=root.querySelector('#yuUpgradeChanceBar'),resultBox=root.querySelector('#yuUpgradeResult'),go=root.querySelector('#yuUpgradeGo');
const rarityOrder={Обычный:1,Необычный:2,Редкий:3,Эпический:4,Легендарный:5};
const legacyItems=[
{id:'frame-aurora',name:'Рамка «Аврора»',category:'frames',label:'Рамка профиля',icon:'🌌',rarity:'Редкий',glow:'rgba(75,150,210,.32)'},
{id:'frame-crown',name:'Золотая корона',category:'frames',label:'Рамка профиля',icon:'👑',rarity:'Эпический',glow:'rgba(220,175,65,.35)'},
{id:'sticker-comet',name:'Комета',category:'stickers',label:'Стикер',icon:'☄️',rarity:'Необычный',glow:'rgba(80,170,220,.3)'},
{id:'sticker-ghost',name:'Призрачный кот',category:'stickers',label:'Стикер',icon:'👻',rarity:'Обычный',glow:'rgba(170,170,190,.25)'},
{id:'background-night',name:'Ночной город',category:'backgrounds',label:'Фон профиля',icon:'🌃',rarity:'Эпический',glow:'rgba(100,90,200,.3)'},
{id:'background-sunset',name:'Золотой закат',category:'backgrounds',label:'Фон профиля',icon:'🌅',rarity:'Редкий',glow:'rgba(220,130,55,.3)'},
{id:'title-veteran',name:'Ветеран YZITUP',category:'titles',label:'Титул',icon:'🏅',rarity:'Легендарный',glow:'rgba(220,175,65,.32)'},
{id:'emblem-star',name:'Звёздная эмблема',category:'emblems',label:'Эмблема',icon:'✦',rarity:'Необычный',glow:'rgba(195,155,75,.3)'},
{id:'frame-nebula',name:'Туманность',category:'frames',label:'Рамка профиля',icon:'🌠',rarity:'Легендарный',glow:'rgba(150,90,230,.38)'},
{id:'sticker-crystal',name:'Кристалл',category:'stickers',label:'Стикер',icon:'💎',rarity:'Редкий',glow:'rgba(80,190,220,.34)'},
{id:'background-zenith',name:'Зенит',category:'backgrounds',label:'Фон профиля',icon:'🌌',rarity:'Легендарный',glow:'rgba(100,90,220,.4)'},
{id:'emblem-flame',name:'Пылающая эмблема',category:'emblems',label:'Эмблема',icon:'🔥',rarity:'Эпический',glow:'rgba(230,90,45,.35)'}
];
const storeItems=[
{id:'skin-1',name:"Полярное сияние",category:'skins',label:'Фантазийный скин',icon:"🌌",rarity:"Обычный",price:350,store:true,glow:"rgba(100,160,220,.28)"},
{id:'skin-2',name:"Неоновый импульс",category:'skins',label:'Фантазийный скин',icon:"💠",rarity:"Необычный",price:900,store:true,glow:"rgba(80,200,150,.3)"},
{id:'skin-3',name:"Волна жара",category:'skins',label:'Фантазийный скин',icon:"🔥",rarity:"Редкий",price:1750,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-4',name:"Стекло пустоты",category:'skins',label:'Фантазийный скин',icon:"🪞",rarity:"Эпический",price:3100,store:true,glow:"rgba(160,110,230,.38)"},
{id:'skin-5',name:"Кибер-орхидея",category:'skins',label:'Фантазийный скин',icon:"🌺",rarity:"Легендарный",price:4600,store:true,glow:"rgba(230,180,70,.4)"},
{id:'skin-6',name:"Ледяной след",category:'skins',label:'Фантазийный скин',icon:"❄️",rarity:"Редкий",price:1700,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-7',name:"Солнечная вспышка",category:'skins',label:'Фантазийный скин',icon:"☀️",rarity:"Эпический",price:3050,store:true,glow:"rgba(160,110,230,.38)"},
{id:'skin-8',name:"Глубокий океан",category:'skins',label:'Фантазийный скин',icon:"🌊",rarity:"Необычный",price:1000,store:true,glow:"rgba(80,200,150,.3)"},
{id:'skin-9',name:"Токсичная мята",category:'skins',label:'Фантазийный скин',icon:"🍃",rarity:"Редкий",price:1650,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-10',name:"Королевский бархат",category:'skins',label:'Фантазийный скин',icon:"👑",rarity:"Легендарный",price:4650,store:true,glow:"rgba(230,180,70,.4)"},
{id:'skin-11',name:"Пиксельный шторм",category:'skins',label:'Фантазийный скин',icon:"⚡",rarity:"Необычный",price:950,store:true,glow:"rgba(80,200,150,.3)"},
{id:'skin-12',name:"Рубиновая пыль",category:'skins',label:'Фантазийный скин',icon:"♦️",rarity:"Редкий",price:1800,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-13',name:"Золотой час",category:'skins',label:'Фантазийный скин',icon:"🌅",rarity:"Эпический",price:2950,store:true,glow:"rgba(160,110,230,.38)"},
{id:'skin-14',name:"Лунный свет",category:'skins',label:'Фантазийный скин',icon:"🌙",rarity:"Необычный",price:900,store:true,glow:"rgba(80,200,150,.3)"},
{id:'skin-15',name:"Сон сакуры",category:'skins',label:'Фантазийный скин',icon:"🌸",rarity:"Редкий",price:1750,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-16',name:"Кобальтовое ядро",category:'skins',label:'Фантазийный скин',icon:"🔷",rarity:"Эпический",price:3100,store:true,glow:"rgba(160,110,230,.38)"},
{id:'skin-17',name:"Лавовый разлом",category:'skins',label:'Фантазийный скин',icon:"🌋",rarity:"Легендарный",price:4600,store:true,glow:"rgba(230,180,70,.4)"},
{id:'skin-18',name:"Мятный кристалл",category:'skins',label:'Фантазийный скин',icon:"🧊",rarity:"Обычный",price:400,store:true,glow:"rgba(100,160,220,.28)"},
{id:'skin-19',name:"Грозовая туча",category:'skins',label:'Фантазийный скин',icon:"🌩️",rarity:"Редкий",price:1750,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-20',name:"Голографическая сетка",category:'skins',label:'Фантазийный скин',icon:"🔳",rarity:"Эпический",price:3100,store:true,glow:"rgba(160,110,230,.38)"},
{id:'skin-21',name:"Конфетный взрыв",category:'skins',label:'Фантазийный скин',icon:"🍬",rarity:"Обычный",price:350,store:true,glow:"rgba(100,160,220,.28)"},
{id:'skin-22',name:"Ночная трасса",category:'skins',label:'Фантазийный скин',icon:"🚦",rarity:"Необычный",price:900,store:true,glow:"rgba(80,200,150,.3)"},
{id:'skin-23',name:"Кристальный дождь",category:'skins',label:'Фантазийный скин',icon:"💎",rarity:"Легендарный",price:4700,store:true,glow:"rgba(230,180,70,.4)"},
{id:'skin-24',name:"Дикая лоза",category:'skins',label:'Фантазийный скин',icon:"🌿",rarity:"Обычный",price:500,store:true,glow:"rgba(100,160,220,.28)"},
{id:'skin-25',name:"Розовый шум",category:'skins',label:'Фантазийный скин',icon:"📡",rarity:"Редкий",price:1650,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-26',name:"Арктическое зеркало",category:'skins',label:'Фантазийный скин',icon:"🧿",rarity:"Эпический",price:3000,store:true,glow:"rgba(160,110,230,.38)"},
{id:'skin-27',name:"Медный рассвет",category:'skins',label:'Фантазийный скин',icon:"🟠",rarity:"Необычный",price:950,store:true,glow:"rgba(80,200,150,.3)"},
{id:'skin-28',name:"Чертёж будущего",category:'skins',label:'Фантазийный скин',icon:"📘",rarity:"Обычный",price:500,store:true,glow:"rgba(100,160,220,.28)"},
{id:'skin-29',name:"Чёрная комета",category:'skins',label:'Фантазийный скин',icon:"☄️",rarity:"Легендарный",price:4600,store:true,glow:"rgba(230,180,70,.4)"},
{id:'skin-30',name:"Электролайм",category:'skins',label:'Фантазийный скин',icon:"🍋",rarity:"Редкий",price:1700,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-31',name:"Опаловый перелив",category:'skins',label:'Фантазийный скин',icon:"🫧",rarity:"Эпический",price:3050,store:true,glow:"rgba(160,110,230,.38)"},
{id:'skin-32',name:"Пустынная роза",category:'skins',label:'Фантазийный скин',icon:"🏜️",rarity:"Необычный",price:1000,store:true,glow:"rgba(80,200,150,.3)"},
{id:'skin-33',name:"Ледник",category:'skins',label:'Фантазийный скин',icon:"🏔️",rarity:"Редкий",price:1650,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-34',name:"Призма",category:'skins',label:'Фантазийный скин',icon:"🔮",rarity:"Легендарный",price:4650,store:true,glow:"rgba(230,180,70,.4)"},
{id:'skin-35',name:"Карбоновый узор",category:'skins',label:'Фантазийный скин',icon:"⬛",rarity:"Обычный",price:450,store:true,glow:"rgba(100,160,220,.28)"},
{id:'skin-36',name:"Светлячок",category:'skins',label:'Фантазийный скин',icon:"✨",rarity:"Необычный",price:1000,store:true,glow:"rgba(80,200,150,.3)"},
{id:'skin-37',name:"Красная линия",category:'skins',label:'Фантазийный скин',icon:"〰️",rarity:"Редкий",price:1650,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-38',name:"Небесный храм",category:'skins',label:'Фантазийный скин',icon:"⛩️",rarity:"Эпический",price:3000,store:true,glow:"rgba(160,110,230,.38)"},
{id:'skin-39',name:"Магмовое стекло",category:'skins',label:'Фантазийный скин',icon:"🧡",rarity:"Легендарный",price:4700,store:true,glow:"rgba(230,180,70,.4)"},
{id:'skin-40',name:"Лавандовый туман",category:'skins',label:'Фантазийный скин',icon:"🪻",rarity:"Обычный",price:500,store:true,glow:"rgba(100,160,220,.28)"},
{id:'skin-41',name:"Изумрудный код",category:'skins',label:'Фантазийный скин',icon:"🟢",rarity:"Эпический",price:2950,store:true,glow:"rgba(160,110,230,.38)"},
{id:'skin-42',name:"Кузница звёзд",category:'skins',label:'Фантазийный скин',icon:"🌟",rarity:"Легендарный",price:4650,store:true,glow:"rgba(230,180,70,.4)"},
{id:'skin-43',name:"Радужный градиент",category:'skins',label:'Фантазийный скин',icon:"🌈",rarity:"Редкий",price:1750,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-44',name:"Песчаная буря",category:'skins',label:'Фантазийный скин',icon:"🌪️",rarity:"Необычный",price:1000,store:true,glow:"rgba(80,200,150,.3)"},
{id:'skin-45',name:"Ультрафиолет",category:'skins',label:'Фантазийный скин',icon:"🟣",rarity:"Эпический",price:2950,store:true,glow:"rgba(160,110,230,.38)"},
{id:'skin-46',name:"Серебряная нить",category:'skins',label:'Фантазийный скин',icon:"🪡",rarity:"Обычный",price:400,store:true,glow:"rgba(100,160,220,.28)"},
{id:'skin-47',name:"Цветок фантома",category:'skins',label:'Фантазийный скин',icon:"🪷",rarity:"Легендарный",price:4700,store:true,glow:"rgba(230,180,70,.4)"},
{id:'skin-48',name:"Синий час",category:'skins',label:'Фантазийный скин',icon:"🌌",rarity:"Редкий",price:1800,store:true,glow:"rgba(90,180,240,.34)"},
{id:'skin-49',name:"Звёздный каскад",category:'skins',label:'Фантазийный скин',icon:"🌠",rarity:"Легендарный",price:4600,store:true,glow:"rgba(230,180,70,.4)"}
];
const items=[...legacyItems,...storeItems];
const storageKey='yzitup_virtual_collection_v1';
const walletKey='yzitup_shop_coins_v1';
let coins=(()=>{try{const n=localStorage.getItem(walletKey);return n===null?10000:Math.max(0,Number(n)||0)}catch(e){return 10000}})();
function saveCoins(){try{localStorage.setItem(walletKey,String(coins))}catch(e){}}
function renderWallet(){const el=root.querySelector('#yuShopBalance');if(el)el.textContent=coins.toLocaleString('ru-RU')+' YZ';}
function load(){try{const a=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(a)?[...new Set(a)].filter(id=>items.some(x=>x.id===id)):[]}catch(e){return[]}}
let owned=load(),activeFilter='all',mult=2;
function save(){try{localStorage.setItem(storageKey,JSON.stringify(owned))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function card(item,inCollection){const color={'Обычный':'#a7a7a7','Необычный':'#69b58a','Редкий':'#66a8df','Эпический':'#b28ae6','Легендарный':'#e5bd68'}[item.rarity];return '<article class="yu-item-card"><div class="yu-item-art" style="--item-glow:'+item.glow+';--rarity-color:'+color+'"><span class="yu-item-rarity">'+item.rarity+'</span><span class="yu-item-symbol">'+item.icon+'</span></div><div class="yu-item-body"><div class="yu-item-name">'+esc(item.name)+'</div><div class="yu-item-category">'+item.label+'</div>'+(item.store?'<div class="yu-item-price">◆ '+item.price.toLocaleString('ru-RU')+' YZ</div>':'')+'<button class="yu-item-btn" type="button" data-yu-item="'+item.id+'" '+(inCollection?'disabled':'')+'>'+(inCollection?'✓ В коллекции':(item.store?'Купить':'Добавить в коллекцию'))+'</button></div></article>'}

function updateCount(){const n=owned.length;const c=root.querySelector('#yuInventoryCount'),d=root.querySelector('#yuDashboardItemCount');if(c)c.textContent=n;if(d)d.textContent=n}
function renderCatalog(){if(!catalog)return;const q=(search?.value||'').trim().toLocaleLowerCase('ru');let list=storeItems.filter(x=>(activeFilter==='all'||x.category===activeFilter)&&(x.name+' '+x.label+' '+x.rarity).toLocaleLowerCase('ru').includes(q));if(sort?.value==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'ru'));else if(sort?.value==='rarity')list.sort((a,b)=>rarityOrder[b.rarity]-rarityOrder[a.rarity]);catalog.innerHTML=list.map(x=>card(x,owned.includes(x.id))).join('');const meta=root.querySelector('#yuCatalogResults');if(meta)meta.textContent=list.length+' из 49 скинов';const empty=root.querySelector('#yuCatalogEmpty');if(empty)empty.hidden=!!list.length}
function renderInventory(){if(!inventory)return;const list=items.filter(x=>owned.includes(x.id));inventory.innerHTML=list.map(x=>card(x,true)).join('');const empty=root.querySelector('#yuInventoryEmpty');if(empty)empty.hidden=!!list.length;updateCount();renderUpgradeOptions()}
function renderUpgradeOptions(){if(!source||!target)return;const prev=source.value;const list=items.filter(x=>owned.includes(x.id));source.innerHTML=list.length?list.map(x=>'<option value="'+x.id+'">'+esc(x.name)+' · '+x.rarity+'</option>').join(''):'<option value="">Нет предметов в коллекции</option>';if(list.some(x=>x.id===prev))source.value=prev;const targets=items.filter(x=>!owned.includes(x.id));target.innerHTML=targets.map(x=>'<option value="'+x.id+'">'+esc(x.name)+' · '+x.rarity+'</option>').join('');if(!targets.length)target.innerHTML='<option value="">Все предметы уже собраны</option>';if(go)go.disabled=!list.length||!targets.length}
function setMultiplier(n){mult=n;const p=({2:50,3:33,5:20})[n];root.querySelectorAll('[data-mult]').forEach(b=>b.classList.toggle('active',Number(b.dataset.mult)===n));if(chanceText)chanceText.textContent=p+'%';if(chanceBar)chanceBar.style.width=p+'%'}
function show(key){const names={home:['Обзор','Твоя игровая площадка YZITUP.'],profile:['Профиль игрока','Твой игровой профиль и статистика аккаунта YZITK.'],upgrade:['Апгрейд','Пробуй улучшить коллекцию в бесплатном демо-режиме.'],inventory:['Инвентарь','Твоя виртуальная коллекция предметов.'],market:['Магазин','49 оригинальных скинов с фиксированными ценами во внутренней валюте.']};Object.entries(pages).forEach(([k,el])=>{if(el)el.hidden=k!==key});const p=names[key]||names.home;if(title)title.textContent=p[0];if(desc)desc.textContent=p[1];nav.forEach(n=>{const on=n.dataset.yuPage===key;n.classList.toggle('active',on);n.setAttribute('aria-pressed',String(on))});if(key==='inventory')renderInventory();if(key==='market'){renderCatalog();renderWallet();}if(key==='upgrade'){renderUpgradeOptions();setMultiplier(mult)}if(key==='profile'&&window.YZITUPRenderProfile)window.YZITUPRenderProfile()}
nav.forEach(n=>n.addEventListener('click',()=>show(n.dataset.yuPage)));
root.querySelectorAll('[data-yu-action]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.yuAction)));
catalog?.addEventListener('click',e=>{const b=e.target.closest('[data-yu-item]');if(!b)return;const item=storeItems.find(x=>x.id===b.dataset.yuItem);if(!item||owned.includes(item.id))return;if(coins<item.price){if(resultBox)resultBox.textContent='Недостаточно виртуальных монет.';return}coins-=item.price;owned.push(item.id);save();saveCoins();renderWallet();renderCatalog();renderInventory()});
inventory?.addEventListener('click',e=>{const b=e.target.closest('[data-yu-item]');if(!b)return;const id=b.dataset.yuItem;owned=owned.filter(x=>x!==id);save();renderInventory();renderCatalog()});
search?.addEventListener('input',renderCatalog);sort?.addEventListener('change',renderCatalog);
filterBox?.addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;activeFilter=b.dataset.filter;filterBox.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));renderCatalog()});
root.querySelectorAll('[data-mult]').forEach(b=>b.addEventListener('click',()=>setMultiplier(Number(b.dataset.mult))));
/* Animated virtual-item roulette. */
const rouletteStyle=document.createElement('style');
rouletteStyle.textContent=`
#yuRoulette{margin:14px 0;padding:14px;border:1px solid #3c382d;border-radius:14px;background:#141518;overflow:hidden}
#yuRoulette .yr-label{display:flex;justify-content:space-between;gap:8px;color:#aaa;font-size:10px;margin-bottom:10px}
#yuRoulette .yr-window{height:54px;position:relative;overflow:hidden;border-radius:10px;border:1px solid #39352c;background:#0b0d0e}
#yuRoulette .yr-track{height:100%;display:flex;width:max-content;will-change:transform}
#yuRoulette .yr-zone{height:100%;width:76px;flex:none;display:grid;place-items:center;font:900 10px Manrope,sans-serif;color:white}
#yuRoulette .yr-zone.green{background:linear-gradient(135deg,#147a45,#21b66b)}
#yuRoulette .yr-zone.red{background:linear-gradient(135deg,#8c252c,#d84750)}
#yuRoulette .yr-pointer{position:absolute;z-index:2;left:50%;top:0;bottom:0;width:3px;background:#ffe6a0;box-shadow:0 0 12px #ffe6a0;transform:translateX(-50%)}
#yuRoulette .yr-track{transition:transform 4.2s cubic-bezier(.08,.72,.08,1)}
`;
document.head.appendChild(rouletteStyle);
let roulette=root.querySelector('#yuRoulette');
if(!roulette&&resultBox){roulette=document.createElement('section');roulette.id='yuRoulette';roulette.innerHTML='<div class="yr-label"><b>РУЛЕТКА</b><span>Зелёная — выигрыш · Красная — проигрыш</span></div><div class="yr-window"><div class="yr-pointer"></div><div class="yr-track"></div></div>';resultBox.parentNode.insertBefore(roulette,resultBox)}
function buildRoulette(won){
 const track=roulette?.querySelector('.yr-track'),win=roulette?.querySelector('.yr-window');if(!track||!win)return;
 track.style.transition='none';track.style.transform='translateX(0)';
 const zones=[];for(let i=0;i<38;i++)zones.push(i===34?won:(i%5===0));
 track.innerHTML=zones.map(g=>'<div class="yr-zone '+(g?'green':'red')+'">'+(g?'ВЫИГРЫШ':'МИМО')+'</div>').join('');
 const center=win.clientWidth/2;
 requestAnimationFrame(()=>requestAnimationFrame(()=>{track.style.transition='transform 4.2s cubic-bezier(.08,.72,.08,1)';track.style.transform='translateX('+(center-(34*76+38))+'px)'}));
}
go?.addEventListener('click',()=>{
 const from=items.find(x=>x.id===source.value),to=items.find(x=>x.id===target.value);
 if(!from||!to||!owned.includes(from.id)||owned.includes(to.id)){if(resultBox)resultBox.textContent='Выбери предмет из коллекции и новую цель.';return}
 go.disabled=true;const won=Math.random()<1/mult;
 if(resultBox)resultBox.textContent='Рулетка запущена…';buildRoulette(won);
 window.setTimeout(()=>{
   owned=owned.filter(id=>id!==from.id);
   if(won){owned.push(to.id);if(resultBox)resultBox.innerHTML='<strong class="yu-result-win">ПОБЕДА — ЗЕЛЁНАЯ ЗОНА!</strong> Получен предмет: '+esc(to.name)+'.'}
   else if(resultBox)resultBox.innerHTML='<strong class="yu-result-neutral">ПРОИГРЫШ — КРАСНАЯ ЗОНА</strong> Предмет '+esc(from.name)+' потерян. Целевой предмет не получен.';
   save();renderInventory();renderCatalog();renderUpgradeOptions();
 },4300);
});

renderWallet();setMultiplier(2);renderInventory();renderCatalog();show('home');
})();