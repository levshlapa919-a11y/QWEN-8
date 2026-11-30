/* YZITK Glass custom profile editor — local visual preferences only */
(function(){
 'use strict';
 const KEY='yzitk_glass_profile_v1';
 const $=(s,r)=> (r||document).querySelector(s);
 const defaults={accent:'#a8c7ff',cover:'',blur:22,radius:24};
 function read(){try{return Object.assign({},defaults,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){return {...defaults}}}
 function apply(v){
  const root=document.documentElement;
  root.style.setProperty('--glass-accent',v.accent);
  root.style.setProperty('--glass-blur',Math.max(8,Math.min(32,+v.blur||22))+'px');
  root.style.setProperty('--glass-radius',Math.max(12,Math.min(34,+v.radius||24))+'px');
  root.style.setProperty('--accent',v.accent);root.style.setProperty('--neon',v.accent);
  const cover=v.cover&&/^https:\/\//i.test(v.cover)?'url("'+v.cover.replace(/["\\]/g,'')+'")':'radial-gradient(circle at 78% 18%,rgba(168,199,255,.42),transparent 35%),linear-gradient(130deg,#263955,#141d31 55%,#2c3045)';
  root.style.setProperty('--yz-profile-cover',cover);
 }
 let state=read();apply(state);
 function open(){
  if($('#glassProfileEditor'))return;
  const ov=document.createElement('div');ov.id='glassProfileEditor';
  ov.innerHTML='<section class="gpe-card" role="dialog" aria-modal="true" aria-label="Настройка профиля"><h2>Твой профиль</h2><p>Настрой внешний вид страницы. Изменения сохраняются на этом устройстве и сразу видны в предпросмотре.</p><div class="gpe-preview" id="gpePreview">YZITK · ТВОЙ ПРОФИЛЬ</div><div class="gpe-row"><div><label for="gpeAccent">Акцентный цвет</label><input id="gpeAccent" type="color"></div><div><label for="gpeRadius">Скругление карточек</label><input id="gpeRadius" type="range" min="12" max="34" step="1"></div></div><label for="gpeBlur">Степень стеклянного эффекта</label><input id="gpeBlur" type="range" min="8" max="32" step="1"><label for="gpeCover">Ссылка на свою обложку (https://)</label><input id="gpeCover" type="url" placeholder="https://..."><div class="gpe-actions"><button type="button" id="gpeReset">Сбросить</button><button type="button" class="primary" id="gpeSave">Сохранить</button></div><button type="button" id="gpeClose" style="width:100%;margin-top:8px;background:transparent">Закрыть</button></section>';
  document.body.appendChild(ov);
  const accent=$('#gpeAccent',ov),radius=$('#gpeRadius',ov),blur=$('#gpeBlur',ov),cover=$('#gpeCover',ov),preview=$('#gpePreview',ov);
  const paint=()=>{const v={accent:accent.value,cover:cover.value.trim(),radius:+radius.value,blur:+blur.value};apply(v);preview.style.backgroundImage=v.cover&&/^https:\/\//i.test(v.cover)?'linear-gradient(0deg,rgba(0,0,0,.5),transparent),url("'+v.cover.replace(/["\\]/g,'')+'")':'linear-gradient(120deg,'+v.accent+',#111a2c)';preview.style.borderRadius=v.radius+'px';};
  accent.value=state.accent;radius.value=state.radius;blur.value=state.blur;cover.value=state.cover;
  [accent,radius,blur,cover].forEach(el=>el.addEventListener('input',paint));paint();
  $('#gpeSave',ov).onclick=()=>{state={accent:accent.value,cover:cover.value.trim(),radius:+radius.value,blur:+blur.value};try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}apply(state);ov.remove();try{if(typeof toast==='function')toast('Оформление профиля сохранено')}catch(e){}};
  $('#gpeReset',ov).onclick=()=>{state={...defaults};accent.value=state.accent;radius.value=state.radius;blur.value=state.blur;cover.value='';paint();};
  $('#gpeClose',ov).onclick=()=>{apply(state);ov.remove();};
  ov.addEventListener('click',e=>{if(e.target===ov){apply(state);ov.remove();}});
 }
 function install(){
  const panel=$('#profileOverlay .modal');if(!panel||$('#gpeOpen'))return;
  const anchor=$('#pfSave',panel)||panel.querySelector('button:last-of-type');
  const b=document.createElement('button');b.type='button';b.id='gpeOpen';b.className='btn ghost';b.textContent='✦ Настроить внешний вид профиля';b.style.cssText='width:100%;margin:10px 0 4px;min-height:46px';
  b.addEventListener('click',open);
  if(anchor&&anchor.parentNode)anchor.insertAdjacentElement('afterend',b);else panel.appendChild(b);
 }
 const mo=new MutationObserver(install);mo.observe(document.documentElement,{childList:true,subtree:true});
 document.addEventListener('DOMContentLoaded',install);setTimeout(install,900);setTimeout(install,2600);
 window.YZITKGlassProfile={open,apply};
})();