(function(){
  'use strict';
  const root=document.getElementById('yzitupRoot');
  if(!root)return;
  const pages={
    inventory:root.querySelector('#yuInventoryContent'),
    market:root.querySelector('#yuMarketContent'),
    home:root.querySelector('#yuHomeContent'),
    profile:root.querySelector('#yuProfileContent')
  };
  const title=root.querySelector('#yuPageTitle');
  const desc=root.querySelector('#yuPageDesc');
  const nav=[...root.querySelectorAll('[data-yu-page]')];
  const catalog=root.querySelector('#yuCatalogGrid');
  const inventory=root.querySelector('#yuInventoryGrid');
  const search=root.querySelector('#yuCatalogSearch');
  const sort=root.querySelector('#yuCatalogSort');
  const filterBox=root.querySelector('#yuCatalogFilters');
  const rarityOrder={Обычный:1,Необычный:2,Редкий:3,Эпический:4,Легендарный:5};
  const items=[
    {id:'frame-aurora',name:'Рамка «Аврора»',category:'frames',label:'Рамка профиля',icon:'🌌',rarity:'Редкий',glow:'rgba(75,150,210,.32)'},
    {id:'frame-crown',name:'Золотая корона',category:'frames',label:'Рамка профиля',icon:'👑',rarity:'Эпический',glow:'rgba(220,175,65,.35)'},
    {id:'sticker-comet',name:'Комета',category:'stickers',label:'Стикер',icon:'☄️',rarity:'Необычный',glow:'rgba(80,170,220,.3)'},
    {id:'sticker-ghost',name:'Призрачный кот',category:'stickers',label:'Стикер',icon:'👻',rarity:'Обычный',glow:'rgba(170,170,190,.25)'},
    {id:'background-night',name:'Ночной город',category:'backgrounds',label:'Фон профиля',icon:'🌃',rarity:'Эпический',glow:'rgba(100,90,200,.3)'},
    {id:'background-sunset',name:'Золотой закат',category:'backgrounds',label:'Фон профиля',icon:'🌅',rarity:'Редкий',glow:'rgba(220,130,55,.3)'},
    {id:'title-veteran',name:'Ветеран YZITUP',category:'titles',label:'Титул',icon:'🏅',rarity:'Легендарный',glow:'rgba(220,175,65,.32)'},
    {id:'emblem-star',name:'Звёздная эмблема',category:'emblems',label:'Эмблема',icon:'✦',rarity:'Необычный',glow:'rgba(195,155,75,.3)'}
  ];
  const key='yzitup_virtual_collection_v1';
  function load(){
    try{const a=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(a)?a.filter(id=>items.some(x=>x.id===id)):[];}
    catch(e){return [];}
  }
  let owned=load(),activeFilter='all';
  function save(){try{localStorage.setItem(key,JSON.stringify(owned));}catch(e){}}
  function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function card(item,inCollection){
    const color={'Обычный':'#a7a7a7','Необычный':'#69b58a','Редкий':'#66a8df','Эпический':'#b28ae6','Легендарный':'#e5bd68'}[item.rarity];
    return '<article class="yu-item-card"><div class="yu-item-art" style="--item-glow:'+item.glow+';--rarity-color:'+color+'"><span class="yu-item-rarity">'+item.rarity+'</span><span class="yu-item-symbol">'+item.icon+'</span></div><div class="yu-item-body"><div class="yu-item-name">'+esc(item.name)+'</div><div class="yu-item-category">'+item.label+'</div><button class="yu-item-btn" type="button" data-yu-item="'+item.id+'" '+(inCollection?'disabled':'')+'>'+(inCollection?'✓ В коллекции':'Добавить в коллекцию')+'</button></div></article>';
  }
  function updateCount(){
    const n=owned.length;
    const c=root.querySelector('#yuInventoryCount');if(c)c.textContent=n;
    const d=root.querySelector('#yuDashboardItemCount');if(d)d.textContent=n;
    const stat=root.querySelector('#yuHomeContent .yu-stats .yu-card:nth-child(3) .yu-stat-foot');if(stat)stat.textContent='Предметы в коллекции';
  }
  function renderCatalog(){
    if(!catalog)return;
    const q=(search?.value||'').trim().toLocaleLowerCase('ru');
    let list=items.filter(x=>(activeFilter==='all'||x.category===activeFilter)&&(x.name+' '+x.label+' '+x.rarity).toLocaleLowerCase('ru').includes(q));
    if(sort?.value==='name')list.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
    else if(sort?.value==='rarity')list.sort((a,b)=>(rarityOrder[b.rarity]||0)-(rarityOrder[a.rarity]||0));
    catalog.innerHTML=list.map(x=>card(x,owned.includes(x.id))).join('');
    const meta=root.querySelector('#yuCatalogResults');if(meta)meta.textContent=list.length+' предметов';
    const empty=root.querySelector('#yuCatalogEmpty');if(empty)empty.hidden=list.length!==0;
  }
  function renderInventory(){
    if(!inventory)return;
    const list=items.filter(x=>owned.includes(x.id));
    inventory.innerHTML=list.map(x=>card(x,true)).join('');
    const empty=root.querySelector('#yuInventoryEmpty');if(empty)empty.hidden=list.length!==0;
    updateCount();
  }
  function show(key){
    Object.entries(pages).forEach(([name,el])=>{if(el)el.hidden=name!==key;});
    nav.forEach(n=>{const on=n.dataset.yuPage===key;n.classList.toggle('active',on);n.setAttribute('aria-pressed',String(on));});
    if(key==='inventory'){title.textContent='Инвентарь';desc.textContent='Твоя виртуальная коллекция предметов.';renderInventory();}
    if(key==='market'){title.textContent='Каталог';desc.textContent='Выбирай декоративные предметы для своей коллекции.';renderCatalog();}
  }
  nav.forEach(n=>n.addEventListener('click',()=>{if(n.dataset.yuPage==='inventory'||n.dataset.yuPage==='market')show(n.dataset.yuPage);else if(pages[n.dataset.yuPage])show(n.dataset.yuPage);}));
  root.querySelectorAll('[data-yu-action]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.yuAction;if(k==='inventory'||k==='market')show(k);}));
  catalog?.addEventListener('click',e=>{
    const b=e.target.closest('[data-yu-item]');if(!b)return;
    const id=b.dataset.yuItem;if(!items.some(x=>x.id===id)||owned.includes(id))return;
    owned.push(id);save();renderCatalog();renderInventory();
  });
  inventory?.addEventListener('click',e=>{
    const b=e.target.closest('[data-yu-item]');if(!b)return;
    const id=b.dataset.yuItem;owned=owned.filter(x=>x!==id);save();renderInventory();renderCatalog();
  });
  search?.addEventListener('input',renderCatalog);
  sort?.addEventListener('change',renderCatalog);
  filterBox?.addEventListener('click',e=>{
    const b=e.target.closest('[data-filter]');if(!b)return;
    activeFilter=b.dataset.filter;
    filterBox.querySelectorAll('[data-filter]').forEach(x=>x.classList.toggle('active',x===b));
    renderCatalog();
  });
  renderInventory();renderCatalog();
})();