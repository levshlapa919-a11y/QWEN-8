/* YZITK visual refresh — presentation only */
(function(){
'use strict';
if(document.getElementById('yz-visual-refresh'))return;
const s=document.createElement('style');s.id='yz-visual-refresh';
s.textContent = [
'body[data-theme="dark"]{--bg:#090a0c;--p1:#111317;--p2:#181b20;--p3:#22262d;--line:rgba(207,174,108,.16);--line2:rgba(207,174,108,.34);--neon:#d6b36a;--gold:#f2d18a;--red:#e46d68;--tx:#eee9df;--mut:#a59b88;--mut2:#756d60;--accent:#d6b36a}',
'body[data-theme="dark"]::before{background:radial-gradient(850px 500px at 0% -15%,rgba(214,179,106,.11),transparent 65%),radial-gradient(700px 460px at 110% 110%,rgba(125,103,63,.10),transparent 65%)}',
'body[data-theme="dark"] .side{background:rgba(13,15,18,.94);border-right:1px solid rgba(214,179,106,.13)}',
'body[data-theme="dark"] .side-brand{letter-spacing:.04em}body[data-theme="dark"] .side-brand b{color:#e1c17d;text-shadow:0 0 18px rgba(214,179,106,.22)}',
'body[data-theme="dark"] .chat-item{border:1px solid transparent;border-radius:15px;margin:3px 8px;padding:12px;background:rgba(255,255,255,.012)}body[data-theme="dark"] .chat-item.active{background:linear-gradient(110deg,rgba(214,179,106,.13),rgba(214,179,106,.035));border-color:rgba(214,179,106,.22)}',
'body[data-theme="dark"] .btn.primary{background:linear-gradient(135deg,#e4c782,#b38a43);color:#17130a;box-shadow:0 8px 24px rgba(181,139,65,.18)}',
'body[data-theme="dark"] .icon-btn:hover{color:#f0d99f;border-color:rgba(214,179,106,.4);box-shadow:0 0 16px rgba(214,179,106,.12)}',
'body[data-theme="dark"] .overlay{background:rgba(3,4,6,.82)}body[data-theme="dark"] .modal{background:linear-gradient(155deg,#1b1e23,#101216 72%);border-color:rgba(214,179,106,.16)}',
'body[data-theme="dark"] .chat-head,body[data-theme="dark"] .input-bar{background:rgba(15,17,20,.96);border-color:rgba(214,179,106,.12)}',
'body[data-theme="dark"] .bubble{background:linear-gradient(145deg,#1c2026,#15181d);border-color:rgba(255,255,255,.06)}body[data-theme="dark"] .msg.own .bubble{background:linear-gradient(145deg,rgba(214,179,106,.16),#17191d);border-color:rgba(214,179,106,.2)}',
'body[data-theme="dark"] #msgInput{background:#171a1f;border-color:rgba(214,179,106,.15)}body[data-theme="dark"] .send{background:linear-gradient(135deg,#e4c782,#b38a43);color:#17130a}',
'body::before{background:radial-gradient(900px 560px at 8% -10%,color-mix(in srgb,var(--accent) 12%,transparent),transparent 66%),radial-gradient(760px 520px at 105% 110%,rgba(211,171,91,.075),transparent 64%)}',
'.side{background:color-mix(in srgb,var(--p1) 88%,transparent);backdrop-filter:blur(18px);border-right-color:rgba(255,255,255,.07)}',
'.side-head{padding:18px 16px 13px}.chat-list{padding:7px 10px 14px}.chat-item{padding:12px;border-radius:16px;margin:2px 0}',
'.chat-item:hover{background:color-mix(in srgb,var(--accent) 7%,var(--p1));transform:translateX(1px)}',
'.chat-item.active{background:color-mix(in srgb,var(--accent) 10%,var(--p1));border-color:color-mix(in srgb,var(--accent) 24%,transparent)}',
'.chat-head,.input-bar{background:color-mix(in srgb,var(--p1) 90%,transparent);backdrop-filter:blur(18px);border-color:rgba(255,255,255,.07)}',
'.chat-head{padding:13px 18px}.input-bar{padding:13px 18px max(16px,env(safe-area-inset-bottom))}',
'.bubble{background:linear-gradient(145deg,color-mix(in srgb,var(--p2) 94%,white 2%),var(--p1));border-color:rgba(255,255,255,.07);border-radius:5px 18px 18px 18px;box-shadow:0 8px 24px rgba(0,0,0,.14)}',
'.msg.own .bubble{background:linear-gradient(145deg,color-mix(in srgb,var(--accent) 13%,var(--p2)),var(--p1));border-color:color-mix(in srgb,var(--accent) 23%,transparent);border-radius:18px 5px 18px 18px}',
'#msgInput{border-radius:17px;min-height:46px;background:var(--p2);border-color:rgba(255,255,255,.08);padding:13px 15px}',
'.send{border-radius:16px;box-shadow:0 7px 20px color-mix(in srgb,var(--accent) 18%,transparent)}',
'.icon-btn,.inp{border-radius:14px;border-color:rgba(255,255,255,.08)}.btn{border-radius:14px}.overlay{backdrop-filter:blur(12px);background:rgba(2,5,8,.76)}',
'.modal{border:1px solid rgba(255,255,255,.08);border-radius:24px;box-shadow:0 18px 55px rgba(0,0,0,.24);padding:22px;background:linear-gradient(155deg,var(--p2),var(--p1) 72%)}',
'#profileOverlay .modal{width:min(510px,100%);max-height:min(92dvh,900px);padding:18px;overflow:auto}',
'#profileOverlay .m-head{padding:2px 2px 12px;border-bottom:1px solid rgba(255,255,255,.07)}',
'#profileOverlay .m-title{font:800 18px var(--disp);letter-spacing:-.04em}',
'.yz-profile-cover{position:relative;overflow:hidden;min-height:148px;margin:2px 0 0;padding:19px 18px 16px;border:1px solid color-mix(in srgb,var(--accent) 20%,rgba(255,255,255,.07));border-radius:20px;background:radial-gradient(250px 130px at 95% 0%,color-mix(in srgb,var(--accent) 24%,transparent),transparent 75%),linear-gradient(125deg,color-mix(in srgb,var(--p3) 90%,var(--accent) 8%),var(--p1))}',
'.yz-profile-cover:after{content:"";position:absolute;width:170px;height:170px;border:1px solid color-mix(in srgb,var(--accent) 16%,transparent);border-radius:50%;right:-54px;bottom:-112px;box-shadow:0 0 0 18px color-mix(in srgb,var(--accent) 4%,transparent),0 0 0 38px color-mix(in srgb,var(--accent) 3%,transparent)}',
'.yz-cover-brand{font:800 10px var(--mono);letter-spacing:.24em;color:var(--accent);text-transform:uppercase}',
'.yz-cover-name{position:relative;z-index:1;margin-top:20px;font:800 clamp(20px,5vw,27px) var(--disp);letter-spacing:-.055em;overflow-wrap:anywhere}',
'.yz-cover-user{position:relative;z-index:1;margin-top:6px;color:var(--mut);font:600 12px var(--mono)}',
'.yz-cover-bio{position:relative;z-index:1;margin-top:10px;color:var(--tx);opacity:.76;font-size:12px;line-height:1.45;max-width:85%;overflow-wrap:anywhere}',
'#profileOverlay .pf-ava{position:relative;z-index:1;display:flex;justify-content:center;align-items:center;margin:0 0 4px;padding:0;transform:translateY(-18px);height:0;overflow:visible}',
'#profileOverlay .pf-ava .ava-btn{width:84px;height:84px;border-radius:25px;border:4px solid var(--p1);box-shadow:0 8px 25px rgba(0,0,0,.32);background:var(--p2)}',
'#profileOverlay .pf-ava .ava{width:76px;height:76px;border-radius:21px}',
'#profileOverlay .lbl{margin-top:15px}#profileOverlay #pfSave{margin-top:20px;min-height:48px}',
'#yzProfileCardBtn{min-height:44px;border-radius:14px}',
'#userOverlay .modal{width:min(470px,100%);padding:20px}',
'#userOverlay .prof-row{padding:16px;border:1px solid rgba(255,255,255,.07);border-radius:18px;background:linear-gradient(130deg,color-mix(in srgb,var(--accent) 9%,var(--p2)),var(--p1));gap:13px}',
'@media(max-width:700px){.chat-head{padding:11px 12px}#msgScroll{padding:16px 12px}.input-bar{padding:10px 11px max(12px,env(safe-area-inset-bottom))}#profileOverlay .modal{width:100%;max-height:94dvh;border-radius:23px;padding:16px}.yz-profile-cover{min-height:138px}}'
].join('\n');
document.head.appendChild(s);
function decorate(){
const ov=document.getElementById('profileOverlay');if(!ov||!ov.classList.contains('open'))return;
const m=ov.querySelector('.modal');if(!m)return;
let h=m.querySelector('.yz-profile-cover');
if(!h){h=document.createElement('section');h.className='yz-profile-cover';h.innerHTML='<div class="yz-cover-brand">YZITK · YOUR SPACE</div><div class="yz-cover-name" id="yzCoverName">Твой профиль</div><div class="yz-cover-user" id="yzCoverUser">@username</div><div class="yz-cover-bio" id="yzCoverBio">Расскажи о себе миру</div>';const a=m.querySelector('.pf-ava');if(a)a.before(h);else m.querySelector('.m-head')?.after(h);}
const sync=()=>{h.querySelector('#yzCoverName').textContent=m.querySelector('#pfName')?.value.trim()||'Твой профиль';h.querySelector('#yzCoverUser').textContent='@'+(m.querySelector('#pfUname')?.value.trim()||'username');h.querySelector('#yzCoverBio').textContent=m.querySelector('#pfAbout')?.value.trim()||'Расскажи о себе миру';};
['pfName','pfUname','pfAbout'].forEach(id=>{const e=m.querySelector('#'+id);if(e&&!e.dataset.yzBound){e.dataset.yzBound='1';e.addEventListener('input',sync);}});
sync();
}
new MutationObserver(decorate).observe(document.body,{subtree:true,attributes:true,attributeFilter:['class']});
document.addEventListener('click',e=>{if(e.target.closest('#meCard'))setTimeout(decorate,100);});
setTimeout(decorate,300);
})();