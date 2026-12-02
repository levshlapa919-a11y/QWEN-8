/* YZITK Glass Profile Studio v2 */
(function(){
'use strict';
const TABLE='profile_customizations';
const DEFAULT={accent:'#a9c8ff',cover_url:'',theme:'ice',layout:'showcase',status:'',link_label:'',link_url:'',show_about:true,show_link:true,font:'manrope',effect:'glow',cover_motion:false,music_url:''};
const $=(s,r)=> (r||document).querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const me=()=>typeof ME!=='undefined'&&ME?ME:null;
const db=()=>typeof sb!=='undefined'&&sb?sb:null;
const say=(s,k)=>{try{if(typeof toast==='function')toast(s,k)}catch(e){}};
const url=s=>{try{const u=new URL(String(s||''));return /^https?:$/.test(u.protocol)?u.href:''}catch(e){return ''}};
const norm=x=>Object.assign({},DEFAULT,x&&typeof x==='object'?x:{});
let own=norm(),cache={},pending={},editor=null,lastUid='';
function bg(v){const u=url(v.cover_url);if(u)return 'linear-gradient(180deg,rgba(8,13,24,.08),rgba(8,13,24,.86)),url("'+u+'")';const themes={ice:'radial-gradient(ellipse at 82% 15%,rgba(169,200,255,.35),transparent 38%),linear-gradient(130deg,#263a58,#111a2b 62%,#252a40)',violet:'radial-gradient(ellipse at 82% 15%,rgba(202,160,255,.38),transparent 38%),linear-gradient(130deg,#493064,#20152f 62%,#171323)',smoke:'radial-gradient(ellipse at 82% 15%,rgba(205,216,232,.24),transparent 38%),linear-gradient(130deg,#3b4658,#1b2432 62%,#111722)'};return themes[v.theme]||themes.ice}
function load(uid){
 if(!uid)return Promise.resolve(norm());
 if(cache[uid])return Promise.resolve(cache[uid]);
 if(pending[uid])return pending[uid];
 const client=db();if(!client)return Promise.resolve(norm());
 pending[uid]=(async()=>{try{const r=await client.from(TABLE).select('customization').eq('user_id',uid).maybeSingle();if(r.error)throw r.error;cache[uid]=norm(r.data&&r.data.customization);return cache[uid]}catch(e){console.warn('[YZITK Glass] profile load',e);return norm()}finally{delete pending[uid]}})();
 return pending[uid];
}
async function persist(v){
 const u=me(),client=db();if(!u||!client)throw new Error('Нет активной сессии');
 const data=norm(v);data.cover_url=url(data.cover_url);data.link_url=url(data.link_url);
 const r=await client.from(TABLE).upsert({user_id:u.id,customization:data,updated_at:new Date().toISOString()},{onConflict:'user_id'}).select('customization').single();
 if(r.error)throw r.error;own=norm(r.data.customization);cache[u.id]=own;return own;
}
function heroMarkup(v,name,handle,avatarUrl){
 const avatar=url(avatarUrl);
 return '<div class="yzgp-preview-cover theme-'+esc(v.theme)+' layout-'+esc(v.layout)+' font-'+esc(v.font||'manrope')+' effect-'+esc(v.effect||'glow')+(v.cover_motion?' motion-on':'')+'" style="--profile-accent:'+esc(v.accent)+'"><span class="yzgp-brand">YZITK</span><div class="yzgp-cover-copy"><span class="yzgp-preview-title">'+esc(name||'Твой профиль')+'</span><span class="yzgp-preview-handle">@'+esc(handle||'username')+'</span>'+(v.status?'<span class="yzgp-preview-status">'+esc(v.status)+'</span>':'')+'</div><div class="yzgp-cover-avatar">'+(avatar?'<img src="'+esc(avatar)+'" alt="">':'<span>'+esc((name||'Y').trim().charAt(0).toUpperCase()||'Y')+'</span>')+'</div></div>';
}
function setPreviewBg(root,v){const el=$('.yzgp-preview-cover',root);if(el)el.style.backgroundImage=bg(v)}
function editorHtml(v,u){
 return '<div class="yzgp-backdrop" id="yzgpBackdrop"><section class="yzgp-studio" role="dialog" aria-modal="true" aria-labelledby="yzgpTitle"><header class="yzgp-head"><div><div class="yzgp-eyebrow">YZITK / PROFILE STUDIO</div><h2 id="yzgpTitle">Конструктор профиля</h2><p>Настрой страницу — изменения увидят другие пользователи.</p></div><button type="button" class="yzgp-close" data-gp-close aria-label="Закрыть">×</button></header><div id="yzgpLivePreview">'+heroMarkup(v,u.display_name||u.username,u.username,u.avatar_url)+'</div><div class="yzgp-fields"><label class="yzgp-field"><span>Цвет оформления</span><input id="yzgpAccent" type="color" value="'+esc(v.accent)+'"></label><div class="yzgp-palette"><span class="yzgp-palette-label">Быстрые акценты</span><button type="button" data-gp-accent="#a9c8ff" aria-label="Ледяной синий" aria-pressed="'+(v.accent==="#a9c8ff"?'true':'false')+'" style="background:#a9c8ff"></button><button type="button" data-gp-accent="#c5a6ff" aria-label="Фиолетовый" aria-pressed="'+(v.accent==="#c5a6ff"?'true':'false')+'" style="background:#c5a6ff"></button><button type="button" data-gp-accent="#83dfc2" aria-label="Мятный" aria-pressed="'+(v.accent==="#83dfc2"?'true':'false')+'" style="background:#83dfc2"></button><button type="button" data-gp-accent="#f0bd83" aria-label="Янтарный" aria-pressed="'+(v.accent==="#f0bd83"?'true':'false')+'" style="background:#f0bd83"></button><button type="button" data-gp-accent="#f19ab7" aria-label="Розовый" aria-pressed="'+(v.accent==="#f19ab7"?'true':'false')+'" style="background:#f19ab7"></button><button type="button" data-gp-accent="#f0e38b" aria-label="Лимонный" aria-pressed="'+(v.accent==="#f0e38b"?'true':'false')+'" style="background:#f0e38b"></button></div><label class="yzgp-field"><span>Стиль профиля</span><select id="yzgpTheme"><option value="ice">Ice glass</option><option value="violet">Violet glass</option><option value="smoke">Smoke glass</option></select></label><label class="yzgp-field"><span>Расположение</span><select id="yzgpLayout"><option value="showcase">Большая обложка</option><option value="centered">По центру</option><option value="compact">Компактный</option></select></label><label class="yzgp-field full"><span>Статус под именем</span><input id="yzgpStatus" maxlength="64" placeholder="Например: на связи" value="'+esc(v.status)+'"></label><label class="yzgp-field full"><span>Обложка профиля</span><input id="yzgpCover" type="url" placeholder="https://... или загрузи файл" value="'+esc(v.cover_url)+'"><input id="yzgpCoverFile" type="file" accept="image/*"><small>Картинка до 6 МБ. Она сохраняется в хранилище YZITK.</small></label><label class="yzgp-field"><span>Название ссылки</span><input id="yzgpLinkLabel" maxlength="32" placeholder="Мой сайт" value="'+esc(v.link_label)+'"></label><label class="yzgp-field"><span>Адрес ссылки</span><input id="yzgpLinkUrl" type="url" maxlength="300" placeholder="https://..." value="'+esc(v.link_url)+'"></label><label class="yzgp-field"><span>Шрифт профиля</span><select id="yzgpFont"><option value="manrope">Manrope</option><option value="nunito">Nunito</option><option value="unbounded">Unbounded</option></select></label><label class="yzgp-field"><span>Визуальный эффект</span><select id="yzgpEffect"><option value="glow">Мягкое свечение</option><option value="aurora">Aurora</option><option value="clean">Минимализм</option></select></label><label class="yzgp-field full"><span>Музыка профиля · прямая ссылка на аудио</span><input id="yzgpMusic" type="url" placeholder="https://.../track.mp3" value="'+esc(v.music_url||'')+'"></label><div class="yzgp-toggles"><label><input id="yzgpMotion" type="checkbox" '+(v.cover_motion?'checked':'')+'> Динамическая обложка</label><label><input id="yzgpShowAbout" type="checkbox" '+(v.show_about?'checked':'')+'> Показывать «О себе»</label><label><input id="yzgpShowLink" type="checkbox" '+(v.show_link?'checked':'')+'> Показывать ссылку</label></div></div><footer class="yzgp-actions"><button type="button" class="yzgp-secondary" data-gp-close>Отмена</button><button type="button" class="yzgp-save" id="yzgpSave">Сохранить профиль</button></footer></section></div>';
}
async function openEditor(){
 const u=me();if(!u){say('Сначала войди в аккаунт','red');return}
 own=await load(u.id);
 if(editor){editor.remove();editor=null}
 editor=document.createElement('div');editor.id='yzgpEditorRoot';editor.innerHTML=editorHtml(own,u);document.body.appendChild(editor);
 const root=editor,q=s=>$(s,root);
 q('#yzgpTheme').value=own.theme;q('#yzgpLayout').value=own.layout;q('#yzgpFont').value=own.font||'manrope';q('#yzgpEffect').value=own.effect||'glow';
 const collect=()=>norm({accent:q('#yzgpAccent').value,theme:q('#yzgpTheme').value,layout:q('#yzgpLayout').value,status:q('#yzgpStatus').value.trim(),cover_url:q('#yzgpCover').value.trim(),link_label:q('#yzgpLinkLabel').value.trim(),link_url:q('#yzgpLinkUrl').value.trim(),show_about:q('#yzgpShowAbout').checked,show_link:q('#yzgpShowLink').checked,font:q('#yzgpFont').value,effect:q('#yzgpEffect').value,cover_motion:q('#yzgpMotion').checked,music_url:q('#yzgpMusic').value.trim()});
 const paint=()=>{const v=collect();q('#yzgpLivePreview').innerHTML=heroMarkup(v,u.display_name||u.username,u.username,u.avatar_url);setPreviewBg(q('#yzgpLivePreview'),v)};
 ['#yzgpAccent','#yzgpTheme','#yzgpLayout','#yzgpStatus','#yzgpCover','#yzgpLinkLabel','#yzgpLinkUrl','#yzgpShowAbout','#yzgpShowLink','#yzgpFont','#yzgpEffect','#yzgpMusic','#yzgpMotion'].forEach(s=>q(s).addEventListener('input',paint));
 root.querySelectorAll('[data-gp-accent]').forEach(b=>b.addEventListener('click',()=>{q('#yzgpAccent').value=b.dataset.gpAccent;root.querySelectorAll('[data-gp-accent]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));paint()}));
 q('#yzgpCoverFile').addEventListener('change',async ev=>{
  const f=ev.target.files&&ev.target.files[0];if(!f)return;
  if(!/^image\//.test(f.type)||f.size>6*1024*1024){say('Нужна картинка до 6 МБ','red');ev.target.value='';return}
  const client=db();if(!client){say('Нет подключения к серверу','red');return}
  const ext=(f.name.split('.').pop()||'jpg').toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg',path=u.id+'/profile-covers/'+Date.now()+'.'+ext,b=q('#yzgpCoverFile');b.disabled=true;
  try{const up=await client.storage.from('avatars').upload(path,f,{upsert:true,contentType:f.type});if(up.error)throw up.error;q('#yzgpCover').value=client.storage.from('avatars').getPublicUrl(path).data.publicUrl;paint();say('Обложка загружена')}
  catch(e){console.error(e);say('Не удалось загрузить обложку: '+(e.message||''),'red')}finally{b.disabled=false}
 });
 const close=()=>{root.remove();editor=null};
 root.addEventListener('click',ev=>{if(ev.target===root||ev.target.closest('[data-gp-close]'))close()});
 q('#yzgpSave').addEventListener('click',async()=>{
  const b=q('#yzgpSave'),v=collect();if(v.link_url&&!url(v.link_url)){say('Ссылка должна начинаться с https://','red');return}
  b.disabled=true;b.textContent='Сохраняем…';
  try{await persist(v);paintOwn();await renderPublicIfOpen(u.id);say('Профиль сохранён — его видят другие');close()}
  catch(e){console.error(e);say('Не удалось сохранить: '+(e.message||'ошибка Supabase'),'red');b.disabled=false;b.textContent='Сохранить профиль'}
 });
}
function ownMarkup(u,v){return '<section class="yzgp-own-card yzgp-profile-v3"><div class="yzgp-own-hero">'+heroMarkup(v,u.display_name||u.username,u.username,u.avatar_url)+'</div><div class="yzgp-profile-summary"><div class="yzgp-profile-kicker">YOUR SPACE <span>● PERSONAL</span></div><div class="yzgp-profile-name">'+esc(u.display_name||u.username)+'</div><div class="yzgp-profile-handle">@'+esc(u.username||'username')+'</div>'+(v.status?'<p class="yzgp-profile-status">'+esc(v.status)+'</p>':'<p class="yzgp-profile-status muted">Добавь статус, чтобы рассказать о себе</p>')+'<div class="yzgp-profile-chips"><span>✦ YZITK MEMBER</span><span>◈ '+(v.layout==='compact'?'COMPACT':v.layout==='centered'?'CENTERED':'SHOWCASE')+'</span></div><button type="button" id="yzgpOpenEditor">✦ Настроить мой профиль <span>→</span></button></div></section>'}
function paintOwn(){
 const u=me(),panel=$('#profileOverlay .modal');if(!u||!panel)return;
 let wrap=$('#yzgpOwnWrap',panel);if(!wrap){wrap=document.createElement('div');wrap.id='yzgpOwnWrap';const head=panel.querySelector('.m-head');if(head)head.insertAdjacentElement('afterend',wrap);else panel.prepend(wrap)}
 wrap.innerHTML=ownMarkup(u,own);setPreviewBg(wrap,own);
 const card=$('.yzgp-own-card',wrap),hero=$('.yzgp-preview-cover',wrap),summary=$('.yzgp-profile-summary',wrap);
 if(card)card.classList.add('yzitk-profile-card');
 if(hero)hero.classList.add('yzitk-profile-cover');
 if(summary)summary.classList.add('yzitk-profile-info');
 const edit=$('#yzgpOpenEditor',wrap);if(edit){edit.classList.add('yzitk-main-edit');edit.onclick=openEditor;}
}
function renderPublic(uid){
 const ov=$('#userOverlay'),panel=ov&&ov.querySelector('.modal');if(!panel)return;
 const v=cache[uid]||norm();let hero=$('#uProfileHero',panel)||$('#yzgpPublicHero',panel);
 if(!hero){hero=document.createElement('section');hero.id='yzgpPublicHero';const row=panel.querySelector('.prof-row');if(row)row.before(hero);else panel.appendChild(hero)}
 hero.id='uProfileHero';hero.classList.add('yzgp-public-hero','layout-'+v.layout,'theme-'+v.theme);
 hero.style.setProperty('--profile-accent',v.accent);hero.style.backgroundImage=bg(v);
 const nm=$('#uName',panel)?.textContent||'Профиль',handle=$('#uUname',panel)?.textContent||'@user';
 hero.innerHTML='<div class="yzgp-cover-top"><span class="yzgp-brand">YZITK</span><span class="yzgp-cover-label">PERSONAL SPACE</span></div><div class="yzgp-cover-copy"><div class="yzgp-public-title">'+esc(nm)+'</div><div class="yzgp-public-handle">'+esc(handle)+'</div>'+(v.status?'<div class="yzgp-public-status">'+esc(v.status)+'</div>':'')+'</div><div class="yzgp-public-avatar-slot"></div>';
 const avatar=$('#uAva',panel),slot=$('.yzgp-public-avatar-slot',hero);if(avatar&&slot)slot.appendChild(avatar);
 const about=$('#uAbout',panel),lbl=about&&about.previousElementSibling;if(about&&lbl){about.style.display=v.show_about?'':'none';lbl.style.display=v.show_about?'':'none'}
 let link=$('#yzgpPublicLink',panel);
 if(v.show_link&&v.link_label&&url(v.link_url)){
  if(!link){link=document.createElement('a');link.id='yzgpPublicLink';link.className='yzgp-public-link';const target=$('#uAbout',panel);if(target)target.insertAdjacentElement('afterend',link);else hero.after(link)}
  link.href=url(v.link_url);link.target='_blank';link.rel='noopener noreferrer';link.textContent='↗ '+v.link_label;link.style.display='';
 }else if(link)link.style.display='none';
 let music=$('#yzgpPublicMusic',panel);
 if(v.music_url&&url(v.music_url)){
  if(!music){music=document.createElement('div');music.id='yzgpPublicMusic';music.className='yzgp-public-music';const row=panel.querySelector('.prof-row');if(row)row.before(music);else hero.after(music)}
  music.innerHTML='<span>♫</span><div><b>Музыка профиля</b><audio controls preload="none" src="'+esc(url(v.music_url))+'"></audio></div>';music.style.display='';
 }else if(music)music.remove();
 hero.classList.toggle('font-nunito',v.font==='nunito');hero.classList.toggle('font-unbounded',v.font==='unbounded');hero.classList.toggle('effect-aurora',v.effect==='aurora');hero.classList.toggle('effect-clean',v.effect==='clean');hero.classList.toggle('motion-on',!!v.cover_motion);
 const row=panel.querySelector('.prof-row');if(row){row.classList.toggle('yzgp-centered',v.layout==='centered');row.classList.toggle('yzgp-compact',v.layout==='compact')}
}
async function renderPublicIfOpen(uid){
 const ov=$('#userOverlay');if(!ov||!ov.classList.contains('open'))return;
 const id=$('#uName')?.dataset.uid;if(id!==uid)return;
 const r=await load(uid);cache[uid]=r;renderPublic(uid);
}
function observe(){
 const ownOv=$('#profileOverlay'),pubOv=$('#userOverlay');
 if(ownOv)new MutationObserver(()=>{if(ownOv.classList.contains('open')){if(!ownOv.classList.contains('tg-prof'))ownOv.classList.add('tg-prof');const u=me();if(u)load(u.id).then(v=>{own=v;paintOwn()})}}).observe(ownOv,{attributes:true,attributeFilter:['class']});
 if(pubOv)new MutationObserver(()=>{if(pubOv.classList.contains('open')){if(!pubOv.classList.contains('tg-prof'))pubOv.classList.add('tg-prof');const uid=$('#uName')?.dataset.uid;if(uid&&uid!==lastUid){lastUid=uid;load(uid).then(v=>{cache[uid]=v;renderPublic(uid)})}}else lastUid=''}).observe(pubOv,{attributes:true,attributeFilter:['class']});
 const mc=$('#meCard');if(mc)mc.addEventListener('click',()=>setTimeout(()=>{const u=me();if(u)load(u.id).then(v=>{own=v;paintOwn()})},80));
}
function init(){observe();const u=me();paintOwn();if(u){load(u.id).then(v=>{own=v;cache[u.id]=v;paintOwn();if($('#userOverlay')?.classList.contains('open'))renderPublic(u.id)}).catch(e=>console.warn('[YZITK Glass] init',e))}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
window.YZITKGlassProfile={open:openEditor,load,renderPublic,paintOwn};
})();