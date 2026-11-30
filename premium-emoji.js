/* ULTRA YZITK emoji badges */
(function(){
  'use strict';
  const $=(s,r=document)=>r.querySelector(s), esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const sbc=()=>{try{return window.sb||sb||null}catch(e){return window.sb||null}}, me=()=>{try{return window.ME||ME||null}catch(e){return window.ME||null}};
  let catalog=[], myEmoji=null, busy=false; const emojiByUser=Object.create(null);
  function toast(m,k){try{if(typeof window.toast==='function')window.toast(m,k||'');else if(typeof window.say==='function')window.say(m,k||'');}catch(e){}}
  function style(){
    if($('#yzPremiumEmojiStyle'))return;
    const s=document.createElement('style');s.id='yzPremiumEmojiStyle';s.textContent=`
      .yzp-name-emoji{display:inline-flex;align-items:center;justify-content:center;margin-left:5px;font-size:.92em;line-height:1;vertical-align:middle;filter:drop-shadow(0 0 5px rgba(255,205,90,.38))}
      .yzp-emoji-picker{position:fixed;inset:0;z-index:100500;background:rgba(0,0,0,.72);display:flex;align-items:flex-end;justify-content:center;padding:12px}
      .yzp-emoji-card{width:min(100%,520px);max-height:82vh;overflow:auto;background:#111713;border:1px solid rgba(226,190,92,.28);border-radius:24px;padding:18px;color:#f5f2e8;box-shadow:0 20px 70px #0009}
      .yzp-emoji-card h3{margin:0 0 6px;font-size:20px}.yzp-emoji-card p{margin:0 0 15px;color:#a8b1a9;font-size:13px}
      .yzp-emoji-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:9px}
      .yzp-emoji-choice{min-height:76px;border:1px solid #29362d;border-radius:15px;background:#18231b;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:28px}
      .yzp-emoji-choice small{font-size:11px;color:#aab5aa}.yzp-emoji-choice.on{border-color:#e4bd5c;background:#332b18;box-shadow:0 0 0 1px #e4bd5c55}
      .yzp-emoji-actions{display:flex;gap:9px;margin-top:14px}.yzp-emoji-actions button{flex:1;min-height:44px;border:0;border-radius:13px;background:#d9b451;color:#1b170d;font-weight:800}.yzp-emoji-actions .secondary{background:#26332a;color:#e8eee8}
      .yzp-emoji-open{width:100%;margin-top:12px}
    `;document.head.appendChild(s);
  }
  async function refresh(){
    const db=sbc(),u=me();if(!db||!u)return;
    const [c,all]=await Promise.all([
      db.from('premium_emoji_catalog').select('code,emoji,label,sort_order').eq('active',true).order('sort_order'),
      db.from('profiles').select('id,premium_emoji')
    ]);
    if(!c.error)catalog=c.data||[];
    if(!all.error){
      const maps=(()=>{try{return PROFILES}catch(e){return window.PROFILES}})();
      const users=(()=>{try{return USERS}catch(e){return window.USERS}})();
      (all.data||[]).forEach(row=>{
        emojiByUser[row.id]=row.premium_emoji||null;
        if(maps&&maps[row.id])maps[row.id].premium_emoji=row.premium_emoji;
        if(Array.isArray(users)){const x=users.find(v=>v.id===row.id);if(x)x.premium_emoji=row.premium_emoji;}
      });
      const own=(all.data||[]).find(row=>row.id===u.id);myEmoji=own?.premium_emoji||null;
    }
    decorate();
  }
  async function premiumActive(){
    const db=sbc(),u=me();if(!db||!u)return false;
    const r=await db.from('premium_subscriptions').select('status,expires_at').eq('user_id',u.id).maybeSingle();
    return !r.error&&r.data?.status==='active'&&r.data?.expires_at&&new Date(r.data.expires_at)>new Date();
  }
  function showSheet(){
    style();const old=$('#yzpEmojiPicker');if(old)old.remove();
    const o=document.createElement('div');o.id='yzpEmojiPicker';o.className='yzp-emoji-picker';
    const items=catalog.map(x=>'<button type="button" class="yzp-emoji-choice'+(myEmoji===x.code?' on':'')+'" data-code="'+esc(x.code)+'">'+x.emoji+'<small>'+esc(x.label)+'</small></button>').join('');
    o.innerHTML='<section class="yzp-emoji-card"><h3>ULTRA-эмодзи</h3><p>Выбери значок, который будет отображаться рядом с твоим ником. Видеть его смогут все.</p><div class="yzp-emoji-grid">'+items+'</div><div class="yzp-emoji-actions"><button type="button" class="secondary" data-clear>Убрать</button><button type="button" data-close>Готово</button></div></section>';
    o.addEventListener('click',async e=>{
      if(e.target===o||e.target.closest('[data-close]')){o.remove();return;}
      const clear=e.target.closest('[data-clear]'),choice=e.target.closest('[data-code]');if(!clear&&!choice)return;
      if(busy)return;busy=true;
      const code=clear?null:choice.dataset.code;
      const r=await sbc().rpc('set_my_premium_emoji',{p_code:code});
      busy=false;
      if(r.error||!r.data?.ok){toast(r.error?.message||r.data?.error||'Не удалось сохранить','red');return;}
      myEmoji=code;const u=me(),maps=(()=>{try{return PROFILES}catch(e){return window.PROFILES}})();if(maps&&maps[u.id])maps[u.id].premium_emoji=code;
      const users=(()=>{try{return USERS}catch(e){return window.USERS}})();if(Array.isArray(users)){const x=users.find(v=>v.id===u.id);if(x)x.premium_emoji=code;}
      o.remove();decorate();toast(code?'ULTRA-эмодзи установлено':'Эмодзи убрано');
    });
    document.body.appendChild(o);
  }
  async function openPicker(){
    if(!await premiumActive()){toast('Эта коллекция доступна только с активным ULTRA YZITK','red');return;}
    await refresh();showSheet();
  }
  function profileFor(uid){
    const map=(()=>{try{return PROFILES||{}}catch(e){return window.PROFILES||{}}})();if(map[uid])return Object.assign({},map[uid],{premium_emoji:map[uid].premium_emoji||emojiByUser[uid]||null});
    const list=(()=>{try{return USERS||[]}catch(e){return window.USERS||[]}})();const found=Array.isArray(list)?list.find(x=>x.id===uid):null;return found?Object.assign({},found,{premium_emoji:found.premium_emoji||emojiByUser[uid]||null}):(emojiByUser[uid]?{id:uid,premium_emoji:emojiByUser[uid]}:null);
  }
  function addBadge(el,emoji){
    if(!el)return;let b=el.querySelector(':scope > .yzp-name-emoji');
    if(!emoji){if(b)b.remove();return;}
    if(!b){b=document.createElement('span');b.className='yzp-name-emoji';const streak=el.querySelector(':scope > .yp');if(streak)el.insertBefore(b,streak);else el.appendChild(b);}
    if(b.textContent!==emoji)b.textContent=emoji;
  }
  function decorate(){
    const chats=(()=>{try{return CHATS||[]}catch(e){return window.CHATS||[]}})(),current=(()=>{try{return CURRENT}catch(e){return window.CURRENT}})();
    document.querySelectorAll('.chat-item[data-id]').forEach(item=>{
      const c=chats.find(x=>x.id===item.dataset.id);if(!c||c.type!=='direct')return;
      const peer=(c.members||[]).find(x=>x.id!==(me()?.id));const p=peer&&profileFor(peer.id);
      const n=item.querySelector('.ci-name');if(n)addBadge(n,p?.premium_emoji||null);
    });
    if(current){
      const c=chats.find(x=>x.id===current);const peer=c&&c.type==='direct'&&(c.members||[]).find(x=>x.id!==me()?.id);const p=peer&&profileFor(peer.id);
      const n=$('#headInfo .head-name')||$('#headInfo .ci-name')||$('#headInfo [data-name]');if(n)addBadge(n,p?.premium_emoji||null);
    }
    const mine=me();
    if(mine){addBadge($('#meName'),mine.premium_emoji||myEmoji||null);const ownProfile=$('#profileOverlay .pf-name, #profileOverlay .profile-name, #profileOverlay .pf-name b');if(ownProfile)addBadge(ownProfile,mine.premium_emoji||myEmoji||null);}
    document.querySelectorAll('.msg[data-sender] .m-name').forEach(el=>{const p=profileFor(el.closest('.msg')?.dataset.sender);addBadge(el,p?.premium_emoji||null);});
    const userName=$('#uName');if(userName?.dataset.uid){const p=profileFor(userName.dataset.uid);addBadge(userName,p?.premium_emoji||null);}
  }
  function attachProfileButton(){
    const ov=$('#profileOverlay'),modal=ov?.querySelector('.modal');if(!modal||$('#yzpMyEmojiBtn',modal))return;
    const btn=document.createElement('button');btn.id='yzpMyEmojiBtn';btn.type='button';btn.className='btn ghost';btn.style.cssText='width:100%;margin:10px 0;border:1px solid rgba(226,190,92,.35);border-radius:13px';
    btn.textContent='✦ ULTRA-эмодзи у ника';btn.onclick=openPicker;
    const anchor=modal.querySelector('.pf-ava')||modal.firstElementChild;anchor?.after(btn);
  }
  function install(){
    style();
    if(typeof window.openMyProfile==='function'&&!window.openMyProfile.__yzEmojiWrapped){
      const original=window.openMyProfile;
      const wrapped=function(){const r=original.apply(this,arguments);setTimeout(()=>{attachProfileButton();decorate();},80);return r;};
      wrapped.__yzEmojiWrapped=true;window.openMyProfile=wrapped;
    }
    const obs=new MutationObserver(()=>{attachProfileButton();decorate();});
    obs.observe(document.body,{childList:true,subtree:true});
    refresh().catch(()=>{});
    setInterval(()=>{if(document.visibilityState==='visible')refresh().catch(()=>{});},60000);
  }
  window.YZITKPremiumEmoji={openPicker,refresh,decorate};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();