/* YZITK Profile Redesign — presentation layer; keeps existing profile actions and data handlers. */
(function(){
 'use strict';
 const $=(s,r)=> (r||document).querySelector(s);
 const overlay=()=>$('#profileOverlay');
 function upgrade(){
  const ov=overlay(), panel=ov&&ov.querySelector('.modal'), wrap=$('#yzgpOwnWrap',panel);
  if(!panel||!wrap||wrap.dataset.redesigned==='1')return;
  const card=$('.yzgp-own-card',wrap), hero=$('.yzgp-preview-cover',wrap), avatar=$('.yzgp-cover-avatar',wrap), summary=$('.yzgp-profile-summary',wrap);
  if(!card||!hero||!avatar||!summary)return;
  wrap.dataset.redesigned='1';
  card.classList.add('yzitk-profile-card');
  hero.classList.add('yzitk-profile-cover');
  summary.classList.add('yzitk-profile-info');
  const avaBtn=$('#pfAvaBtn',panel), avaInput=$('#pfAvaInput',panel);
  if(avaBtn&&avatar){avatar.innerHTML='';avatar.appendChild(avaBtn);avaBtn.setAttribute('aria-label','Изменить аватар');}
  const kicker=$('.yzgp-profile-kicker',summary);
  if(kicker)kicker.innerHTML='<span class="yzitk-kicker-dot"></span> ЛИЧНЫЙ ПРОФИЛЬ <span class="yzitk-kicker-tag">YZITK</span>';
  const chips=$('.yzgp-profile-chips',summary);
  if(chips)chips.innerHTML='<span>✦ PERSONAL SPACE</span><span>◈ CUSTOM PROFILE</span>';
  const edit=$('#yzgpOpenEditor',summary);
  if(edit){edit.innerHTML='<span>✦</span> Настроить оформление <b>↗</b>';edit.classList.add('yzitk-main-edit');}
  let details=$('#yzitkProfileData',summary);
  if(!details){
   details=document.createElement('details');details.id='yzitkProfileData';details.className='yzitk-profile-data';
   details.innerHTML='<summary><span><b>Данные аккаунта</b><small>Имя, юзернейм, описание и аватар</small></span><i>⌄</i></summary><div class="yzitk-profile-data-body"></div>';
   summary.appendChild(details);
  }
  const body=$('.yzitk-profile-data-body',details);
  const fields=['#pfName','#pfUname','#pfAbout','#pfEmail'];
  fields.forEach(sel=>{
   const input=$(sel,panel);if(!input||input.dataset.profileMoved==='1')return;
   const label=input.previousElementSibling;
   const group=document.createElement('div');group.className='yzitk-profile-field';
   if(label&&label.classList.contains('lbl'))group.appendChild(label);
   group.appendChild(input);body.appendChild(group);input.dataset.profileMoved='1';
  });
  if(avaInput&&avaInput.dataset.profileMoved!=='1'){body.appendChild(avaInput);avaInput.dataset.profileMoved='1';}
  const save=$('#pfSave',panel);
  if(save){save.classList.add('yzitk-native-save');body.appendChild(save);}
  const native=$('.pf-ava',panel);if(native)native.hidden=true;
  const old=$('#yzitkProfileDataNote',summary);
  if(!old){const note=document.createElement('p');note.id='yzitkProfileDataNote';note.className='yzitk-profile-note';note.textContent='Изменения имени, юзернейма и описания сохраняются штатной кнопкой. Остальные функции профиля доступны в оформлении.';body.appendChild(note);}
 }
 function start(){
  const ov=overlay();if(!ov)return;
  const mo=new MutationObserver(upgrade);mo.observe(ov,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  upgrade();
  document.addEventListener('click',e=>{if(e.target.closest('#meCard'))setTimeout(upgrade,120);});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
