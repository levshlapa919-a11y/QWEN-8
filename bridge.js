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
  <div class="yzb-section-title">СОСТОЯНИЕ СИСТЕМЫ</div>
  <div class="yzb-status"><span class="yzb-status-dot"></span><div><b>Серверный мост ещё не настроен</b><small>Интерфейс готов. Для реальной доставки нужны webhook/API-обработчик, база связей пользователей и секреты двух ботов на сервере.</small></div></div>
  <footer class="yzb-foot"><span>🔒 Токены ботов не вводятся на этой странице и не хранятся в браузере.</span><button type="button" class="yzb-understood">Понятно</button></footer>
 </section>`;
 document.body.appendChild(ov);
 const close=()=>ov.remove();$('.yzb-close',ov).onclick=close;$('.yzb-understood',ov).onclick=close;
 ov.addEventListener('click',e=>{if(e.target===ov)close()});
 document.addEventListener('keydown',function key(e){if(e.key==='Escape'){close();document.removeEventListener('keydown',key)}});
}
function boot(){mount();new MutationObserver(mount).observe(document.body,{childList:true,subtree:true});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();
