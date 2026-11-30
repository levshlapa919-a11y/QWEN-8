/* YZITK CHATS — Bridge hub UI. Transport stays server-side; this screen never stores bot tokens. */
(function(){
'use strict';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function mount(){
 const list=$('#chatList'); if(!list||$('#yzBridgeEntry'))return;
 const entry=document.createElement('button');entry.id='yzBridgeEntry';entry.type='button';
 entry.innerHTML='<span class="yb-icon">⇄</span><span class="yb-copy"><b>МОСТ</b><small>MAX · Telegram · YZITK</small></span><span class="yb-state"><i></i> настройка</span>';
 list.before(entry);entry.addEventListener('click',open);
}
function sessionToken(){
 try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&/^sb-.*-auth-token$/.test(k)){const v=JSON.parse(localStorage.getItem(k)||'{}');const t=v.access_token||v.currentSession?.access_token;if(t)return t;}}}catch(e){}return '';
}
const API='https://qwen-8-na41ghp7kcc8.levshlapa919-a11y.deno.net';
let inboxTimer=null;
async function inbox(){
 const box=$('#yzbInbox');if(!box)return;
 const token=sessionToken();if(!token){box.innerHTML='<p class="yzb-empty">Войди в YZITK, чтобы открыть мост.</p>';return;}
 box.innerHTML='<p class="yzb-empty">Загружаю сообщения…</p>';
 try{
  const r=await fetch(API+'/bridge/inbox',{headers:{authorization:'Bearer '+token}});
  if(!r.ok)throw new Error(r.status===403?'Этот аккаунт ещё не назначен владельцем моста.':'Ошибка сервера: '+r.status);
  const rows=await r.json();
  if(!Array.isArray(rows)||!rows.length){box.innerHTML='<p class="yzb-empty">Пока нет входящих сообщений. Когда кто-нибудь напишет подключённому боту, переписка появится здесь.</p>';return;}
  box.innerHTML=rows.map(m=>'<article class="yzb-message"><div class="yzb-message-top"><b>'+esc(m.sender_name)+'</b><span class="yzb-source '+esc(m.platform)+'">'+(m.platform==='max'?'MAX':'Telegram')+' · '+(m.direction==='in'?'входящее':'ты')+'</span></div><p>'+esc(m.text)+'</p><small>'+'#'+esc(m.id)+' · ID чата: '+esc(m.external_chat_id)+' · '+esc(new Date(m.created_at).toLocaleString())+'</small>'+(m.direction==='in'?'<button type="button" class="yzb-reply" data-platform="'+esc(m.platform)+'" data-chat="'+esc(m.external_chat_id)+'" data-type="'+esc(m.external_chat_type||'chat')+'">Ответить</button>':'')+'</article>').join('');
  box.querySelectorAll('.yzb-reply').forEach(b=>b.onclick=()=>{$('#yzbReplyPlatform').value=b.dataset.platform;$('#yzbReplyChat').value=b.dataset.chat;$('#yzbReplyType').value=b.dataset.type||'chat';$('#yzbReplyTo').textContent='Ответ в '+(b.dataset.platform==='max'?'MAX':'Telegram');$('#yzbReplyText').focus();});
 }catch(e){box.innerHTML='<p class="yzb-empty yzb-error">'+esc(e.message||'Не удалось загрузить сообщения')+'</p>';}
}
async function sendReply(){
 const token=sessionToken(),platform=$('#yzbReplyPlatform').value,chat=$('#yzbReplyChat').value,text=$('#yzbReplyText').value.trim(),status=$('#yzbReplyStatus');
 if(!token||!chat||!text){status.textContent='Выбери сообщение и напиши ответ.';return;}
 status.textContent='Отправляю…';
 try{
  const r=await fetch(API+'/bridge/send',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({platform,external_chat_id:chat,external_chat_type:$('#yzbReplyType').value,text})});
  const data=await r.json();if(!r.ok)throw new Error(data.error==='telegram_not_configured'?'Telegram-бот ещё не настроен.':data.error==='max_not_configured'?'MAX-бот ещё не настроен.':'Не удалось отправить: '+(data.error||r.status));
  $('#yzbReplyText').value='';status.textContent='Доставлено.';inbox();
 }catch(e){status.textContent=e.message||'Ошибка отправки';}
}
async function setupBots(){
 const token=sessionToken(),status=$('#yzbSetupStatus'),button=$('#yzbSetupBots');
 if(!token){status.textContent='Сначала войди в YZITK.';return;}
 button.disabled=true;button.textContent='Подключаю…';status.textContent='Регистрирую webhook-и…';
 try{
  const r=await fetch(API+'/bridge/setup',{method:'POST',headers:{authorization:'Bearer '+token}});
  const data=await r.json();if(!r.ok)throw new Error(r.status===403?'Этот аккаунт не назначен владельцем моста.':'Ошибка настройки: '+r.status);
  const tg=data.results?.telegram,max=data.results?.max;
  const tgOk=!!tg?.ok,maxOk=!!(max?.success??max?.ok);
  status.textContent='Telegram: '+(tgOk?'подключён':'не настроен')+' · MAX: '+(maxOk?'подключён':'не настроен')+'.';
  button.textContent='Обновить подключения';
 }catch(e){status.textContent=e.message||'Не удалось настроить';button.textContent='Повторить';}
 finally{button.disabled=false;}
}
function open(){
 if($('#yzBridgeOverlay'))return;
 const ov=document.createElement('div');ov.id='yzBridgeOverlay';ov.className='yzb-overlay';
 ov.innerHTML=`
 <section class="yzb-panel" role="dialog" aria-modal="true" aria-labelledby="yzbTitle">
  <header class="yzb-head"><div><div class="yzb-kicker">YZITK CHATS / INTEGRATIONS</div><h2 id="yzbTitle">МОСТ</h2><p>Единый вход для сообщений из разных мессенджеров</p></div><button class="yzb-close" type="button" aria-label="Закрыть">×</button></header>
  <div class="yzb-notice"><span>ⓘ</span><div><b>Как это будет работать</b><p>Человек пишет подключённому боту MAX или Telegram — сообщение появляется здесь и в выбранных каналах доставки. Ответ из YZITK можно отправить обратно через того же бота.</p></div></div>
  <div class="yzb-section-title">ПОДКЛЮЧЕНИЯ</div>
  <div class="yzb-connect-grid">
   <article class="yzb-connect"><div class="yzb-brand"><span class="yzb-logo max">M</span><div><b>MAX</b><small>Бот-приёмник</small></div></div><span class="yzb-pill pending">Не подключён</span><p>Создай бота в кабинете MAX и укажи его серверный webhook.</p><a href="https://dev.max.ru/docs-api/" target="_blank" rel="noopener">Документация MAX ↗</a></article>
   <article class="yzb-connect"><div class="yzb-brand"><span class="yzb-logo tg">➤</span><div><b>Telegram</b><small>Бот-приёмник</small></div></div><span class="yzb-pill pending">Не подключён</span><p>Создай бота через BotFather. Токен добавляется только в секреты сервера.</p><a href="https://core.telegram.org/bots/api" target="_blank" rel="noopener">Telegram Bot API ↗</a></article>
   <article class="yzb-connect yzb-native"><div class="yzb-brand"><span class="yzb-logo yz">Y</span><div><b>YZITK CHATS</b><small>Внутренние диалоги</small></div></div><span class="yzb-pill ready">Интерфейс доступен</span><p>Внутренние сообщения остаются в твоём аккаунте YZITK.</p></article>
  </div>
  <div class="yzb-section-title">МАРШРУТИЗАЦИЯ</div>
  <div class="yzb-route"><div><b>Входящие сообщения</b><small>MAX / Telegram → единая переписка YZITK</small></div><span class="yzb-route-arrow">→</span><strong>YZITK</strong></div>
  <div class="yzb-route"><div><b>Ответы</b><small>Ответ из YZITK → исходная платформа</small></div><span class="yzb-route-arrow">↔</span><strong>Бот-источник</strong></div>
  <div class="yzb-section-title">ЕДИНЫЙ ВХОДЯЩИЙ</div>
  <div id="yzbInbox" class="yzb-inbox"><p class="yzb-empty">Загрузка…</p></div>
  <div class="yzb-reply-box"><div id="yzbReplyTo">Ответ через выбранного бота</div><input id="yzbReplyPlatform" type="hidden" value="telegram"><input id="yzbReplyChat" type="hidden"><input id="yzbReplyType" type="hidden" value="chat"><textarea id="yzbReplyText" maxlength="4000" placeholder="Напиши ответ…" rows="3"></textarea><button type="button" id="yzbSendReply">Отправить</button><small id="yzbReplyStatus"></small></div>
  <div class="yzb-section-title">СОСТОЯНИЕ СИСТЕМЫ</div>
  <div class="yzb-status"><span class="yzb-status-dot"></span><div><b>Серверная часть подготовлена</b><small>После настройки секретов сервер сможет зарегистрировать webhook-и и принимать сообщения от обоих ботов.</small></div></div>
  <div class="yzb-setup"><button type="button" id="yzbSetupBots">Подключить ботов</button><small id="yzbSetupStatus">Сначала добавь серверные секреты по инструкции.</small></div>
  <footer class="yzb-foot"><span>🔒 Токены ботов не вводятся на этой странице и не хранятся в браузере.</span><button type="button" class="yzb-understood">Понятно</button></footer>
 </section>`;
 document.body.appendChild(ov);
 $('#yzbSendReply',ov).onclick=sendReply;$('#yzbSetupBots',ov).onclick=setupBots;inbox();if(inboxTimer)clearInterval(inboxTimer);inboxTimer=setInterval(inbox,6000);
 const close=()=>{if(inboxTimer)clearInterval(inboxTimer);inboxTimer=null;ov.remove();};$('.yzb-close',ov).onclick=close;$('.yzb-understood',ov).onclick=close;
 ov.addEventListener('click',e=>{if(e.target===ov)close()});
 document.addEventListener('keydown',function key(e){if(e.key==='Escape'){close();document.removeEventListener('keydown',key)}});
}
function boot(){mount();new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
