/* YZITK Platform: Secret Chats, Mini Apps and Premium */
(function () {
  'use strict';
  const $ = (s, r=document) => r.querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const say = (m, kind) => { try { if (typeof toast === 'function') toast(m, kind || ''); } catch (_) {} };
  const getMe = () => { try { return window.ME || ME; } catch (_) { return null; } };
  const getSB = () => { try { return window.sb || sb; } catch (_) { return null; } };
  let root, activeTab='secret', sessions=[], activeSession=null, pollTimer=null, secretKeyCache=null, appRows=[];
  const DB_NAME='yzitk-secure-v1', STORE='keys';
  const encoder=new TextEncoder(), decoder=new TextDecoder();
  const b64 = bytes => { let s=''; new Uint8Array(bytes).forEach(b=>s+=String.fromCharCode(b)); return btoa(s); };
  const un64 = str => Uint8Array.from(atob(str), c=>c.charCodeAt(0));
  const openKeyDB = () => new Promise((resolve,reject)=>{
    const req=indexedDB.open(DB_NAME,1);
    req.onupgradeneeded=()=>{ if(!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
  async function keyStore(mode, action) {
    const db=await openKeyDB();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction(STORE,mode), store=tx.objectStore(STORE), req=action(store);
      req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
      tx.oncomplete=()=>db.close(); tx.onerror=()=>{db.close();reject(tx.error);};
    });
  }
  async function ensureDeviceKey() {
    const me=getMe(), sbc=getSB(); if(!me||!sbc) throw new Error('Сначала войди в аккаунт');
    const storageKey='user:'+me.id;
    let saved=await keyStore('readonly',s=>s.get(storageKey));
    if(!saved) {
      if(!window.crypto || !crypto.subtle) throw new Error('Нужен современный браузер с поддержкой WebCrypto');
      const pair=await crypto.subtle.generateKey({name:'ECDH',namedCurve:'P-256'},true,['deriveBits']);
      const privateJwk=await crypto.subtle.exportKey('jwk',pair.privateKey);
      const publicJwk=await crypto.subtle.exportKey('jwk',pair.publicKey);
      const privateKey=await crypto.subtle.importKey('jwk',privateJwk,{name:'ECDH',namedCurve:'P-256'},false,['deriveBits']);
      saved={privateKey,publicJwk};
      await keyStore('readwrite',s=>s.put(saved,storageKey));
    }
    const {error}=await sbc.from('secret_chat_keys').upsert({user_id:me.id,public_jwk:saved.publicJwk,key_version:1,updated_at:new Date().toISOString()},{onConflict:'user_id'});
    if(error) throw error;
    return saved;
  }
  async function deriveChatKey(chatId, peerId) {
    const me=getMe(), sbc=getSB();
    if(secretKeyCache && secretKeyCache.chatId===chatId && secretKeyCache.peerId===peerId) return secretKeyCache.key;
    const own=await ensureDeviceKey();
    const {data:peer,error}=await sbc.from('secret_chat_keys').select('public_jwk').eq('user_id',peerId).maybeSingle();
    if(error) throw error;
    if(!peer || !peer.public_jwk) throw new Error('Собеседнику нужно хотя бы один раз открыть секретные чаты на своём устройстве.');
    const pub=await crypto.subtle.importKey('jwk',peer.public_jwk,{name:'ECDH',namedCurve:'P-256'},false,[]);
    const bits=await crypto.subtle.deriveBits({name:'ECDH',public:pub},own.privateKey,256);
    const material=await crypto.subtle.importKey('raw',bits,'HKDF',false,['deriveKey']);
    const key=await crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:encoder.encode('YZITK-SECRET:'+chatId),info:encoder.encode('v1')},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
    secretKeyCache={chatId,peerId,key}; return key;
  }
  async function encryptText(chatId,peerId,text) {
    const key=await deriveChatKey(chatId,peerId), iv=crypto.getRandomValues(new Uint8Array(12));
    const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(text));
    return {ciphertext:b64(cipher),iv:b64(iv)};
  }
  async function decryptText(chatId,peerId,row) {
    const key=await deriveChatKey(chatId,peerId);
    const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(row.iv)},key,un64(row.ciphertext));
    return decoder.decode(plain);
  }
  function shell() {
    if(root) return root;
    root=document.createElement('div'); root.id='yzPlatform'; root.className='yzp-overlay';
    root.innerHTML='<section class="yzp-panel"><header class="yzp-head"><div><div class="yzp-brand">YZITK <span>PLATFORM</span></div><div class="yzp-title" id="yzpTitle">Секретные чаты</div></div><button class="yzp-close" type="button" aria-label="Закрыть">×</button></header><nav class="yzp-tabs"><button data-tab="secret">🔒 Секретные</button><button data-tab="apps">▦ Mini Apps</button><button data-tab="premium">✦ ULTRA</button></nav><main class="yzp-body" id="yzpBody"></main></section>';
    document.body.appendChild(root);
    root.querySelector('.yzp-close').onclick=close;
    root.addEventListener('click',e=>{if(e.target===root)close();});
    root.querySelector('.yzp-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-tab]');if(b)showTab(b.dataset.tab);});
    return root;
  }
  function open(tab) {
    try {
      const el=shell();
      el.style.display='flex';
      el.style.visibility='visible';
      el.style.opacity='1';
      el.style.pointerEvents='auto';
      el.style.zIndex='2147483000';
      el.classList.remove('hidden');
      el.classList.add('open');
      const target=tab||'secret';
      showTab(target).catch(err=>{
        console.error('[YZITK Platform] open failed:',err);
        setBody('<div class="yzp-empty">Не удалось открыть раздел.<small>'+esc(err&&err.message||err)+'</small></div>');
      });
    } catch(err) {
      console.error('[YZITK Platform] shell failed:',err);
      say('Не удалось открыть ULTRA YZITK: '+(err.message||err),'red');
    }
  }
  function close() {
    if(root) { root.classList.remove('open'); root.style.display='none'; }
    if(pollTimer) clearInterval(pollTimer); pollTimer=null; activeSession=null;
  }
  function setBody(html) { $('#yzpBody',shell()).innerHTML=html; }
  function title(t) { $('#yzpTitle',shell()).textContent=t; }
  async function showTab(tab) {
    activeTab=tab; if(pollTimer) clearInterval(pollTimer); pollTimer=null; activeSession=null;
    shell().querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
    if(tab==='secret'){title('Секретные чаты');await renderSecrets();}
    else if(tab==='apps'){title('Mini Apps');await renderApps();}
    else {title('ULTRA YZITK');await renderPremium();}
  }
  async function renderSecrets() {
    const me=getMe(), sbc=getSB(); if(!me||!sbc){setBody('<div class="yzp-empty">Войди в аккаунт, чтобы пользоваться секретными чатами.</div>');return;}
    setBody('<div class="yzp-loading">Загружаем секретные чаты…</div>');
    try {
      const [a,b]=await Promise.all([
        sbc.from('secret_chat_sessions').select('*').eq('created_by',me.id).order('created_at',{ascending:false}),
        sbc.from('secret_chat_sessions').select('*').eq('peer_id',me.id).order('created_at',{ascending:false})
      ]);
      if(a.error) throw a.error; if(b.error) throw b.error;
      sessions=[...(a.data||[]),...(b.data||[])].sort((x,y)=>new Date(y.created_at)-new Date(x.created_at));
      const ids=[...new Set(sessions.map(s=>s.created_by===me.id?s.peer_id:s.created_by))];
      let profiles={};
      if(ids.length){const p=await sbc.from('profiles').select('id,username,display_name,avatar_url').in('id',ids);(p.data||[]).forEach(x=>profiles[x.id]=x);}
      const pending=sessions.filter(s=>s.status==='pending'&&s.peer_id===me.id);
      const outgoing=sessions.filter(s=>s.status==='pending'&&s.created_by===me.id);
      const active=sessions.filter(s=>s.status==='active');
      const direct=await sbc.from('chats').select('id,chat_members(user_id,profiles(id,username,display_name))').eq('type','direct');
      const known=new Set(sessions.map(s=>s.chat_id));
      const candidates=(direct.data||[]).map(c=>{const members=(c.chat_members||[]).map(m=>m.profiles).filter(Boolean);const peer=members.find(p=>p.id!==me.id);return peer?{chatId:c.id,peer}:null;}).filter(x=>x&&!known.has(x.chatId));
      setBody('<div class="yzp-intro"><b>Личная переписка с шифрованием</b><span>Текст шифруется на устройстве перед отправкой. Это ранняя бета, не прошедшая независимый аудит.</span></div>'+
        (pending.length?'<div class="yzp-section">Приглашения</div>'+pending.map(s=>'<article class="yzp-row"><div class="yzp-icon">🔐</div><div class="yzp-grow"><b>@'+esc(profiles[s.created_by]?.username||'пользователь')+'</b><small>Предлагает секретный чат</small></div><button class="yzp-primary" data-accept="'+esc(s.chat_id)+'">Принять</button></article>').join(''):'')+
        (outgoing.length?'<div class="yzp-section">Ожидают подтверждения</div>'+outgoing.map(s=>'<div class="yzp-row"><div class="yzp-icon">⌛</div><div class="yzp-grow"><b>@'+esc(profiles[s.peer_id]?.username||'пользователь')+'</b><small>Приглашение отправлено</small></div></div>').join(''):'')+
        '<div class="yzp-section">Активные секретные чаты</div>'+
        (active.length?active.map(s=>{const p=profiles[s.created_by===me.id?s.peer_id:s.created_by]||{};return '<button class="yzp-row yzp-open-secret" data-chat="'+esc(s.chat_id)+'" data-peer="'+esc(p.id||'')+'"><div class="yzp-icon">🔒</div><div class="yzp-grow"><b>'+esc(p.display_name||p.username||'Собеседник')+'</b><small>Зашифрованная переписка</small></div><span class="yzp-arrow">›</span></button>';}).join(''):'<div class="yzp-empty">Пока нет активных секретных чатов.</div>')+
        '<div class="yzp-section">Создать секретный чат</div>'+
        (candidates.length?candidates.map(x=>'<button class="yzp-row yzp-start-secret" data-chat="'+esc(x.chatId)+'" data-peer="'+esc(x.peer.id)+'"><div class="yzp-icon">＋</div><div class="yzp-grow"><b>'+esc(x.peer.display_name||x.peer.username||'Пользователь')+'</b><small>@'+esc(x.peer.username||'')+'</small></div><span class="yzp-arrow">›</span></button>').join(''):'<div class="yzp-empty">Нет подходящих личных чатов. Сначала начни обычную переписку с пользователем.</div>')+
        '<div class="yzp-warning">Секретные чаты пока работают только на устройстве, где создан ключ. Очистка данных браузера или смена устройства может лишить доступа к старой переписке.</div>');
      $('#yzpBody',root).onclick=async e=>{
        const accept=e.target.closest('[data-accept]'); if(accept){accept.disabled=true;const r=await sbc.from('secret_chat_sessions').update({status:'active',accepted_at:new Date().toISOString()}).eq('chat_id',accept.dataset.accept).eq('status','pending');if(r.error){say('Не удалось принять приглашение: '+r.error.message,'red');accept.disabled=false;}else{say('Секретный чат активирован');secretKeyCache=null;await ensureDeviceKey();await renderSecrets();}return;}
        const start=e.target.closest('.yzp-start-secret');if(start){start.disabled=true;try{await ensureDeviceKey();const r=await sbc.from('secret_chat_sessions').insert({chat_id:start.dataset.chat,created_by:me.id,peer_id:start.dataset.peer,status:'pending'});if(r.error)throw r.error;say('Приглашение отправлено');await renderSecrets();}catch(err){say('Не получилось создать: '+(err.message||err),'red');start.disabled=false;}return;}
        const openBtn=e.target.closest('.yzp-open-secret');if(openBtn){await openSecret(openBtn.dataset.chat,openBtn.dataset.peer);}
      };
    } catch(err) { setBody('<div class="yzp-empty">Не удалось загрузить секретные чаты.<small>'+esc(err.message||err)+'</small></div>'); }
  }
  async function openSecret(chatId,peerId) {
    activeSession={chatId,peerId};
    setBody('<div class="yzp-loading">Подготавливаем шифрование…</div>');
    try {
      await ensureDeviceKey();
      await deriveChatKey(chatId,peerId);
      setBody('<div class="yzp-sec-head"><button class="yzp-back" id="yzpBack">‹ Все секретные чаты</button><span>🔒 Сквозное шифрование · бета</span></div><div class="yzp-msgs" id="yzpMsgs"></div><form class="yzp-compose" id="yzpSend"><input id="yzpText" maxlength="4000" autocomplete="off" placeholder="Зашифрованное сообщение…" required><button class="yzp-primary">Отправить</button></form><div class="yzp-warning">Сообщения зашифрованы этим устройством. Нет проверки безопасности реализации и нет синхронизации ключа между устройствами.</div>');
      $('#yzpBack').onclick=()=>{if(pollTimer)clearInterval(pollTimer);pollTimer=null;secretKeyCache=null;renderSecrets();};
      $('#yzpSend').onsubmit=async e=>{
        e.preventDefault();const input=$('#yzpText');const text=input.value.trim();if(!text||!activeSession)return;
        const btn=e.submitter; if(btn)btn.disabled=true;
        try{const encrypted=await encryptText(chatId,peerId,text);const r=await getSB().from('secret_messages').insert({chat_id:chatId,sender_id:getMe().id,ciphertext:encrypted.ciphertext,iv:encrypted.iv});if(r.error)throw r.error;input.value='';await loadSecretMessages();}
        catch(err){say('Не удалось отправить: '+(err.message||err),'red');}
        finally{if(btn)btn.disabled=false;input.focus();}
      };
      await loadSecretMessages();
      pollTimer=setInterval(()=>{if(activeSession&&activeSession.chatId===chatId)loadSecretMessages();},3500);
    } catch(err) { setBody('<div class="yzp-empty">Не удалось открыть секретный чат.<small>'+esc(err.message||err)+'</small><button class="yzp-back" id="yzpBack">Назад</button></div>');$('#yzpBack').onclick=()=>renderSecrets(); }
  }
  async function loadSecretMessages() {
    const session=activeSession;if(!session)return;
    const box=$('#yzpMsgs');if(!box)return;
    const r=await getSB().from('secret_messages').select('id,sender_id,ciphertext,iv,created_at').eq('chat_id',session.chatId).order('created_at',{ascending:true}).limit(150);
    if(r.error){box.innerHTML='<div class="yzp-empty">Ошибка загрузки сообщений: '+esc(r.error.message)+'</div>';return;}
    const me=getMe();const html=[];
    for(const row of r.data||[]){
      let text='Не удалось расшифровать на этом устройстве.';
      try{text=await decryptText(session.chatId,session.peerId,row);}catch(_){}
      html.push('<div class="yzp-bubble '+(row.sender_id===me.id?'own':'')+'"><div>'+esc(text)+'</div><small>'+new Date(row.created_at).toLocaleString('ru-RU',{hour:'2-digit',minute:'2-digit'})+'</small></div>');
    }
    box.innerHTML=html.join('')||'<div class="yzp-empty">Это начало секретной переписки.</div>';
    box.scrollTop=box.scrollHeight;
  }
  async function renderApps() {
    const sbc=getSB(),me=getMe();setBody('<div class="yzp-loading">Загружаем каталог…</div>');
    try{
      const r=await sbc.from('mini_apps').select('slug,title,description,app_type,url,source_code,icon,category').eq('is_published',true).order('sort_order');
      if(r.error)throw r.error;appRows=r.data||[];
      const mine=await sbc.from('mini_app_submissions').select('id,title,status,review_note,created_at').eq('creator_id',me.id).order('created_at',{ascending:false}).limit(20);
      if(mine.error)throw mine.error;
      let pending='';
      if(me.is_admin){
        const q=await sbc.from('mini_app_submissions').select('id,slug,title,description,url,source_code,icon,category,creator_id,created_at').eq('status','pending').order('created_at',{ascending:true}).limit(50);
        if(q.error)throw q.error;
        pending='<div class="yzp-section">На проверке · '+q.data.length+'</div>'+(q.data.length?q.data.map(a=>'<article class="yzp-review-card"><div class="yzp-review-top"><span class="yzp-app-icon">'+esc(a.icon||'▦')+'</span><div><b>'+esc(a.title)+'</b><small>'+esc(a.description)+'</small></div></div><div class="yzp-review-url">'+(a.source_code?'HTML-приложение · '+a.source_code.length+' символов':esc(a.url))+'</div><div class="yzp-review-actions"><button class="yzp-primary" data-review="approve" data-id="'+esc(a.id)+'">Опубликовать</button><button class="yzp-secondary" data-review="reject" data-id="'+esc(a.id)+'">Отклонить</button></div></article>').join(''):'<div class="yzp-note">Новых заявок нет.</div>');
      }
      setBody('<div class="yzp-intro"><b>Mini Apps внутри YZITK</b><span>Создай мини-приложение прямо здесь: вставь HTML-фрагмент или отправь HTTPS-ссылку. Перед публикацией я проверю заявку.</span><button class="yzp-primary" id="yzpCreateApp">＋ Создать Mini App</button></div><div class="yzp-app-grid">'+appRows.map(a=>'<button class="yzp-app-card" data-app="'+esc(a.slug)+'"><span class="yzp-app-icon">'+esc(a.icon||'▦')+'</span><b>'+esc(a.title)+'</b><small>'+esc(a.description)+'</small><em>'+esc(a.category)+'</em></button>').join('')+'</div><div class="yzp-section">Мои заявки</div>'+(mine.data.length?mine.data.map(a=>'<div class="yzp-row"><span class="yzp-icon">▦</span><span class="yzp-grow"><b>'+esc(a.title)+'</b><small>'+({pending:'Ожидает проверки',approved:'Опубликовано',rejected:'Отклонено'}[a.status]||a.status)+(a.review_note?' · '+esc(a.review_note):'')+'</small></span></div>').join(''):'<div class="yzp-note">Ты ещё не отправлял приложения.</div>')+pending);
      $('#yzpCreateApp').onclick=()=>showAppSubmissionForm();
      $('#yzpBody',root).onclick=async e=>{
        const app=e.target.closest('[data-app]');if(app){runApp(app.dataset.app);return;}
        const review=e.target.closest('[data-review]');if(review){await reviewApp(review.dataset.id,review.dataset.review);return;}
      };
    }catch(err){setBody('<div class="yzp-empty">Каталог Mini Apps пока недоступен.<small>'+esc(err.message||err)+'</small></div>');}
  }
  function showAppSubmissionForm(){
    setBody('<div class="yzp-sec-head"><button class="yzp-back" id="yzpAppBack">‹ Каталог</button><span>Конструктор Mini App</span></div><form id="yzpAppForm" class="yzp-form"><label>Название</label><input id="yzpAppTitle" maxlength="40" required placeholder="Например, Планировщик"><label>Краткое описание</label><textarea id="yzpAppDesc" maxlength="180" placeholder="Что умеет приложение?"></textarea><label>HTTPS-ссылка (если приложение уже размещено)</label><input id="yzpAppUrl" type="url" placeholder="https://example.com"><label>Или HTML-код содержимого приложения</label><textarea id="yzpAppCode" maxlength="80000" placeholder="<div>Моя Mini App</div>\n<style>/* стили */</style>\n<script>/* логика */</script>"></textarea><label>Иконка</label><input id="yzpAppIcon" maxlength="8" value="▦"><label>Категория</label><input id="yzpAppCategory" maxlength="30" value="Инструменты"><button class="yzp-primary" type="submit">Отправить на проверку</button><div class="yzp-note">Выбери только один способ: ссылка или HTML-код. Код запускается в изолированном окне без доступа к аккаунту, чатам, локальному хранилищу и сетевым запросам. Разрешены HTML, CSS и встроенный JavaScript.</div></form>');
    $('#yzpAppBack').onclick=renderApps;
    $('#yzpAppForm').onsubmit=async e=>{
      e.preventDefault();const title=$('#yzpAppTitle').value.trim(),desc=$('#yzpAppDesc').value.trim(),raw=$('#yzpAppUrl').value.trim(),source=$('#yzpAppCode').value.trim(),icon=$('#yzpAppIcon').value.trim()||'▦',category=$('#yzpAppCategory').value.trim()||'Разное';
      if((!raw&&!source)||(raw&&source)){say('Укажи либо HTTPS-ссылку, либо HTML-код','red');return;}
      let url=null;if(raw){try{url=new URL(raw);if(url.protocol!=='https:'||url.username||url.password)throw Error();}catch(_){say('Нужна корректная HTTPS-ссылка','red');return;}}
      if(source.length>80000){say('Код слишком большой: максимум 80 000 символов','red');return;}
      const slug=(title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,28)||'mini-app')+'-'+crypto.randomUUID().slice(0,6);
      const btn=e.submitter;if(btn)btn.disabled=true;
      try{const r=await getSB().from('mini_app_submissions').insert({creator_id:getMe().id,slug,title,description:desc,url:url?url.href:null,source_code:source||null,icon,category});if(r.error)throw r.error;say('Заявка отправлена на проверку');await renderApps();}
      catch(err){say('Не удалось отправить: '+(err.message||err),'red');if(btn)btn.disabled=false;}
    };
  }
  async function reviewApp(id,action){
    if(!getMe()?.is_admin)return;
    try{
      const sbc=getSB(),q=await sbc.from('mini_app_submissions').select('id,slug,title,description,url,source_code,icon,category').eq('id',id).single();if(q.error)throw q.error;
      if(action==='approve'){
        const ins=await sbc.from('mini_apps').insert({slug:q.data.slug,title:q.data.title,description:q.data.description,app_type:q.data.source_code?'code':'web',url:q.data.url,source_code:q.data.source_code,icon:q.data.icon,category:q.data.category,is_published:true,sort_order:100});
        if(ins.error)throw ins.error;
      }
      const upd=await sbc.from('mini_app_submissions').update({status:action==='approve'?'approved':'rejected',reviewed_at:new Date().toISOString(),review_note:action==='reject'?'Не прошла проверку безопасности':null}).eq('id',id);
      if(upd.error)throw upd.error;say(action==='approve'?'Mini App опубликована':'Заявка отклонена');await renderApps();
    }catch(err){say('Ошибка проверки: '+(err.message||err),'red');}
  }
  function runApp(slug) {
    const app=appRows.find(x=>x.slug===slug);if(!app)return;
    if(app.app_type==='code'){
      setBody('<div class="yzp-sec-head"><button class="yzp-back" id="yzpAppBack">‹ Каталог</button><span>'+esc(app.title)+'</span></div><iframe id="yzpCodeFrame" class="yzp-app-frame" title="'+esc(app.title)+'" sandbox="allow-scripts"></iframe><div class="yzp-note">Код выполняется в изолированной среде без доступа к данным YZITK и сети.</div>');
      const csp="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'\">";
      $('#yzpCodeFrame').srcdoc='<!doctype html><html><head><meta charset="utf-8">'+csp+'<meta name="viewport" content="width=device-width,initial-scale=1"></head><body>'+String(app.source_code||'')+'</body></html>';
      $('#yzpAppBack').onclick=renderApps;return;
    }
    if(app.app_type==='web'){
      setBody('<div class="yzp-sec-head"><button class="yzp-back" id="yzpAppBack">‹ Каталог</button><span>'+esc(app.title)+'</span></div><iframe class="yzp-app-frame" title="'+esc(app.title)+'" src="'+esc(app.url)+'" sandbox="allow-scripts allow-forms" referrerpolicy="no-referrer"></iframe><div class="yzp-note">Внешняя Mini App работает в изолированном окне. Не вводи в сторонних приложениях пароль от YZITK.</div>');
      $('#yzpAppBack').onclick=renderApps;return;
    }
    if(app.app_type==='notes'){
      const key='yzitk_notes_'+(getMe()?.id||'guest');
      setBody('<div class="yzp-sec-head"><button class="yzp-back" id="yzpAppBack">‹ Каталог</button><span>Личный блокнот</span></div><textarea class="yzp-notes" id="yzpNotes" placeholder="Запиши идею, ссылку или заметку…"></textarea><div class="yzp-note">Заметки хранятся только в этом браузере и не синхронизируются между устройствами.</div>');
      $('#yzpNotes').value=localStorage.getItem(key)||'';$('#yzpNotes').oninput=e=>localStorage.setItem(key,e.target.value);$('#yzpAppBack').onclick=renderApps;return;
    }
    if(app.app_type==='calculator'){
      setBody('<div class="yzp-sec-head"><button class="yzp-back" id="yzpAppBack">‹ Каталог</button><span>Калькулятор</span></div><input class="yzp-calc-display" id="yzpCalc" inputmode="decimal" placeholder="0" readonly><div class="yzp-calc-grid">'+['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','⌫','+','C','(',')','='].map(x=>'<button type="button" data-calc="'+x+'">'+x+'</button>').join('')+'</div>');
      const input=$('#yzpCalc');$('#yzpAppBack').onclick=renderApps;
      $('#yzpBody').onclick=e=>{const b=e.target.closest('[data-calc]');if(!b)return;const v=b.dataset.calc;if(v==='C')input.value='';else if(v==='⌫')input.value=input.value.slice(0,-1);else if(v==='='){try{input.value=calcSafe(input.value);}catch(_){input.value='Ошибка';}}else input.value+=({'×':'*','÷':'/','−':'-'}[v]||v);};
    }
  }
  function calcSafe(s) {
    s=String(s).replace(/\s/g,'');if(!s||!/^[0-9+\-*/().]+$/.test(s)||s.length>80)throw Error('bad');
    let i=0;
    function expr(){let v=term();while(s[i]==='+'||s[i]==='-'){const op=s[i++],n=term();v=op==='+'?v+n:v-n;}return v;}
    function term(){let v=factor();while(s[i]==='*'||s[i]==='/'){const op=s[i++],n=factor();if(op==='/'&&n===0)throw Error('zero');v=op==='*'?v*n:v/n;}return v;}
    function factor(){if(s[i]==='+'){i++;return factor();}if(s[i]==='-'){i++;return -factor();}if(s[i]==='('){i++;const v=expr();if(s[i++]!==')')throw Error('paren');return v;}const m=s.slice(i).match(/^(?:\d+(?:\.\d*)?|\.\d+)/);if(!m)throw Error('number');i+=m[0].length;return Number(m[0]);}
    const result=expr();if(i!==s.length||!Number.isFinite(result))throw Error('invalid');return String(Number(result.toPrecision(12)));
  }
  function premiumV2Styles() {
    if ($('#yzpUltraStyle')) return;
    const s=document.createElement('style');s.id='yzpUltraStyle';
    s.textContent=[
      '.uz-premium{display:grid;gap:13px;color:var(--tx)}',
      '.uz-hero{position:relative;overflow:hidden;padding:22px 16px;border:1px solid rgba(238,197,91,.38);border-radius:20px;text-align:center;background:radial-gradient(ellipse at 50% -20%,rgba(244,206,105,.24),transparent 66%),linear-gradient(145deg,#17271c,#09120c)}',
      '.uz-hero:after{content:"";position:absolute;width:170px;height:170px;border:1px solid #e8c66b22;border-radius:50%;left:50%;top:-120px;transform:translateX(-50%);box-shadow:0 0 0 20px #e8c66b08,0 0 0 40px #e8c66b05}',
      '.uz-symbol{position:relative;font-size:38px;line-height:1.2;color:#f0d17a;text-shadow:0 0 24px #e9c66c88}',
      '.uz-wordmark{position:relative;margin-top:7px;font-size:23px;font-weight:950;letter-spacing:.11em;color:#f7f2e4}.uz-wordmark span{color:#e9c66c}',
      '.uz-tagline{position:relative;color:#aab8ad;font-size:11px;margin-top:7px}',
      '.uz-status{position:relative;display:inline-flex;margin-top:14px;padding:7px 12px;border:1px solid #ffffff25;border-radius:99px;color:#c3d0c5;font-size:10px;font-weight:850;letter-spacing:.08em}.uz-status.active{border-color:#e9c66c88;color:#ffe8a6;background:#e9c66c12}',
      '.uz-balance{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 15px;border:1px solid var(--line);border-radius:15px;background:rgba(255,255,255,.025)}.uz-balance span{font-size:12px;color:var(--mut)}.uz-balance b{font:800 17px var(--mono);color:#f0d17a}',
      '.uz-plan{padding:15px;border:1px solid rgba(233,198,108,.38);border-radius:16px;background:linear-gradient(135deg,rgba(233,198,108,.09),rgba(255,255,255,.018))}.uz-plan-top{display:flex;align-items:center;justify-content:space-between;gap:10px}.uz-plan-title{font-size:14px;font-weight:900}.uz-plan-price{font-size:15px;font-weight:950;color:#ffe6a0;white-space:nowrap}.uz-plan small{display:block;color:var(--mut);font-size:11px;line-height:1.5;margin-top:5px}',
      '.uz-buy{width:100%;margin-top:13px;padding:13px;border:0;border-radius:12px;background:linear-gradient(135deg,#f3d982,#c99a3b);color:#201908;font-weight:950;font-size:13px}.uz-buy:disabled{opacity:.42}',
      '.uz-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;padding:5px;border:1px solid var(--line);border-radius:14px;background:rgba(255,255,255,.018)}.uz-tab{min-width:0;padding:10px 4px;border:1px solid transparent;border-radius:10px;background:transparent;color:var(--mut);font-size:10px;font-weight:850}.uz-tab.on{border-color:rgba(233,198,108,.42);background:rgba(233,198,108,.12);color:#ffe7a0}',
      '.uz-section-title{font-size:10px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;color:#d9bd75;margin:3px 1px 9px}',
      '.uz-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}',
      '.uz-feature{display:flex;align-items:flex-start;gap:10px;min-width:0;padding:12px;border:1px solid var(--line);border-radius:14px;background:rgba(255,255,255,.018);color:var(--tx);text-align:left}.uz-feature:disabled{opacity:.45}.uz-feature-icon{width:36px;height:36px;flex:none;display:grid;place-items:center;border-radius:11px;background:rgba(233,198,108,.12);font-size:18px}.uz-feature-copy{display:grid;gap:4px;min-width:0}.uz-feature-copy b{font-size:11px}.uz-feature-copy small{font-size:10px;line-height:1.4;color:var(--mut)}',
      '.uz-row{display:flex;align-items:center;gap:10px;padding:12px;border:1px solid var(--line);border-radius:13px;background:rgba(255,255,255,.018);margin:7px 0}.uz-row-icon{font-size:21px;width:28px;text-align:center}.uz-row-copy{flex:1;min-width:0}.uz-row-copy b{display:block;font-size:12px}.uz-row-copy small{display:block;margin-top:3px;font-size:10px;line-height:1.4;color:var(--mut)}',
      '.uz-action{width:100%;padding:12px;border:1px solid rgba(233,198,108,.42);border-radius:12px;background:rgba(233,198,108,.09);color:#ffe7a0;font-size:12px;font-weight:900}.uz-back{border:0;background:transparent;color:var(--neon);font-size:12px;font-weight:800;padding:5px 0 9px}.uz-note{font-size:10px;line-height:1.55;color:var(--mut)}.uz-locked{padding:18px;text-align:center;border:1px dashed rgba(233,198,108,.35);border-radius:15px;color:var(--mut);font-size:12px;line-height:1.6}',
      '@media(max-width:390px){.uz-grid{grid-template-columns:1fr}.uz-tab{font-size:9px;padding:9px 2px}.uz-plan-top{align-items:flex-start;flex-direction:column}}'
    ].join('');
    document.head.appendChild(s);
  }

  async function renderPremium() {
    const me=getMe(),sbc=getSB();
    if(!me||!sbc){setBody('<div class="yzp-empty">Войди в аккаунт, чтобы открыть ULTRA YZITK.</div>');return;}
    premiumV2Styles();
    title('ULTRA YZITK');
    setBody('<div class="yzp-loading">Загружаем ULTRA YZITK…</div>');
    try {
      const [sub,wallet,profile,catalog]=await Promise.all([
        sbc.from('premium_subscriptions').select('plan,status,starts_at,expires_at').eq('user_id',me.id).maybeSingle(),
        sbc.from('prime_wallets').select('balance').eq('user_id',me.id).maybeSingle(),
        sbc.from('profiles').select('premium_emoji,premium_frame,premium_cover,premium_status,premium_chat_theme,premium_sound').eq('id',me.id).maybeSingle(),
        sbc.from('premium_emoji_catalog').select('code,emoji,label').eq('active',true).order('sort_order')
      ]);
      if(sub.error)throw sub.error;
      if(wallet.error)throw wallet.error;
      if(profile.error)throw profile.error;
      const active=!!(sub.data&&sub.data.status==='active'&&sub.data.expires_at&&new Date(sub.data.expires_at)>new Date());
      const expires=active?new Date(sub.data.expires_at).toLocaleDateString('ru-RU'):'';
      const balance=Number(wallet.data&&wallet.data.balance||0);
      const enough=balance>=1000;
      const prefs=profile.data||{};
      const emojiCount=(catalog.data||[]).length;
      let page='home';

      const header=()=>'<section class="uz-hero"><div class="uz-symbol">✦</div><div class="uz-wordmark">ULTRA <span>YZITK</span></div><div class="uz-tagline">Больше стиля. Больше индивидуальности. Твой мессенджер.</div><span class="uz-status '+(active?'active':'')+'">'+(active?'АКТИВНА · ДО '+esc(expires):'ПОДПИСКА НЕ АКТИВНА')+'</span></section>';
      const balanceCard=()=>'<section class="uz-balance"><span>Твой баланс TIX</span><b>'+balance.toLocaleString('ru-RU')+' TIX</b></section>';
      const planCard=()=>'<section class="uz-plan"><div class="uz-plan-top"><div class="uz-plan-title">'+(active?'Продление ULTRA YZITK':'ULTRA YZITK на 30 дней')+'</div><div class="uz-plan-price">1 000 TIX</div></div><small>'+(active?'Новые 30 дней добавятся к текущему сроку подписки.':'Одна подписка открывает все доступные функции оформления и персонализации.')+'</small><button class="uz-buy" id="uzBuy" '+(!enough?'disabled':'')+'>'+(active?'Продлить на 30 дней':'Оформить ULTRA YZITK')+'</button><div class="uz-note" style="margin-top:8px">'+(enough?'Перед списанием TIX появится отдельное подтверждение.':('Не хватает '+(1000-balance).toLocaleString('ru-RU')+' TIX.'))+'</div></section>';
      const tabs=()=>'<nav class="uz-tabs"><button class="uz-tab '+(page==='home'?'on':'')+'" data-uztab="home">Обзор</button><button class="uz-tab '+(page==='emoji'?'on':'')+'" data-uztab="emoji">Эмодзи</button><button class="uz-tab '+(page==='style'?'on':'')+'" data-uztab="style">Профиль</button><button class="uz-tab '+(page==='benefits'?'on':'')+'" data-uztab="benefits">Функции</button></nav>';
      const feature=(icon,name,desc,target)=>'<button class="uz-feature" data-uztab="'+target+'" '+(!active?'disabled':'')+'><span class="uz-feature-icon">'+icon+'</span><span class="uz-feature-copy"><b>'+name+'</b><small>'+desc+'</small></span></button>';
      const locked=()=>'<div class="uz-locked">✦ Этот раздел доступен с активной подпиской ULTRA YZITK.<br>Оформи подписку в разделе «Обзор».</div>';
      function draw(next) {
        page=next||'home';
        let content='';
        if(page==='home'){
          content=header()+balanceCard()+planCard()+
            '<div class="uz-section-title">Твой центр персонализации</div><div class="uz-grid">'+
            feature('✨','Эмодзи у ника',emojiCount+' значков для твоего профиля','emoji')+
            feature('🖼️','Профиль и оформление','Рамки, обложки и статусы','style')+
            feature('🎨','Темы приложения','Выбери цвет и атмосферу интерфейса','style')+
            feature('🔔','Звуки уведомлений','Персональные звуковые варианты','style')+
            feature('💬','Расширенные реакции','12 дополнительных реакций в сообщениях','reactions')+
            '</div><div class="uz-note">Доступность функций определяется активной подпиской. Покупка проводится сервером и списывает TIX только после твоего подтверждения.</div>';
        } else if(page==='emoji'){
          content='<button class="uz-back" data-uztab="home">← Назад к обзору</button><div class="uz-section-title">Эмодзи-статусы</div>'+
            (active?'<div class="uz-row"><span class="uz-row-icon">✦</span><span class="uz-row-copy"><b>Твой значок у ника</b><small>'+(prefs.premium_emoji?esc(((catalog.data||[]).find(x=>x.code===prefs.premium_emoji)||{}).emoji||'Выбран'):'Пока не выбран')+'</small></span></div><button class="uz-action" id="uzOpenEmoji">Открыть коллекцию · '+emojiCount+' значков</button><p class="uz-note">Выбранный значок отображается рядом с именем в поддерживаемых списках чатов и профиле.</p>':locked());
        } else if(page==='reactions'){
          content='<button class="uz-back" data-uztab="home">← Назад к обзору</button><div class="uz-section-title">Реакции ULTRA</div>'+
            (active?'<div class="uz-row"><span class="uz-row-icon">💬</span><span class="uz-row-copy"><b>Расширенная коллекция</b><small>12 дополнительных реакций доступны прямо под сообщениями.</small></span></div><div class="uz-grid">'+['🥰','🤩','💯','👑','💎','✨','🚀','🦋','🐉','🌈','🪐','👻'].map(x=>'<div class="uz-feature"><span class="uz-feature-icon">'+x+'</span><span class="uz-feature-copy"><b>'+x+'</b><small>Реакция ULTRA</small></span></div>').join('')+'</div><p class="uz-note">Открой любой чат и нажми «＋» под сообщением. Расширенные реакции также проверяются сервером.</p>':locked());
        } else if(page==='style'){
          content='<button class="uz-back" data-uztab="home">← Назад к обзору</button><div class="uz-section-title">Профиль и оформление</div>'+
            (active?'<div class="uz-row"><span class="uz-row-icon">🖼️</span><span class="uz-row-copy"><b>Рамка аватара</b><small>'+esc(prefs.premium_frame||'Не выбрана')+'</small></span></div>'+
            '<div class="uz-row"><span class="uz-row-icon">🌌</span><span class="uz-row-copy"><b>Обложка профиля</b><small>'+esc(prefs.premium_cover||'Не выбрана')+'</small></span></div>'+
            '<div class="uz-row"><span class="uz-row-icon">✨</span><span class="uz-row-copy"><b>Статус возле имени</b><small>'+esc(prefs.premium_status||'Не выбран')+'</small></span></div>'+
            '<div class="uz-row"><span class="uz-row-icon">🎨</span><span class="uz-row-copy"><b>Тема приложения</b><small>'+esc(prefs.premium_chat_theme||'Классическая')+'</small></span></div>'+
            '<div class="uz-row"><span class="uz-row-icon">🔔</span><span class="uz-row-copy"><b>Звук уведомлений</b><small>'+esc(prefs.premium_sound||'Стандартный')+'</small></span></div>'+
            '<button class="uz-action" id="uzOpenStyle">Настроить оформление</button>':locked());
        } else {
          content='<button class="uz-back" data-uztab="home">← Назад к обзору</button><div class="uz-section-title">Возможности ULTRA YZITK</div>'+
            '<div class="uz-row"><span class="uz-row-icon">👑</span><span class="uz-row-copy"><b>Значок ULTRA у профиля</b><small>Показывает, что у тебя активна подписка.</small></span></div>'+
            '<div class="uz-row"><span class="uz-row-icon">✨</span><span class="uz-row-copy"><b>Коллекция эмодзи</b><small>Уникальные значки возле ника с выбором из каталога.</small></span></div>'+
            '<div class="uz-row"><span class="uz-row-icon">🖼️</span><span class="uz-row-copy"><b>Оформление профиля</b><small>Рамки аватара, обложки и статус.</small></span></div>'+
            '<div class="uz-row"><span class="uz-row-icon">🎨</span><span class="uz-row-copy"><b>Темы интерфейса</b><small>Дополнительные цветовые оформления.</small></span></div>'+
            '<div class="uz-row"><span class="uz-row-icon">🔔</span><span class="uz-row-copy"><b>Звуки уведомлений</b><small>Выбор звуков с предварительным прослушиванием.</small></span></div>'+
            '<div class="uz-row"><span class="uz-row-icon">💬</span><span class="uz-row-copy"><b>Расширенные реакции ULTRA</b><small>12 дополнительных реакций в сообщениях; доступ проверяется подпиской на сервере.</small></span></div>'+
            '<div class="uz-row"><span class="uz-row-icon">🧩</span><span class="uz-row-copy"><b>Стикер-паки</b><small>Каталог и отправка стикеров ещё требуют отдельной интеграции с чатом.</small></span></div>'+
            '<div class="uz-note">Не включаю в список готовых преимуществ увеличение лимита загрузки, расшифровку голосовых или ускорение скачивания: эти возможности требуют отдельных изменений сервера и хранилища.</div>';
        }
        setBody('<div class="uz-premium">'+tabs()+content+'</div>');
        const host=$('#yzpBody',shell());
        host.querySelectorAll('[data-uztab]').forEach(b=>b.onclick=()=>draw(b.dataset.uztab));
        const emojiBtn=$('#uzOpenEmoji',host);
        if(emojiBtn)emojiBtn.onclick=()=>window.YZITKPremiumEmoji?window.YZITKPremiumEmoji.openPicker():say('Модуль эмодзи не загрузился','red');
        const styleBtn=$('#uzOpenStyle',host);
        if(styleBtn)styleBtn.onclick=()=>window.YZITKPremiumPlus?window.YZITKPremiumPlus.openSettings():say('Модуль оформления не загрузился','red');
        const buy=$('#uzBuy',host);
        if(buy)buy.onclick=async()=>{
          if(!window.confirm('Списать 1 000 TIX за 30 дней ULTRA YZITK?'))return;
          buy.disabled=true;buy.textContent='Обрабатываем покупку…';
          try{
            const purchase=await sbc.rpc('purchase_yzitk_premium',{p_months:1});
            if(purchase.error)throw purchase.error;
            if(!purchase.data||purchase.data.ok!==true)throw new Error((purchase.data&&purchase.data.error)||'Сервер не подтвердил покупку');
            say('ULTRA YZITK активирован на 30 дней!');
            if(window.YZITKPremiumEmoji)await window.YZITKPremiumEmoji.refresh();
            if(window.YZITKPremiumPlus)await window.YZITKPremiumPlus.refresh();
            await renderPremium();
          }catch(err){say('Покупка не прошла: '+(err.message||err),'red');await renderPremium();}
        };
      }
      draw('home');
    }catch(err){setBody('<div class="yzp-empty">Не удалось загрузить ULTRA YZITK.<small>'+esc(err.message||err)+'</small></div>');}
  }

  function addSecretMenuItem() {
    const menu=$('#chatMenu');if(!menu)return;
    if(!menu.querySelector('[data-act="secret-chats"]')){
      const item=document.createElement('button');item.type='button';item.className='menu-i menu-platform';item.dataset.act='secret-chats';item.innerHTML='<span class="menu-platform-icon">🔒</span><span><b>Секретные чаты</b><small>Личная переписка с шифрованием</small></span>';
      const divider=document.createElement('div');divider.className='menu-divider';
      menu.insertBefore(divider,menu.firstChild);menu.insertBefore(item,divider);
    }
    if(menu.dataset.secretBound!=='1'){
      menu.dataset.secretBound='1';
      menu.addEventListener('click',e=>{
        const item=e.target.closest('[data-act="secret-chats"]');if(!item)return;
        e.preventDefault();e.stopImmediatePropagation();menu.classList.remove('open');open('secret');
      },true);
    }
  }
  function bindPremiumShortcut() {
    // Capture the tap before other app-level handlers can swallow it.
    if(!document.documentElement.dataset.yzitkPremiumCapture){
      document.documentElement.dataset.yzitkPremiumCapture='1';
      document.addEventListener('click',e=>{
        const shortcut=e.target && e.target.closest ? e.target.closest('#yzpPremiumShortcut') : null;
        if(!shortcut) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        open('premium');
      },true);
    }
    const shortcut=$('#yzpPremiumShortcut');
    if(!shortcut || shortcut.dataset.platformBound==='1') return;
    shortcut.dataset.platformBound='1';
    shortcut.onclick=e=>{e.preventDefault();open('premium');};
  }
  function boot() {
    addSecretMenuItem();
    bindPremiumShortcut();
    const obs=new MutationObserver(()=>{addSecretMenuItem();bindPremiumShortcut();});
    obs.observe(document.body,{childList:true,subtree:true});
    const hub=$('#btnPlatform');
    if(hub&&hub.dataset.bound!=='1'){hub.dataset.bound='1';hub.addEventListener('click',()=>open('apps'));}
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root&&root.classList.contains('open'))close();});
  }
  window.YZITKPlatform={open,openPremium:()=>open('premium'),close,refresh:()=>showTab(activeTab)};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})();