/* Small, non-invasive interaction fixes for the unified shell. */
(()=>{'use strict';
const app=document.querySelector('#app');
const sync=()=>{if(!app)return;const open=!!document.querySelector('#chatView:not(.hidden)')&&!document.querySelector('#emptyState:not(.hidden)');app.classList.toggle('chat-open',open)};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',sync,{once:true});else sync();
if(app)new MutationObserver(sync).observe(app,{subtree:true,childList:true,attributes:true,attributeFilter:['class']});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&app)app.classList.remove('chat-open')});
})();
