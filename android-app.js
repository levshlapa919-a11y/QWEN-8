/* YZITK Android install prompt and in-app updater */
(function () {
  'use strict';
  var RELEASES = 'https://github.com/levshlapa919-a11y/QWEN-8/releases';
  var API = 'https://api.github.com/repos/levshlapa919-a11y/QWEN-8/releases/latest';
  var APK_NAME = 'yzitk.apk';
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
      // The installed YZITK app injects this JavaScript bridge into its WebView.
      if (window.GoldaNative && typeof window.GoldaNative.uid === 'function') return true;
      if (location.hostname === 'appassets.androidplatform.net') return true;
      var cap = window.Capacitor;
      if (cap) {
        if (typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()) return true;
        if (typeof cap.getPlatform === 'function' && cap.getPlatform() !== 'web') return true;
        if (cap.platform && cap.platform !== 'web') return true;
      }
      if (/^(localhost|127\.0\.0\.1)$/i.test(location.hostname)) return true;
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
    var a = box.querySelector('a'); a.textContent = buttonText; a.href = url; a.rel = 'noopener noreferrer';
    box.querySelector('button').addEventListener('click', function () { box.remove(); });
    box.querySelector('small').textContent = note || 'Установка обновления подтверждается Android.';
    document.body.appendChild(box);
  }
  function getApkUrl(release) {
    var assets = release && Array.isArray(release.assets) ? release.assets : [];
    var asset = assets.find(function (item) { return item.name === APK_NAME; });
    return asset && asset.browser_download_url ? asset.browser_download_url : RELEASES;
  }
  async function latestRelease() {
    var response = await fetch(API, { cache: 'no-store', headers: { Accept: 'application/vnd.github+json' } });
    if (!response.ok) throw new Error('Release lookup failed: ' + response.status);
    return response.json();
  }
  async function offerInstall() {
    if (!/Android/i.test(navigator.userAgent || '') || nativeApp()) return;
    var url = RELEASES;
    try { url = getApkUrl(await latestRelease()); } catch (_) {}
    show('Установи YZITK Chats', 'Приложение для Android: отдельное окно и быстрый запуск.', 'Скачать APK', url, 'После скачивания открой yzitk.apk и подтверди установку.');
  }
  async function checkNativeUpdate() {
    if (!nativeApp()) return;
    try {
      var values = await Promise.all([
        fetch('./app-version.json', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }),
        latestRelease()
      ]);
      var local = values[0], latest = values[1];
      if (!local || !latest) return;
      var match = String(latest.body || '').match(/BUILD_NUMBER=(\d+)/);
      var remoteBuild = match ? Number(match[1]) : 0;
      var localBuild = Number(local.build || 0);
      if (!remoteBuild || remoteBuild <= localBuild) return;
      show('Доступно обновление YZITK Chats', 'Вышла новая версия приложения.', 'Скачать обновление', getApkUrl(latest), 'Установленная сборка: ' + localBuild + ' · Новая сборка: ' + remoteBuild + '. Подтверди установку в Android.');
    } catch (error) {
      // Keep the app usable if GitHub is temporarily unavailable.
      console.warn('[YZITK updater]', error);
    }
  }
  function start() {
    if (nativeApp()) { checkNativeUpdate(); return; }
    // Browser install promotion removed; native app update checks remain enabled.
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(start, 700); });
  else setTimeout(start, 700);
})();
