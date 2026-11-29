/* Independent interaction polish for the rebuilt messenger shell */
(function(){
'use strict';
const $=s=>document.querySelector(s);
const safe=(fn)=>{try{return fn()}catch(e){return null}};
function wireCreateShortcuts(){
 const top=$('#s2Top .tb'); if(!top||top.dataset.rebuild)return; top.dataset.rebuild='1';
 const add=(label,kind,svg)=>{const b=document.createElement('button');b.type='button';b.className='tg-quick-create';b.dataset.quickCreate=kind;b.title=label;b.setAttribute('aria-label',label);b.innerHTML=svg;top.insertBefore(b,top.querySelector('#s2Plus'));};
 add('Создать группу','group','<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3.2"/><path d="M3 20v-1.5a6 6 0 0 1 12 0V20M17 8h5m-2.5-2.5v5"/></svg>');
 add('Создать канал','channel','<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v14H4zM7 9h10M7 13h7M7 17h4"/></svg>');
 top.addEventListener('click',e=>{const b=e.target.closest('[data-quick-create]');if(!b)return;e.preventDefault();e.stopPropagation();if(b.dataset.quickCreate==='group')safe(()=>$ ('#btnNewGroup').click());else safe(()=>window.F4&&window.F4.channels());},true);
}
function reduceSendWork(){
 const input=$('#msgInput'); if(!input||input.dataset.rebuild)return;input.dataset.rebuild='1';
 // Keep the existing optimistic send pipeline; avoid expensive textarea layout churn.
 input.addEventListener('input',()=>{input.style.height='';input.style.height=Math.min(input.scrollHeight,140)+'px';},{passive:true});
}
function boot(){wireCreateShortcuts();reduceSendWork();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
new MutationObserver(()=>{if(!$('#s2Top')?.dataset.rebuild)wireCreateShortcuts();}).observe(document.documentElement,{childList:true,subtree:true});
})();