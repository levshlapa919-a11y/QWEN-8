/* YZITK Profile Redesign — presentation only; native profile handlers remain attached. */
(function(){
 'use strict';
 const $=(s,r)=> (r||document).querySelector(s);
 let avatarButton=null,avatarInput=null,saveButton=null;
 const fieldGroups={};
 function upgrade(){
  const ov=$('#profileOverlay'),panel=ov&&ov.querySelector('.modal'),wrap=$('#yzgpOwnWrap',panel);
  if(!panel||!wrap)return;
  const card=$('.yzgp-own-card',wrap),hero=$('.yzgp-preview-cover',wrap),avatar=$('.yzgp-cover-avatar',wrap),summary=$('.yzgp-profile-summary',wrap);
  if(!card||!hero||!avatar||!summary)return;
  card.classList.add('yzitk-profile-card');hero.classList.add('yzitk-profile-cover');summary.classList.add('yzitk-profile-info');
  if(!avatarButton)avatarButton=$('#pfAvaBtn',panel);
  if(!avatarInput)avatarInput=$('#pfAvaInput',panel);
  if(!saveButton)saveButton=$('#pfSave',panel);
  if(avatarButton&&avatarButton.parentNode!==avatar){avatar.replaceChildren();avatar.appendChild(avatarButton);avatarButton.setAttribute('aria-label','Изменить аватар');}
  const kicker=$('.yzgp-profile-kicker',summary);
  if(kicker&&kicker.dataset.yzitkStyled!=='1'){kicker.innerHTML='<span class="yzitk-kicker-dot"></span> ЛИЧНЫЙ ПРОФИЛЬ <span class="yzitk-kicker-tag">YZITK</span>';kicker.dataset.yzitkStyled='1';}
  const chips=$('.yzgp-profile-chips',summary);
  if(chips&&chips.dataset.yzitkStyled!=='1'){chips.innerHTML='<span>✦ PERSONAL SPACE</span><span>◈ CUSTOM PROFILE</span>';chips.dataset.yzitkStyled='1';}
  const edit=$('#yzgpOpenEditor',summary);
  if(edit){if(edit.dataset.yzitkStyled!=='1'){edit.innerHTML='<span>✦</span> Настроить оформление <b>↗</b>';edit.dataset.yzitkStyled='1';}edit.classList.add('yzitk-main-edit');}
  let details=$('#yzitkProfileData',summary);
  if(!details){details=document.createElement('details');details.id='yzitkProfileData';details.className='yzitk-profile-data';details.innerHTML='<summary><span><b>Данные аккаунта</b><small>Имя, юзернейм, описание и аватар</small></span><i>⌄</i></summary><div class="yzitk-profile-data-body"></div>';summary.appendChild(details);}
  const body=$('.yzitk-profile-data-body',details);
  ['#pfName','#pfUname','#pfAbout','#pfEmail'].forEach(sel=>{
   let input=fieldGroups[sel]&&fieldGroups[sel].querySelector(sel);
   if(!input)input=$(sel,panel);
   if(!input)return;
   let group=fieldGroups[sel];
   if(!group){group=document.createElement('div');group.className='yzitk-profile-field';const label=input.previousElementSibling;if(label&&label.classList.contains('lbl'))group.appendChild(label);group.appendChild(input);fieldGroups[sel]=group;}
   if(group.parentNode!==body)body.appendChild(group);
  });
  if(avatarInput&&avatarInput.parentNode!==body)body.appendChild(avatarInput);
  if(saveButton&&saveButton.parentNode!==body){saveButton.classList.add('yzitk-native-save');body.appendChild(saveButton);}
  const native=$('.pf-ava',panel);if(native)native.hidden=true;
  if(!$('#yzitkProfileDataNote',body)){const note=document.createElement('p');note.id='yzitkProfileDataNote';note.className='yzitk-profile-note';note.textContent='Имя, юзернейм, описание и аватар продолжают сохраняться штатными функциями аккаунта.';body.appendChild(note);}
 }
 function start(){
  const ov=$('#profileOverlay');if(!ov)return;
  // Wait only until the native profile markup exists, then disconnect permanently.
  // A permanent subtree observer was repeatedly reacting to profile/editor DOM updates.
  let applied=false;
  const apply=()=>{
   if(applied)return;
   const panel=ov.querySelector('.modal');
   if(!panel||!panel.querySelector('#yzgpOwnWrap .yzgp-own-card'))return false;
   upgrade();
   applied=true;
   return true;
  };
  const mo=new MutationObserver(()=>{
   if(apply())mo.disconnect();
  });
  if(!apply())mo.observe(ov,{childList:true,subtree:true});
  document.addEventListener('click',e=>{
   if(!e.target.closest('#meCard'))return;
   applied=false;
   setTimeout(()=>{
    if(!apply()&&!mo) return;
    if(!applied) {
     mo.disconnect();
     mo.observe(ov,{childList:true,subtree:true});
    }
   },120);
  });
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();