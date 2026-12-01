/* YZITK Chats: вход по одноразовому коду из письма */
(function () {
  'use strict';
  const Q = s => document.querySelector(s);
  const form = Q('#authForm'); if (!form || typeof sb === 'undefined') return;
  const ru = m => /rate limit|too many|seconds|after/i.test(m || '') ? 'Слишком часто. Подожди минуту и попробуй снова.'
    : /invalid.*email|valid email/i.test(m || '') ? 'Проверь адрес почты.'
    : /expired|invalid|token|otp/i.test(m || '') ? 'Код неверный или устарел. Запроси новый.'
    : /signups? not allowed|disabled/i.test(m || '') ? 'Вход по коду отключён в настройках Supabase.'
    : (m || 'Не удалось выполнить вход.');
  const a = document.createElement('button');
  a.type = 'button'; a.id = 'aOtp'; a.textContent = 'Войти по коду из письма';
  a.style.cssText = 'background:none;border:0;color:var(--ac,#7aa2ff);font:inherit;font-size:14px;padding:10px 0 2px;cursor:pointer;display:block;margin:0 auto';
  const anchor = Q('#aForgot') || Q('#authSubmit');
  anchor.insertAdjacentElement('afterend', a);

  const field = 'width:100%;box-sizing:border-box;padding:13px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:var(--p2,#20242d);color:inherit;font:inherit;font-size:16px;margin-top:10px';
  const bt = 'width:100%;padding:13px;border-radius:12px;border:0;background:var(--ac,#7aa2ff);color:var(--on-ac,#000);font:inherit;font-weight:700;font-size:16px;margin-top:14px';
  const ghost = 'background:none;border:0;color:var(--ac,#7aa2ff);font:inherit;font-size:14px;padding:10px 0 0;cursor:pointer';

  a.onclick = () => {
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.68);display:flex;align-items:center;justify-content:center;padding:20px';
    o.innerHTML = '<div style="width:100%;max-width:380px;background:var(--p1,#171a21);color:var(--tx,#fff);border-radius:18px;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.5)">' +
      '<div style="font-size:20px;font-weight:800">Вход по коду</div>' +
      '<div id="otD" style="opacity:.72;margin-top:6px;font-size:14px;line-height:1.45">Укажи почту аккаунта. Мы отправим шестизначный код.</div>' +
      '<input id="otE" type="email" autocomplete="email" placeholder="Почта" style="' + field + '">' +
      '<input id="otC" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Код из письма" style="' + field + ';display:none;letter-spacing:7px;text-align:center;font-size:22px">' +
      '<div id="otM" aria-live="polite" style="min-height:20px;font-size:13px;margin-top:8px;color:#ff8585"></div>' +
      '<button id="otGo" type="button" style="' + bt + '">Получить код</button>' +
      '<div style="display:flex;justify-content:space-between"><button id="otBack" type="button" style="' + ghost + ';display:none">Другая почта</button><button id="otX" type="button" style="' + ghost + ';margin-left:auto;opacity:.75">Закрыть</button></div>' +
      '</div>';
    document.body.appendChild(o);
    const $ = s => o.querySelector(s), E = $('#otE'), C = $('#otC'), M = $('#otM'), B = $('#otGo');
    let step = 1, left = 0, tm = null, currentEmail = '';
    const say = (t, ok) => { M.style.color = ok ? '#70df9a' : '#ff8585'; M.textContent = t || ''; };
    const close = () => { clearTimeout(tm); o.remove(); };
    $('#otX').onclick = close;

    const send = async () => {
      const em = E.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(em)) return say('Введи корректный адрес почты.');
      B.disabled = true; B.textContent = 'Отправляем…'; say('');
      try {
        const { error } = await sb.auth.signInWithOtp({ email: em, options: { shouldCreateUser: false } });
        if (error) throw error;
        currentEmail = em;
        step = 2; E.style.display = 'none'; C.style.display = ''; C.value = ''; C.focus(); $('#otBack').style.display = '';
        $('#otD').textContent = 'Код отправлен на ' + em + '. Проверь «Входящие» и «Спам».';
        if (!$('#otRe')) {
          const r = document.createElement('button'); r.id = 'otRe'; r.type = 'button'; r.style.cssText = ghost + ';display:block;margin:6px auto 0';
          r.onclick = () => send(); B.insertAdjacentElement('afterend', r);
        }
        left = 60; clearTimeout(tm); tick(); B.textContent = 'Войти'; B.disabled = false;
      } catch (e) { say(ru(e.message)); B.disabled = false; B.textContent = 'Получить код'; }
    };
    const tick = () => {
      const re = $('#otRe'); if (step !== 2 || !re) return;
      if (left > 0) { re.textContent = 'Повторить через ' + left + ' с'; re.disabled = true; left--; tm = setTimeout(tick, 1000); }
      else { re.textContent = 'Отправить код повторно'; re.disabled = false; }
    };
    const check = async () => {
      const code = C.value.replace(/\D/g, '');
      if (code.length !== 6) return say('Введи все 6 цифр из письма.');
      B.disabled = true; B.textContent = 'Проверяем…'; say('');
      try {
        const { error } = await sb.auth.verifyOtp({ email: currentEmail, token: code, type: 'email' });
        if (error) throw error;
        close();
        await enterApp();
      } catch (e) { say(ru(e.message)); B.disabled = false; B.textContent = 'Войти'; }
    };
    B.onclick = () => step === 1 ? send() : check();
    C.oninput = () => { C.value = C.value.replace(/\D/g, '').slice(0, 6); };
    E.onkeydown = ev => { if (ev.key === 'Enter') send(); };
    C.onkeydown = ev => { if (ev.key === 'Enter') check(); };
    $('#otBack').onclick = () => {
      step = 1; clearTimeout(tm); C.style.display = 'none'; E.style.display = '';
      $('#otBack').style.display = 'none'; B.textContent = 'Получить код'; B.disabled = false;
      if ($('#otRe')) $('#otRe').remove();
      $('#otD').textContent = 'Укажи почту аккаунта. Мы отправим шестизначный код.'; say('');
    };
    setTimeout(() => E.focus(), 50);
  };
})();
