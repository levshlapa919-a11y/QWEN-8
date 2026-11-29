/* CatCrypt Android install prompt + APK update checker */
(function () {
  'use strict';
  var RELEASE = 'https://github.com/levshlapa919-a11y/QWEN-8/releases';
  // Open the releases page instead of assuming the APK asset already exists.
  var APK = RELEASE;
  var style = `
    #ccAndroidPrompt{position:fixed;z-index:1000000;left:14px;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));max-width:520px;margin:auto;padding:17px;background:linear-gradient(145deg,#10251a,#07120c);border:1px solid rgba(61,255,133,.48);border-radius:20px;box-shadow:0 18px 60px #000b;color:#e5ffed;font:14px system-ui,sans-serif}
    #ccAndroidPrompt .ccap-head{display:flex;align-items:center;gap:12px}
    #ccAndroidPrompt .ccap-icon{width:48px;height:48px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,#3dff85,#16b96b);font-size:25px;flex:none}
    #ccAndroidPrompt b{font-size:16px}
    #ccAndroidPrompt p{margin:5px 0 0;color:#a8c9b3;line-height:1.4}
    #ccAndroidPrompt .ccap-actions{display:flex;gap:9px;margin-top:14px}
    #ccAndroidPrompt a,#ccAndroidPrompt button{border:0;border-radius:11px;padding:12px 14px;font-weight:800;text-decoration:none;text-align:center;font-size:13px}
    #ccAndroidPrompt a{flex:1;background:#3dff85;color:#062010}
    #ccAndroidPrompt button{background:#1b3023;color:#b8d5c1}
    #ccAndroidPrompt small{display:block;color:#86a893;margin-top:9px;line-height:1.35}
  `;
  function nativeApp() {
    try {
      var cap = window.Capacitor;
      if (cap) {
        if (typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) return true;
        if (typeof cap.getPlatform === 'function' && cap.getPlatform() !== 'web') return true;
        if (cap.platform && cap.platform !== 'web') return true;
      }
      // Capacitor serves bundled app files from its local WebView origin.
      if ((location.protocol === 'https:' || location.protocol === 'http:') && /^(localhost|127\\.0\\.0\\.1)$/i.test(location.hostname)) return true;
      return false;
    } catch (_) { return false; }
  }
  function show(title, description, buttonText, url, note) {
    if (document.getElementById('ccAndroidPrompt')) return;
    var css = document.createElement('style'); css.textContent = style; document.head.appendChild(css);
    var box = document.createElement('section'); box.id = 'ccAndroidPrompt';
    box.innerHTML = '<div class="ccap-head"><div class="ccap-icon">📲</div><div><b></b><p></p></div></div><div class="ccap-actions"><a></a><button type="button">Позже</button></div><small></small>';
    box.querySelector('b').textContent = title;
    box.querySelector('p').textContent = description;
    var a = box.querySelector('a'); a.textContent = buttonText; a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.addEventListener('click', function () { a.textContent = 'Открываем…'; });
    box.querySelector('button').addEventListener('click', function () { box.remove(); });
    box.querySelector('small').textContent = note || 'Установка и обновление подтверждаются самим Android.';
    document.body.appendChild(box);
  }
  function offerInstall() {
    if (!/Android/i.test(navigator.userAgent || '') || nativeApp()) return;
    show('Установи CatCrypt на Android', 'Приложение удобнее сайта: отдельное окно, быстрый запуск и будущие обновления.', 'Открыть загрузки', APK, 'На странице выбери последний релиз CatCrypt и файл CatCrypt.apk. После скачивания открой файл и подтверди установку.');
  }
  async function checkNativeUpdate() {
    if (!nativeApp()) return;
    try {
      var local = await fetch('./app-version.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; });
      var latest = await fetch('https://api.github.com/repos/levshlapa919-a11y/QWEN-8/releases/latest', { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } }).then(function (r) { return r.ok ? r.json() : null; });
      if (!local || !latest || !latest.tag_name) return;
      var match = latest.tag_name.match(/^android-(\d+)$/);
      if (!match || Number(match[1]) <= Number(local.build || 0)) return;
      show('Доступно обновление CatCrypt', 'Вышла новая версия приложения. Скачай APK и подтверди обновление.', 'Открыть обновления', APK, 'Текущая сборка: ' + (local.build || '?') + ' · Новая: ' + match[1] + '. Android не устанавливает APK без твоего подтверждения.');
    } catch (_) {}
  }
  function start() {
    if (nativeApp()) { checkNativeUpdate(); return; }
    offerInstall();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 900); });
  else setTimeout(start, 900);
})();
