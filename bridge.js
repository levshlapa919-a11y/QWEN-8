/* YZITK CHATS — Telegram as a native conversation in the main chat view */
(function(){
'use strict';
const API='https://zuxvcqdttptahwinlnpz.supabase.co/functions/v1/telegram-bridge';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let active=null, activeName='Telegram', activeSub='', poll=null, rows=[], busy=false;
async function api(path,method='GET',body){
 const {data,error}=await sb.auth.getSession();
 if(error||!data?.session?.access_token)throw Error('Сначала войди в YZITK.');
 const r=await fetch(API+path,{method,headers:{authorization:'Bearer '+data.session.access_token,'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
 let d={};try{d=await r.json()}catch{}if(!r.ok)throw Error(d.error||'Ошибка сервера '+r.status);return d;
}
function styles(){if($('#yzNativeStyles'))return;const s=document.createElement('style');s.id='yzNativeStyles';s.textContent=`
.chat-item[data-tg-native="1"]{border-top:1px solid var(--line);margin-top:5px;position:relative}
.chat-item[data-tg-native="1"] .ava{background:linear-gradient(135deg,#218c76,#176c9c)!important;color:white}
#tgNativeTools{display:flex;gap:7px;align-items:center;margin-left:auto}
#tgNativeTools button{border:1px solid var(--line);background:var(--p2);color:var(--tx);border-radius:10px;padding:8px 10px;font-size:12px}
.tgNativeSearch{position:fixed;inset:0;z-index:100020;background:#0009;display:grid;place-items:center;padding:18px}
.tgNativeSearch .modal{width:min(440px,100%);max-height:80vh;overflow:auto}
.tgNativeSearch input{width:100%;padding:12px;border-radius:12px;border:1px solid var(--line);background:var(--p2);color:var(--tx)}
.tgNativeSearch .pick-row{cursor:pointer}
.tgNativeSearch .tg-hint{font-size:12px;color:var(--mut);padding:10px 0}
.msg.tg-message .bubble{max-width:min(78vw,620px)}
.msg.tg-message .m-name{font-size:11px}
.msg.tg-message .m-text{white-space:pre-wrap;overflow-wrap:anywhere}
.msg.tg-message.tg-media .bubble img,.msg.tg-message.tg-media .bubble video{max-width:min(65vw,420px);max-height:360px;border-radius:12px;display:block}
.msg.tg-message .bubble audio{max-width: min(65vw,320px)}
`;document.head.appendChild(s)}
function insertRow(){
 const list=$('#chatList');if(!list||$('#tgNativeRow'))return;
 const row=document.createElement('div');row.id='tgNativeRow';row.className='chat-item';row.dataset.tgNative='1';
 row.innerHTML='<div class="ava m ini">✈</div><div class="ci-body"><div class="ci-top"><span class="ci-name">Telegram</span><span class="ci-time"></span></div><div class="ci-bottom"><span class="ci-prev">Переписка с Telegram</span></div></div>';
 row.onclick=()=>openInbox();list.appendChild(row);
}
function touchRow(name,preview,time){const r=$('#tgNativeRow');if(!r)return;r.querySelector('.ci-name').textContent=name||'Telegram';r.querySelector('.ci-prev').textContent=preview||'Переписка с Telegram';r.querySelector('.ci-time').textContent=time?new Date(time).toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):'';}
function addTools(){
 const head=$('.chat-head');if(!head||$('#tgNativeTools'))return;
 const tools=document.createElement('div');tools.id='tgNativeTools';
 tools.innerHTML='<button id="tgNativeFind">Найти Telegram</button><button id="tgNativeInvite">Пригласить</button>';
 head.appendChild(tools);
 $('#tgNativeFind').onclick=showSearch;$('#tgNativeInvite').onclick=createInvite;
}
function setNativeMode(on){const v=$('#chatView');if(v)v.dataset.telegramNative=on?'1':'0';}
function openShell(name,sub){
 activeName=name||'Telegram';activeSub=sub||'Telegram';
 $('#emptyState')?.classList.add('hidden');$('#chatView')?.classList.remove('hidden');$('#app')?.classList.add('chat-open');
 setNativeMode(true);
 $('#headTitle').textContent=activeName;$('#headSub').textContent=activeSub;
 $('#headAva').innerHTML='<div class="ava m ini" style="background:linear-gradient(135deg,#218c76,#176c9c);color:white">✈</div>';
 $('#chatMenu').innerHTML='<button class="menu-i" id="tgProfileAction">👤 Профиль Telegram</button><button class="menu-i" id="tgSearchAction">🔎 Найти другой контакт</button><button class="menu-i" id="tgInviteAction">＋ Пригласить в Telegram</button>';
 $('#tgProfileAction').onclick=profile;$('#tgSearchAction').onclick=showSearch;$('#tgInviteAction').onclick=createInvite;
 $('#dotsBtn').onclick=e=>{e.stopPropagation();$('#chatMenu').classList.toggle('open')};
 $('#headInfo').onclick=profile;
 $('#msgInput').placeholder='Сообщение в Telegram…';
 $('#sendBtn').onclick=send;
 $('#msgInput').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send()}};
 $('#attachBtn').onclick=()=>chooseFile();
 $('#micBtn').onclick=()=>toast('Для Telegram-моста отправь готовый аудиофайл через скрепку.');
 $('#backBtn').onclick=()=>{setNativeMode(false);active=null;$('#chatView').classList.add('hidden');$('#emptyState').classList.remove('hidden');$('#app').classList.remove('chat-open');$('#msgInput').placeholder='Сообщение…';if(window.renderChatList)window.renderChatList()};
 $('#messages').innerHTML='<div class="loading">Загружаю переписку…</div>';
}
async function openInbox(){
 active=null;openShell('Telegram','Выбери собеседника');$('#messages').innerHTML='<div class="loading">Загружаю диалоги…</div>';
 try{rows=await api('/inbox');if(!rows.length){$('#messages').innerHTML='<div class="empty-note">Пока нет Telegram-диалогов. Нажми «Найти Telegram» или «Пригласить».</div>';return}
 $('#messages').innerHTML='<div class="empty-note">Твои Telegram-собеседники</div>'+rows.map(x=>'<button class="pick-row tg-native-contact" data-id="'+esc(x.telegram_user_id)+'" data-name="@'+esc(x.telegram_username||x.telegram_user_id)+'" data-sub="'+esc(x.last_message||'Telegram')+'" style="width:100%;text-align:left"><div class="ava s ini">✈</div><div style="flex:1;min-width:0"><div class="pick-name">'+esc('@'+(x.telegram_username||x.telegram_user_id))+'</div><div class="pick-sub">'+esc(x.last_message||'Открыть диалог')+'</div></div></button>').join('');
 $('#messages').querySelectorAll('.tg-native-contact').forEach(b=>b.onclick=()=>openContact(b.dataset.id,b.dataset.name,b.dataset.sub));
 }catch(e){$('#messages').innerHTML='<div class="empty-note">'+esc(e.message)+'</div>'}
}
async function openContact(id,name,sub){active=String(id);openShell(name,sub);await loadMessages()}
function messageHTML(x){
 const mine=x.sender_platform==='yzitk';let media='';
 if(x.media_path){const path=x.media_path;media='<div class="tg-native-media" data-path="'+esc(path)+'" data-type="'+esc(x.media_type||'')+'">Загрузка файла…</div>'}
 return '<div class="msg tg-message '+(mine?'own':'')+(x.media_path?' tg-media':'')+'"><div class="ava s ini">✈</div><div class="bubble"><div class="m-name">'+(mine?'Вы':'Telegram')+'</div>'+(x.text?'<div class="m-text">'+esc(x.text)+'</div>':'')+media+'<div class="m-time">'+new Date(x.created_at).toLocaleString('ru-RU')+'</div></div></div>';
}
async function loadMessages(){
 if(!active)return;try{const data=await api('/telegram-messages?telegram_user_id='+encodeURIComponent(active));$('#messages').innerHTML=data.map(messageHTML).join('')||'<div class="empty-note">Сообщений пока нет — напиши первым!</div>';
 for(const slot of $('#messages').querySelectorAll('.tg-native-media')){try{const {data,error}=await sb.storage.from('bridge-media').createSignedUrl(slot.dataset.path,300);if(error||!data?.signedUrl)throw error||Error('Файл недоступен');const u=esc(data.signedUrl),t=slot.dataset.type;slot.innerHTML=t==='photo'?'<img src="'+u+'" alt="Фото">':t==='video'||t==='video_note'?'<video src="'+u+'" controls playsinline></video>':t==='voice'||t==='audio'?'<audio src="'+u+'" controls></audio>':'<a href="'+u+'" target="_blank" rel="noopener">Открыть файл</a>'}catch(e){slot.textContent='Не удалось загрузить файл'}}
 $('#msgScroll').scrollTop=$('#msgScroll').scrollHeight;
 const last=data[data.length-1];if(last)touchRow(activeName,last.text||'Медиа',last.created_at);
 }catch(e){$('#messages').innerHTML='<div class="empty-note">'+esc(e.message)+'</div>'}
}
async function send(){if(!active)return toast('Сначала выбери Telegram-собеседника');const input=$('#msgInput'),text=input.value.trim();if(!text)return;input.value='';try{await api('/send-telegram','POST',{telegram_user_id:active,text});await loadMessages();touchRow(activeName,text,new Date().toISOString())}catch(e){input.value=text;toast('Не удалось отправить: '+e.message,'red')}}
function showSearch(){
 if($('.tgNativeSearch'))return;const o=document.createElement('div');o.className='tgNativeSearch';o.innerHTML='<div class="modal"><div class="m-head"><div class="m-title">Найти Telegram-пользователя</div><button class="icon-btn x" id="tgFindClose">✕</button></div><input id="tgFindInput" placeholder="@username" autocomplete="off"><div class="tg-hint">Пользователь должен хотя бы раз открыть бота и нажать /start.</div><div id="tgFindResults"></div></div>';document.body.appendChild(o);$('#tgFindClose').onclick=()=>o.remove();o.onclick=e=>{if(e.target===o)o.remove()};let timer;$('#tgFindInput').oninput=()=>{clearTimeout(timer);timer=setTimeout(async()=>{const q=$('#tgFindInput').value.trim().replace(/^@/,'');if(q.length<2){$('#tgFindResults').innerHTML='';return}try{const data=await api('/telegram-directory?q='+encodeURIComponent(q));$('#tgFindResults').innerHTML=data.map(x=>'<div class="pick-row" data-id="'+esc(x.telegram_user_id)+'" data-name="@'+esc(x.telegram_username||x.telegram_user_id)+'" data-sub="'+esc(x.display_name||'Telegram')+'"><div class="ava s ini">✈</div><div style="flex:1"><div class="pick-name">'+esc('@'+(x.telegram_username||x.telegram_user_id))+'</div><div class="pick-sub">'+esc(x.display_name||'Telegram')+'</div></div></div>').join('')||'<div class="tg-hint">Никого не найдено.</div>';$('#tgFindResults').querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{o.remove();openContact(b.dataset.id,b.dataset.name,b.dataset.sub)})}catch(e){$('#tgFindResults').textContent=e.message}},300)}
}
async function createInvite(){try{const d=await api('/invite','POST',{});const modal=document.createElement('div');modal.className='tgNativeSearch';modal.innerHTML='<div class="modal"><div class="m-head"><div class="m-title">Приглашение в Telegram</div><button class="icon-btn x">✕</button></div><p class="tg-hint">Отправь ссылку человеку. Он должен открыть бота и нажать Start, после этого сможет писать тебе из Telegram.</p><input readonly value="'+esc(d.url)+'"><button class="btn primary" id="tgInviteCopy" style="margin-top:12px;width:100%">Копировать ссылку</button></div>';document.body.appendChild(modal);$('.x',modal).onclick=()=>modal.remove();$('#tgInviteCopy',modal).onclick=()=>navigator.clipboard.writeText(d.url)}catch(e){toast(e.message,'red')}}
function profile(){if(!active)return;const m=document.createElement('div');m.className='tgNativeSearch';m.innerHTML='<div class="modal"><div class="m-head"><div class="m-title">Профиль Telegram</div><button class="icon-btn x">✕</button></div><div class="ava m ini" style="margin:15px auto;background:linear-gradient(135deg,#218c76,#176c9c);color:white">✈</div><h3 style="text-align:center">'+esc(activeName)+'</h3><p class="tg-hint" style="text-align:center">'+esc(activeSub)+'</p><div class="tg-hint">Telegram ID: '+esc(active)+'</div></div>';document.body.appendChild(m);$('.x',m).onclick=()=>m.remove();m.onclick=e=>{if(e.target===m)m.remove()}}
function chooseFile(){if(!active)return toast('Сначала выбери Telegram-собеседника');const i=document.createElement('input');i.type='file';i.accept='image/*,video/*,audio/*,.pdf,.zip';i.onchange=async()=>{const f=i.files?.[0];if(!f)return;const limit=f.type.startsWith('image/')?5:20;if(f.size>limit*1024*1024)return toast('Файл больше '+limit+' МБ','red');try{const {data}=await sb.auth.getSession();const ext=(f.name.split('.').pop()||'bin').replace(/[^a-z0-9]/gi,'');const path=data.session.user.id+'/'+Date.now()+'-'+Math.random().toString(36).slice(2)+'.'+ext;const up=await sb.storage.from('bridge-media').upload(path,f,{contentType:f.type||'application/octet-stream'});if(up.error)throw up.error;const type=f.type.startsWith('image/')?'photo':f.type.startsWith('video/')?'video':f.type.startsWith('audio/')?'voice':'document';await api('/send-media','POST',{telegram_user_id:active,media_path:path,media_type:type,caption:''});await loadMessages()}catch(e){toast('Не удалось отправить: '+e.message,'red')}};i.click()}
function boot(){styles();insertRow();addTools();const list=$('#chatList');if(list)new MutationObserver(()=>{insertRow()}).observe(list,{childList:true});if(poll)clearInterval(poll);poll=setInterval(()=>{if(active)loadMessages();},5000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();