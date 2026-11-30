/* YZITK Premium style, chat theme and notification perks */
(function(){
 'use strict';
 const $=(s,r=document)=>r.querySelector(s), esc=s=>String(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const db=()=>{try{return window.sb||sb}catch(e){return window.sb||null}};
 const user=()=>{try{return window.ME||ME}catch(e){return window.ME||null}};
 let premiumOn=false; let prefs={premium_frame:null,premium_cover:null,premium_status:null,premium_chat_theme:'femboy',premium_sound:null};
 const options={
  premium_frame:[['gold','Золото'],['nebula','Туманность'],['emerald','Изумруд'],['fire','Огонь']],
  premium_cover:[['sunset','Закат'],['aurora','Северное сияние'],['midnight','Полночь'],['mint','Мята']],
  premium_status:[['crown','👑 Корона'],['spark','✨ Искры'],['comet','☄️ Комета'],['ghost','👻 Призрак'],['dragon','🐉 Дракон']],
  premium_chat_theme:[['classic','Классическая'],['gold','Золотая'],['forest','Лесная'],['midnight','Полночь'],['ocean','Океан'],['femboy','Femboy pastel'],['femboy_night','Femboy night'],['femboy_lavender','Лавандовая'],['femboy_sky','Небесная']],
  premium_sound:[['soft','Мягкий'],['chime','Колокольчик'],['pulse','Пульс'],['off','Без звука']]
 };
 function css(){
  if($('#yzPremiumStyleCss'))return;
  const st=document.createElement('style');st.id='yzPremiumStyleCss';st.textContent=`
   .yzp-style-sheet{position:fixed;inset:0;z-index:100510;background:#000b;display:flex;align-items:flex-end;justify-content:center;padding:12px}
   .yzp-style-card{width:min(100%,520px);max-height:88vh;overflow:auto;background:#111913;color:#f5f4ec;border:1px solid #b99548;border-radius:22px;padding:18px}
   .yzp-style-card h3{margin:0 0 6px}.yzp-style-card p{color:#aab4aa;font-size:13px;margin:0 0 14px}
   .yzp-style-row{padding:10px 0;border-top:1px solid #ffffff16}.yzp-style-row b{display:block;margin-bottom:8px}
   .yzp-style-options{display:flex;flex-wrap:wrap;gap:7px}.yzp-style-options button{background:#1d2b21;color:#eee;border:1px solid #344537;border-radius:12px;padding:9px 11px}
   .yzp-style-options button.on{border-color:#e5c05e;background:#3a3019;color:#ffe7a4}
   .yzp-style-actions{display:flex;gap:8px;margin-top:14px}.yzp-style-actions button{flex:1;padding:13px;border:0;border-radius:13px;background:#d9b451;color:#1b170d;font-weight:800}
   .yzp-style-actions .cancel{background:#29362d;color:#eee}
   .yzp-profile-cover{height:82px;border-radius:14px;margin:0 0 10px;background:linear-gradient(120deg,#6d3f25,#e3a65b)}
   .yzp-frame-gold .pf-ava{outline:3px solid #e4bf5d;outline-offset:3px}.yzp-frame-nebula .pf-ava{outline:3px solid #9276db;outline-offset:3px}.yzp-frame-emerald .pf-ava{outline:3px solid #49c89a;outline-offset:3px}.yzp-frame-fire .pf-ava{outline:3px solid #ff754d;outline-offset:3px}
   body[data-yz-premium-theme="gold"]{--accent:#d9b451}body[data-yz-premium-theme="forest"]{--accent:#55b98a}body[data-yz-premium-theme="midnight"]{--accent:#9b8bea}body[data-yz-premium-theme="ocean"]{--accent:#55aee8}
   .yzp-premium-reaction{display:inline-flex;animation:yzpReaction .85s ease-in-out infinite alternate;transform-origin:center}
   @keyframes yzpReaction{from{transform:translateY(0) scale(1)}to{transform:translateY(-3px) scale(1.13)}}
  `;document.head.appendChild(st);
 }
 async function refresh(){
  const u=user(),s=db();if(!u||!s)return;
  const [r,sub]=await Promise.all([
   s.from('profiles').select('premium_frame,premium_cover,premium_status,premium_chat_theme,premium_sound').eq('id',u.id).maybeSingle(),
   s.from('premium_subscriptions').select('status,expires_at').eq('user_id',u.id).maybeSingle()
  ]);
  premiumOn=!sub.error&&!!(sub.data&&sub.data.status==='active'&&sub.data.expires_at&&new Date(sub.data.expires_at)>new Date());
  if(!premiumOn){document.body.removeAttribute('data-yz-premium-theme');return;}
  if(!r.error&&r.data){prefs=Object.assign(prefs,r.data);if(!prefs.premium_chat_theme)prefs.premium_chat_theme='femboy';apply();}
 }
 function apply(){
  css();if(!premiumOn){document.body.removeAttribute('data-yz-premium-theme');return;}document.body.dataset.yzPremiumTheme=prefs.premium_chat_theme||'femboy';
  const ov=$('#profileOverlay'),modal=ov?.querySelector('.modal');if(!modal)return;
  ['gold','nebula','emerald','fire'].forEach(x=>modal.classList.remove('yzp-frame-'+x));
  if(prefs.premium_frame)modal.classList.add('yzp-frame-'+prefs.premium_frame);
  let cover=$('.yzp-profile-cover',modal);
  if(prefs.premium_cover){
   if(!cover){cover=document.createElement('div');cover.className='yzp-profile-cover';const av=$('.pf-ava',modal);av?.before(cover);}
   const gradients={sunset:'linear-gradient(120deg,#532c52,#e78c54)',aurora:'linear-gradient(120deg,#245b61,#8b70c9,#7dc9a3)',midnight:'linear-gradient(120deg,#10172d,#344a77)',mint:'linear-gradient(120deg,#164b40,#8bc7a2)'};
   cover.style.background=gradients[prefs.premium_cover];
  }else if(cover)cover.remove();
  const name=$('.pf-name',modal);if(name&&prefs.premium_status){let badge=$('.yzp-style-status',name);if(!badge){badge=document.createElement('span');badge.className='yzp-style-status';name.appendChild(badge);}badge.textContent=' '+({crown:'👑',spark:'✨',comet:'☄️',ghost:'👻',dragon:'🐉'}[prefs.premium_status]||'');}
 }
 function playSound(kind){
  if(!kind||kind==='off')return;
  try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.type='sine';o.frequency.value=kind==='chime'?880:kind==='pulse'?520:660;g.gain.setValueAtTime(.0001,c.currentTime);g.gain.exponentialRampToValueAtTime(.08,c.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.28);o.start();o.stop(c.currentTime+.3);o.onended=()=>c.close();}catch(e){}
 }
 async function save(){
  const r=await db().rpc('set_my_premium_style',{
   p_frame:prefs.premium_frame,p_cover:prefs.premium_cover,p_status:prefs.premium_status,
   p_chat_theme:prefs.premium_chat_theme,p_sound:prefs.premium_sound
  });
  if(r.error||!r.data?.ok)throw new Error(r.error?.message||r.data?.error||'Не удалось сохранить');
  apply();
 }
 async function premiumActive(){
  const u=user(),s=db();if(!u||!s)return false;
  const r=await s.from('premium_subscriptions').select('status,expires_at').eq('user_id',u.id).maybeSingle();
  premiumOn=!r.error&&r.data?.status==='active'&&r.data?.expires_at&&new Date(r.data.expires_at)>new Date();
  return premiumOn;
 }
 async function openSettings(){
  if(!await premiumActive()){toast('Для настроек нужна активная подписка ULTRA YZITK','red');return;}
  await refresh();
  css();const old=$('#yzpStyleSheet');if(old)old.remove();
  const o=document.createElement('div');o.id='yzpStyleSheet';o.className='yzp-style-sheet';
  const keys=Object.keys(options);
  const rows=keys.map(k=>'<div class="yzp-style-row"><b>'+({premium_frame:'Рамка аватара',premium_cover:'Обложка профиля',premium_status:'Статус возле имени',premium_chat_theme:'Тема приложения',premium_sound:'Звук уведомлений'}[k])+'</b><div class="yzp-style-options">'+options[k].map(([v,l])=>'<button type="button" data-key="'+k+'" data-value="'+v+'" class="'+(prefs[k]===v?'on':'')+'">'+esc(l)+'</button>').join('')+'</div></div>').join('');
  o.innerHTML='<section class="yzp-style-card"><h3>✦ Оформление ULTRA YZITK</h3><p>Настрой внешний вид профиля, тему и звук уведомлений.</p>'+rows+'<div class="yzp-style-actions"><button type="button" class="cancel" data-close>Закрыть</button><button type="button" data-save>Сохранить</button></div></section>';
  o.addEventListener('click',async e=>{
   if(e.target===o||e.target.closest('[data-close]')){o.remove();return;}
   const b=e.target.closest('[data-key]');if(b){const k=b.dataset.key;prefs[k]=b.dataset.value;o.querySelectorAll('[data-key="'+k+'"]').forEach(x=>x.classList.toggle('on',x===b));if(k==='premium_sound')playSound(prefs[k]);return;}
   if(e.target.closest('[data-save]')){const btn=e.target.closest('[data-save]');btn.disabled=true;btn.textContent='Сохраняем…';try{await save();o.remove();toast('Настройки ULTRA YZITK сохранены');}catch(err){btn.disabled=false;btn.textContent='Сохранить';toast(err.message,'red');}}
  });
  document.body.appendChild(o);
 }
 function toast(m,k){try{if(typeof window.toast==='function')window.toast(m,k||'');else if(typeof window.say==='function')window.say(m,k||'');}catch(e){}}
 function attachButton(){
  const modal=$('#profileOverlay .modal');if(!modal||$('#yzpProfileStyleBtn',modal))return;
  const btn=document.createElement('button');btn.id='yzpProfileStyleBtn';btn.type='button';btn.className='btn ghost';btn.style.cssText='width:100%;margin:8px 0;border:1px solid #c6a14d;border-radius:12px';btn.textContent='✦ Настроить ULTRA YZITK';btn.onclick=openSettings;
  const anchor=$('.pf-ava',modal);anchor?.after(btn);apply();
 }
 function install(){
  css();const original=window.openMyProfile;
  if(typeof original==='function'&&!original.__yzpPlusWrapped){const wrapped=function(){const r=original.apply(this,arguments);setTimeout(()=>{attachButton();apply();},100);return r;};wrapped.__yzpPlusWrapped=true;window.openMyProfile=wrapped;}
  const mo=new MutationObserver(()=>{attachButton();apply();});mo.observe(document.body,{childList:true,subtree:true});
  refresh().catch(()=>{});
 }
 window.YZITKPremiumPlus={openSettings,refresh,apply,playSound};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
})();