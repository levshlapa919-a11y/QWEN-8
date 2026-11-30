/* YZITK Chats — телефонная авторизация через Supabase SMS OTP.
   Требует включённого Phone provider и настроенного SMS-провайдера в Supabase Auth. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const form = $('#authForm');
  if (!form) return;

  const style = document.createElement('style');
  style.textContent = '#yzPhoneBtn{display:block;width:100%;margin-top:10px;padding:12px;border:1px solid rgba(255,255,255,.16);border-radius:12px;background:transparent;color:inherit;font:inherit;font-weight:700}#yzPhoneModal{position:fixed;inset:0;z-index:100001;background:#000b;display:flex;align-items:center;justify-content:center;padding:18px}#yzPhoneModal .yp-card{width:100%;max-width:390px;background:var(--p1,#171a21);color:var(--tx,#fff);border:1px solid #ffffff20;border-radius:20px;padding:22px;box-shadow:0 20px 70px #0009}#yzPhoneModal input{box-sizing:border-box;width:100%;margin-top:12px;padding:14px;border:1px solid #ffffff24;border-radius:12px;background:var(--p2,#20242d);color:inherit;font:inherit;font-size:16px}#yzPhoneModal button{font:inherit;font-weight:700;border:0;border-radius:12px;padding:13px}#yzPhoneModal .yp-main{width:100%;margin-top:14px;background:var(--ac,#79a8ff);color:#08101c}#yzPhoneModal .yp-ghost{background:transparent;color:var(--ac,#79a8ff);padding:10px}#yzPhoneModal .yp-msg{min-height:20px;margin-top:10px;font-size:13px;color:#ff8989}';
  document.head.appendChild(style);

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'yzPhoneBtn';
  btn.textContent = 'Продолжить по номеру телефона';
  const anchor = $('#aOtp') || $('#authSubmit');
  anchor.insertAdjacentElement('afterend', btn);

  function message(el, text, ok) {
    el.textContent = text || '';
    el.style.color = ok ? '#70df9a' : '#ff8989';
  }
  function friendly(err) {
    const m = String(err && err.message || err || 'Неизвестная ошибка');
    if (/phone.*disabled|sms.*disabled|not enabled/i.test(m)) return 'Вход по телефону ещё не включён в настройках Supabase Auth.';
    if (/invalid.*phone|phone.*valid/i.test(m)) return 'Укажи номер в международном формате, например +33612345678.';
    if (/token|otp|expired/i.test(m)) return 'Код неверный или устарел. Проверь SMS и попробуй снова.';
    if (/rate limit|too many/i.test(m)) return 'Слишком много попыток. Подожди немного.';
    if (/network|fetch/i.test(m)) return 'Нет соединения. Проверь интернет.';
    return m;
  }

  btn.addEventListener('click', () => {
    const modal = document.createElement('div');
    modal.id = 'yzPhoneModal';
    modal.innerHTML = '<div class="yp-card"><div style="font-size:21px;font-weight:800">Вход по номеру</div><div id="ypDesc" style="opacity:.72;font-size:14px;margin-top:6px;line-height:1.45">Введи номер в международном формате. Мы отправим SMS с кодом подтверждения.</div><input id="ypPhone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+33612345678"><input id="ypCode" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" placeholder="Код из SMS" style="display:none;text-align:center;letter-spacing:5px;font-size:22px"><div id="ypMsg" class="yp-msg" aria-live="polite"></div><button id="ypGo" class="yp-main" type="button">Отправить код</button><div style="display:flex;justify-content:space-between;align-items:center"><button id="ypBack" class="yp-ghost" type="button" style="display:none">Изменить номер</button><button id="ypClose" class="yp-ghost" type="button">Закрыть</button></div></div>';
    document.body.appendChild(modal);
    const phone = $('#ypPhone'), code = $('#ypCode'), desc = $('#ypDesc'), msg = $('#ypMsg'), go = $('#ypGo'), back = $('#ypBack');
    let step = 'phone', currentPhone = '';
    const close = () => modal.remove();
    $('#ypClose').onclick = close;
    phone.focus();

    async function sendCode() {
      const value = phone.value.trim().replace(/[\s()-]/g, '');
      if (!/^\+[1-9]\d{7,14}$/.test(value)) {
        message(msg, 'Нужен международный формат: +33612345678.');
        return;
      }
      if (typeof sb === 'undefined' || !sb.auth) {
        message(msg, 'Сервис авторизации не загрузился. Перезапусти приложение.');
        return;
      }
      currentPhone = value;
      go.disabled = true; go.textContent = 'Отправляем…'; message(msg, '');
      try {
        const { error } = await sb.auth.signInWithOtp({
          phone: currentPhone,
          options: { channel: 'sms', shouldCreateUser: true }
        });
        if (error) throw error;
        step = 'code';
        phone.style.display = 'none';
        code.style.display = '';
        code.value = '';
        back.style.display = '';
        desc.textContent = 'SMS отправлено на ' + currentPhone + '. Введи полученный код.';
        go.textContent = 'Подтвердить и войти';
        message(msg, 'Код отправлен.', true);
        code.focus();
      } catch (e) {
        message(msg, friendly(e));
        go.textContent = 'Отправить код';
      } finally { go.disabled = false; }
    }

    async function verifyCode() {
      const token = code.value.replace(/\D/g, '');
      if (token.length < 4) return message(msg, 'Введи код из SMS.');
      go.disabled = true; go.textContent = 'Проверяем…'; message(msg, '');
      try {
        const { data, error } = await sb.auth.verifyOtp({ phone: currentPhone, token, type: 'sms' });
        if (error) throw error;
        if (!data || !data.session) throw new Error('Подтверждение прошло, но сессия не создана. Попробуй войти ещё раз.');
        close();
        if (typeof enterApp === 'function') {
          await enterApp();
        } else {
          message(msg, 'Вход выполнен. Перезапусти приложение.');
        }
      } catch (e) {
        message(msg, friendly(e));
      } finally {
        go.disabled = false;
        go.textContent = 'Подтвердить и войти';
      }
    }

    go.onclick = () => step === 'phone' ? sendCode() : verifyCode();
    code.oninput = () => { code.value = code.value.replace(/\D/g, ''); };
    phone.onkeydown = e => { if (e.key === 'Enter') sendCode(); };
    code.onkeydown = e => { if (e.key === 'Enter') verifyCode(); };
    back.onclick = () => {
      step = 'phone'; code.style.display = 'none'; phone.style.display = '';
      back.style.display = 'none'; go.textContent = 'Отправить код';
      desc.textContent = 'Введи номер в международном формате. Мы отправим SMS с кодом подтверждения.';
      message(msg, ''); phone.focus();
    };
  });
})();