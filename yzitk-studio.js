/* YZITK Studio: expose profile customization in the profile header */
(function(){
 'use strict';
 function add(){
  const ov=document.getElementById('profileOverlay');
  if(!ov||!ov.classList.contains('open'))return;
  const head=ov.querySelector('.m-head');if(!head)return;
  if(head.querySelector('#yzitkProfileStudioBtn'))return;
  const btn=document.createElement('button');
  btn.type='button';btn.id='yzitkProfileStudioBtn';btn.className='yzgp-head-action';
  btn.textContent='✦ Оформление';
  btn.addEventListener('click',function(){
   if(window.YZITKGlassProfile&&typeof window.YZITKGlassProfile.open==='function')window.YZITKGlassProfile.open();
   else if(typeof toast==='function')toast('Конструктор профиля пока не загрузился','red');
  });
  const close=head.querySelector('[data-close]');
  if(close)head.insertBefore(btn,close);else head.appendChild(btn);
 }
 const style=document.createElement('style');style.textContent='#yzitkProfileStudioBtn{margin-left:auto;margin-right:8px;padding:9px 12px;border-radius:12px;border:1px solid rgba(169,200,255,.28);background:rgba(169,200,255,.1);color:#e4edff;font:800 12px var(--font);cursor:pointer;white-space:nowrap}#yzitkProfileStudioBtn:active{transform:scale(.97)}#profileOverlay .m-head{display:flex;align-items:center;gap:8px}';document.head.appendChild(style);
 const mo=new MutationObserver(add);
 function start(){const ov=document.getElementById('profileOverlay');if(ov)mo.observe(ov,{attributes:true,attributeFilter:['class'],childList:true,subtree:true});add()}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 document.addEventListener('click',e=>{if(e.target.closest('#meCard'))setTimeout(add,80)});
})();
