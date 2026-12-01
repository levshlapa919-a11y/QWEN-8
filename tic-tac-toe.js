/* YZITK Tic-Tac-Toe: game events are stored as ordinary chat messages. */
(function(){
 'use strict';
 const Q=s=>document.querySelector(s), esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const PREFIX='[[ttt|';
 let channel=null, refreshTimer=null;
 const parse=c=>{const m=String(c||'').match(/^\[\[ttt\|([a-f0-9-]{36})\|(start|join|move)\|?(\d)?\]\]$/i);return m?{id:m[1],kind:m[2],cell:m[3]==null?null:+m[3]}:null;};
 const oldHTML=window.msgHTML;
 if(typeof oldHTML==='function') window.msgHTML=function(m,chat){
   const p=parse(m&&m.content);
   if(p&&p.kind==='start') return '<div class="msg '+(m.sender_id===ME.id?'own':'')+'" data-id="'+esc(m.id)+'"><div class="bubble ttt-bubble"><div class="ttt-game" data-ttt="'+esc(p.id)+'"><div class="ttt-loading">Загружаем игру…</div></div><div class="m-time">'+(typeof fmtHM==='function'?fmtHM(m.created_at):'')+'</div></div></div>';
   if(p) return '<div class="ttt-event-hidden" aria-hidden="true"></div>';
   return oldHTML(m,chat);
 };
 function styles(){if(Q('#tttStyles'))return;const s=document.createElement('style');s.id='tttStyles';s.textContent=`
 .ttt-bubble{min-width:min(270px,72vw);max-width:330px}.ttt-game{width:100%;min-width:220px;color:var(--tx)}.ttt-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.ttt-title{font-weight:800;font-size:14px}.ttt-status{font-size:11px;color:var(--mut);margin:7px 0 10px;min-height:16px}.ttt-board{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:252px;margin:0 auto}.ttt-cell{aspect-ratio:1;border:1px solid var(--line);border-radius:12px;background:var(--p2);color:var(--tx);font-size:clamp(28px,8vw,40px);font-weight:900;display:grid;place-items:center;min-width:0}.ttt-cell:disabled{opacity:1}.ttt-cell.x{color:var(--neon)}.ttt-cell.o{color:#69aaff}.ttt-actions{display:flex;gap:7px;justify-content:center;margin-top:10px}.ttt-btn{border:1px solid var(--line);border-radius:10px;padding:8px 12px;background:var(--p2);color:var(--tx);font-weight:700;font-size:12px}.ttt-btn.primary{background:var(--neon);color:var(--p1);border-color:transparent}.ttt-event-hidden{display:none!important}.ttt-loading{font-size:12px;color:var(--mut);padding:10px}`;document.head.appendChild(s);}
 async function events(id){const r=await sb.from('messages').select('id,content,sender_id,created_at').eq('chat_id',CURRENT).like('content','[[ttt|'+id+'|%').order('created_at',{ascending:true}).limit(30);if(r.error)throw r.error;return r.data||[];}
 function derive(rows){
   const start=rows.find(x=>parse(x.content)?.kind==='start');if(!start)return null;
   const creator=start.sender_id, join=rows.find(x=>{const p=parse(x.content);return p&&p.kind==='join'&&x.sender_id!==creator;});
   const opponent=join&&join.sender_id, players=[creator,opponent].filter(Boolean), board=Array(9).fill(''), moves=[];
   rows.forEach(x=>{const p=parse(x.content);if(!p||p.kind!=='move'||!players.includes(x.sender_id)||p.cell==null||p.cell<0||p.cell>8)return;moves.push({user:x.sender_id,cell:p.cell});});
   let win=null,valid=[];
   for(const m of moves){if(board[m.cell]||win||valid.length>=9)continue;const expected=valid.length%2===0?creator:opponent;if(!opponent||m.user!==expected)continue;board[m.cell]=m.user===creator?'X':'O';valid.push(m);const w=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]].find(a=>a.every(i=>board[i]===board[a[0]]));if(w)win=m.user;}
   return {creator,opponent,board,turn:valid.length%2===0?creator:opponent,win,draw:!win&&valid.length===9,started:start.created_at};
 }
 async function paint(el){
   if(!el.isConnected||typeof ME==='undefined'||!ME||typeof CURRENT==='undefined'||!CURRENT)return;
   const id=el.dataset.ttt;let rows,s;try{rows=await events(id);s=derive(rows);}catch(e){el.innerHTML='<div class="ttt-status">Не удалось загрузить игру</div>';return;}if(!s){el.textContent='Игра недоступна';return;}
   const me=ME.id,joined=!!s.opponent,isPlayer=me===s.creator||me===s.opponent,turn=me===s.turn&&!s.win&&!s.draw;
   let status=!joined?'Ожидаем второго игрока':s.win?'Победил '+(s.win===s.creator?'❌':'⭕'):s.draw?'Ничья':s.turn===me?'Твой ход':(s.turn===s.creator?'Ход ❌':'Ход ⭕');
   const board=s.board.map((v,i)=>'<button class="ttt-cell '+(v==='X'?'x':v==='O'?'o':'')+'" data-cell="'+i+'" '+(v||!turn?'disabled':'')+'>'+v+'</button>').join('');
   el.innerHTML='<div class="ttt-head"><div class="ttt-title">⭕ Крестики-нолики</div><small>'+(joined?'1 на 1':'Ожидание')+'</small></div><div class="ttt-board">'+board+'</div><div class="ttt-status">'+esc(status)+'</div><div class="ttt-actions">'+(!joined&&me!==s.creator?'<button class="ttt-btn primary" data-join>Принять игру</button>':'')+(s.win||s.draw?'<button class="ttt-btn" data-rematch>Новая игра</button>':'')+'</div>';
   el.dataset.state=JSON.stringify(s);
 }
 async function send(content){const r=await sb.from('messages').insert({chat_id:CURRENT,sender_id:ME.id,content});if(r.error)throw r.error;}
 async function start(){if(!CURRENT||!ME)return;const id=crypto.randomUUID();try{await send(PREFIX+id+'|start]]');}catch(e){toast('Не удалось создать игру','red');}}
 async function refresh(){document.querySelectorAll('.ttt-game').forEach(paint);}
 function debounce(){clearTimeout(refreshTimer);refreshTimer=setTimeout(refresh,180);}
 function setupRealtime(){if(channel)sb.removeChannel(channel);channel=sb.channel('yzitk-ttt-'+ME.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},e=>{if(e.new&&e.new.chat_id===CURRENT&&String(e.new.content||'').startsWith(PREFIX))debounce();}).subscribe();}
 document.addEventListener('click',async e=>{
   const cell=e.target.closest('[data-cell]'),join=e.target.closest('[data-join]'),again=e.target.closest('[data-rematch]');
   if(!cell&&!join&&!again)return;const game=(e.target.closest('.ttt-game'));if(!game)return;
   const id=game.dataset.ttt;try{
     if(join){join.disabled=true;await send(PREFIX+id+'|join]]');}
     else if(cell){cell.disabled=true;await send(PREFIX+id+'|move|'+cell.dataset.cell+']]');}
     else if(again){await start();}
     debounce();
   }catch(err){toast('Не удалось отправить ход','red');}
 });
 document.addEventListener('keydown',e=>{if(e.target&&e.target.id==='msgInput'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){const v=e.target.value.trim().toLowerCase();if(v==='/ttt'||v==='/крестики'){e.preventDefault();e.stopImmediatePropagation();e.target.value='';e.target.dispatchEvent(new Event('input',{bubbles:true}));start();}}},true);
 document.addEventListener('click',e=>{if(e.target.closest('#sendBtn')&&Q('#msgInput')&&['/ttt','/крестики'].includes(Q('#msgInput').value.trim().toLowerCase())){e.preventDefault();e.stopImmediatePropagation();Q('#msgInput').value='';start();}},true);
 const oldOpen=window.openChat;if(typeof oldOpen==='function')window.openChat=async function(id){const r=await oldOpen.apply(this,arguments);setTimeout(refresh,300);return r;};
 const mo=new MutationObserver(debounce);mo.observe(document.body,{childList:true,subtree:true});
 const boot=setInterval(()=>{if(typeof ME!=='undefined'&&ME&&typeof sb!=='undefined'&&sb&&Q('#app')&&!Q('#app').classList.contains('hidden')){clearInterval(boot);styles();setupRealtime();refresh();}},500);
 window.YZITK_TTT={start,refresh};
})();