/* YZITK: восстановление пароля по одноразовому коду из письма */
(function () {
  'use strict';
  const Q = s => document.querySelector(s), form = Q('#authForm');
  if (!form || typeof sb === 'undefined') return;

  const a = document.createElement('button');
  a.type = 'button'; a.id = 'aForgot'; a.textContent = 'Забыли пароль?';
  a.style.cssText = 'background:none;border:0;color:var(--ac,#7aa2ff);font:inherit;font-size:14px;padding:10px 0 2px;cursor:pointer;display:block;margin:0 auto';
  const submit = Q('#authSubmit');
  submit.insertAdjacentElement('afterend', a);
  const sync = () => { a.style.display = Q('#unameWrap').classList.contains('hidden') ? 'block' : 'none'; };
  new MutationObserver(sync).observe(Q('#unameWrap'), { attributes: true, attributeFilter: ['class'] }); sync();

  const field = 'width:100%;box-sizing:border-box;padding:13px 14px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:var(--p2,#20242d);color:inherit;font:inherit;font-size:16px;margin-top:10px';
  const bt = 'width:100%;padding:13px;border-radius:12px;border:0;background:var(--ac,#7aa2ff);color:var(--on-ac,#000);font:inherit;font-weight:700;font-size:16px;margin-top:14px';
  const ghost = 'background:none;border:0;color:var(--ac,#7aa2ff);font:inherit;font-size:14px;padding:10px 0;cursor:pointer';
  const friendly = m => /rate limit|too many|seconds/i.test(m || '') ? 'Слишком часто. Подожди минуту и попробуй снова.'
    : /invalid.*email|valid email/i.test(m || '') ? 'Проверь адрес почты.'
    : /expired|invalid|token|otp/i.test(m || '') ? 'Код неверный или устарел. Запроси новый.'
    : /password.*(weak|short)|weak password/i.test(m || '') ? 'Пароль слишком простой. Придумай более надёжный.'
    : (m || 'Не удалось выполнить действие.');

  function sheet() {
    const o = document.createElement('div');
    o.id = 'yzResetOtp';
    o.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.68);display:flex;align-items:center;justify-content:center;padding:20px';
    o.innerHTML = '<div style="width:100%;max-width:390px;background:var(--p1,#171a21);color:var(--tx,#fff);border-radius:18px;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.5)">' +
      '<div style="font-size:20px;font-weight:800">Восстановление пароля</div>' +
      '<div id="rzDesc" style="opacity:.72;margin-top:6px;font-size:14px;line-height:1.45">Укажи почту аккаунта. Мы отправим восьмизначный код.</div>' +
      '<input id="rzEmail" type="email" autocomplete="email" placeholder="Почта" style="' + field + '">' +
      '<input id="rzCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="Код из письма" style="' + field + ';display:none;text-align:center;letter-spacing:7px;font-size:22px">' +
      '<input id="rzP1" type="password" autocomplete="new-password" minlength="6" placeholder="Новый пароль (минимум 6 символов)" style="' + field + ';display:none">' +
      '<input id="rzP2" type="password" autocomplete="new-password" minlength="6" placeholder="Повтори новый пароль" style="' + field + ';display:none">' +
      '<div id="rzMsg" aria-live="polite" style="min-height:20px;margin-top:9px;font-size:13px"></div>' +
      '<button id="rzGo" type="button" style="' + bt + '">Отправить код</button>' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><button id="rzBack" type="button" style="' + ghost + ';display:none">Назад</button><button id="rzClose" type="button" style="' + ghost + ';margin-left:auto;opacity:.75">Закрыть</button></div>' +
      '</div>';
    document.body.appendChild(o);
    return o;
  }

  a.onclick = () => {
    const o = sheet(), $ = s => o.querySelector(s);
    const email = $('#rzEmail'), code = $('#rzCode'), p1 = $('#rzP1'), p2 = $('#rzP2'), go = $('#rzGo'), msg = $('#rzMsg'), desc = $('#rzDesc'), back = $('#rzBack');
    let step = 'email', currentEmail = '', busy = false;
    email.value = (Q('#authEmail').value || '').trim();
    const say = (t, ok) => { msg.textContent = t || ''; msg.style.color = ok ? '#70df9a' : '#ff8585'; };
    const close = () => o.remove();
    $('#rzClose').onclick = close;

    function setBusy(v, label) { busy = v; go.disabled = v; go.textContent = label; }
    function showStep(next) {
      step = next;
      email.style.display = next === 'email' ? '' : 'none';
      code.style.display = next === 'code' ? '' : 'none';
      p1.style.display = p2.style.display = next === 'password' ? '' : 'none';
      back.style.display = next === 'email' ? 'none' : '';
      go.textContent = next === 'email' ? 'Отправить код' : next === 'code' ? 'Подтвердить код' : 'Сохранить пароль';
      desc.textContent = next === 'email' ? 'Укажи почту аккаунта. Мы отправим восьмизначный код.'
        : next === 'code' ? 'Введи восьмизначный код из письма, чтобы подтвердить восстановление.'
        : 'Придумай новый пароль и повтори его для проверки.';
      say('');
    }

    async function sendCode() {
      const em = email.value.trim();
      if (!/^\S+@\S+\.\S+$/.test(em)) return say('Введи корректный адрес почты.');
      setBusy(true, 'Отправляем…');
      try {
        const { error } = await sb.auth.resetPasswordForEmail(em);
        if (error) throw error;
        currentEmail = em;
        showStep('code');
        code.value = '';
        code.focus();
        say('Если аккаунт с такой почтой существует, код отправлен. Проверь «Входящие» и «Спам».', true);
      } catch (e) { say(friendly(e.message)); }
      finally { setBusy(false, step === 'email' ? 'Отправить код' : 'Подтвердить код'); }
    }

    async function verifyCode() {
      const token = code.value.replace(/\D/g, '');
      if (token.length !== 8) return say('Введи все 8 цифр из письма.');
      setBusy(true, 'Проверяем…');
      try {
        const { error } = await sb.auth.verifyOtp({ email: currentEmail, token, type: 'recovery' });
        if (error) throw error;
        showStep('password');
        p1.focus();
        say('Почта подтверждена. Теперь задай новый пароль.', true);
      } catch (e) { say(friendly(e.message)); }
      finally { setBusy(false, step === 'password' ? 'Сохранить пароль' : 'Подтвердить код'); }
    }

    async function savePassword() {
      const a = p1.value, b = p2.value;
      if (a.length < 6) return say('Пароль должен содержать минимум 6 символов.');
      if (a !== b) return say('Пароли не совпадают.');
      setBusy(true, 'Сохраняем…');
      try {
        const { error } = await sb.auth.updateUser({ password: a });
        if (error) throw error;
        close();
        if (typeof enterApp === 'function') await enterApp();
        else if (typeof authMsg === 'function') authMsg('Пароль изменён. Теперь войди с новым паролем.', true);
      } catch (e) { say(friendly(e.message)); setBusy(false, 'Сохранить пароль'); }
    }

    go.onclick = () => step === 'email' ? sendCode() : step === 'code' ? verifyCode() : savePassword();
    code.oninput = () => { code.value = code.value.replace(/\D/g, '').slice(0, 8); };
    email.onkeydown = e => { if (e.key === 'Enter') sendCode(); };
    code.onkeydown = e => { if (e.key === 'Enter') verifyCode(); };
    p2.onkeydown = e => { if (e.key === 'Enter') savePassword(); };
    back.onclick = () => showStep('email');
    setTimeout(() => (email.value ? email : email).focus(), 50);
  };
})();
