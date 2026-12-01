/* YZITK Admin Panel v2 — standalone, server-authorized controls */
(function () {
  'use strict';
  const $ = (s, r=document) => r.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const db = () => { try { return window.sb || sb || null; } catch (_) { return window.sb || null; } };
  const me = () => { try { return window.ME || ME || null; } catch (_) { return window.ME || null; } };
  const isOwner = () => String((me() || {}).email || '').toLowerCase() === 'levshlapa919@gmail.com';
  const say = (m, k) => { try { if (typeof window.toast === 'function') window.toast(m, k || ''); else console.log(m); } catch (_) {} };
  let root = null, currentTab = 'users', users = [], busy = false;

  function styles() {
    if ($('#yzAdminV2Css')) return;
    const s = document.createElement('style'); s.id = 'yzAdminV2Css';
    s.textContent = [
      '#yzAdminV2{position:fixed;inset:0;z-index:2147483100;background:rgba(1,7,4,.82);backdrop-filter:blur(9px);display:none;align-items:center;justify-content:center;padding:12px;color:#eef8ef;font:14px system-ui,sans-serif}',
      '#yzAdminV2.open{display:flex}',
      '#yzAdminV2 .ya-card{width:min(760px,100%);max-height:92dvh;display:flex;flex-direction:column;overflow:hidden;background:linear-gradient(155deg,#14251a,#08120c);border:1px solid rgba(238,196,91,.38);border-radius:22px;box-shadow:0 28px 90px #000b}',
      '#yzAdminV2 .ya-head{display:flex;align-items:center;justify-content:space-between;padding:17px 19px;border-bottom:1px solid #ffffff17}',
      '#yzAdminV2 .ya-brand{font-weight:900;letter-spacing:.08em;color:#f1d27c}',
      '#yzAdminV2 .ya-sub{font-size:11px;color:#9eb5a3;margin-top:3px}',
      '#yzAdminV2 .ya-close{width:38px;height:38px;border:1px solid #ffffff20;border-radius:12px;background:#ffffff0b;color:#fff;font-size:23px}',
      '#yzAdminV2 .ya-tabs{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:7px;padding:12px 14px;overflow:visible;border-bottom:1px solid #ffffff12}',
      '#yzAdminV2 .ya-tab{min-width:0;width:100%;border:1px solid #ffffff1b;border-radius:12px;padding:10px 8px;background:#ffffff08;color:#b9cbbd;font-weight:800;white-space:normal}',
      '#yzAdminV2 .ya-tab.on{background:#e7c56d18;border-color:#e7c56d80;color:#ffe7a2}',
      '#yzAdminV2 .ya-body{padding:15px;overflow:auto;min-height:180px}',
      '#yzAdminV2 .ya-search{width:100%;padding:12px 14px;border:1px solid #ffffff20;border-radius:12px;background:#07110a;color:#fff;outline:none;margin-bottom:12px}',
      '#yzAdminV2 .ya-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:12px;margin:8px 0;border:1px solid #ffffff18;border-radius:14px;background:#ffffff06}',
      '#yzAdminV2 .ya-info{flex:1;min-width:150px}',
      '#yzAdminV2 .ya-name{font-weight:850;color:#f2f7f2;overflow-wrap:anywhere}',
      '#yzAdminV2 .ya-meta{font-size:11px;color:#91a899;margin-top:4px;overflow-wrap:anywhere}',
      '#yzAdminV2 .ya-tags{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}',
      '#yzAdminV2 .ya-tag{font-size:10px;border:1px solid #ffffff24;border-radius:20px;padding:3px 7px;color:#c7d6ca}',
      '#yzAdminV2 .ya-tag.gold{color:#ffe49a;border-color:#e7c56d70}',
      '#yzAdminV2 .ya-tag.red{color:#ffaaaa;border-color:#ff777770}',
      '#yzAdminV2 .ya-actions{display:flex;gap:6px;flex-wrap:wrap}',
      '#yzAdminV2 button.ya-action{border:1px solid #ffffff22;border-radius:9px;padding:8px 10px;background:#ffffff0b;color:#e6f0e8;font-size:11px;font-weight:800}',
      '#yzAdminV2 button.ya-action.gold{border-color:#e7c56d70;color:#ffe49a}',
      '#yzAdminV2 button.ya-action.red{border-color:#ff777770;color:#ffaaaa}',
      '#yzAdminV2 button:disabled{opacity:.45}',
      '#yzAdminV2 .ya-empty,#yzAdminV2 .ya-loading{padding:28px 12px;text-align:center;color:#9eb5a3}',
      '#yzAdminV2 .ya-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}',
      '#yzAdminV2 .ya-stat{padding:18px;border:1px solid #ffffff19;border-radius:15px;background:#ffffff08}',
      '#yzAdminV2 .ya-stat b{display:block;font-size:25px;color:#ffe49a}',
      '#yzAdminV2 .ya-stat span{font-size:12px;color:#9eb5a3}',
      '#yzAdminV2 .ya-note{font-size:11px;line-height:1.5;color:#8da394;margin:10px 2px}',
      '@media(max-width:520px){#yzAdminV2{padding:7px}#yzAdminV2 .ya-card{max-height:96dvh;border-radius:17px}#yzAdminV2 .ya-body{padding:10px}#yzAdminV2 .ya-tabs{grid-template-columns:repeat(2,minmax(0,1fr));padding:9px}#yzAdminV2 .ya-tab{min-width:0;padding:10px 7px;font-size:11px}#yzAdminV2 .ya-tab:last-child{grid-column:1/-1}}'
    ].join('');
    document.head.appendChild(s);
  }

  function ensureRoot() {
    if (root) return root;
    styles();
    root = document.createElement('div'); root.id = 'yzAdminV2';
    root.innerHTML = '<section class="ya-card"><header class="ya-head"><div><div class="ya-brand">' + (isOwner() ? 'YZITK · OWNER' : 'YZITK · ADMIN') + '</div><div class="ya-sub">' + (isOwner() ? 'Панель создателя · полный доступ' : 'Управление мессенджером') + '</div></div><button class="ya-close" type="button" aria-label="Закрыть">×</button></header><nav class="ya-tabs"><button class="ya-tab on" data-tab="users">Пользователи</button><button class="ya-tab" data-tab="chats">Чаты</button>' + (isOwner() ? '<button class="ya-tab" data-tab="groups">Группы</button>' : '') + '<button class="ya-tab" data-tab="premium">Premium</button><button class="ya-tab" data-tab="history">История</button><button class="ya-tab" data-tab="stats">Статистика</button></nav><main class="ya-body" id="yaBody"><div class="ya-loading">Загрузка…</div></main></section>';
    document.body.appendChild(root);
    $('.ya-close', root).onclick = close;
    root.addEventListener('click', e => { if (e.target === root) close(); });
    $('.ya-tabs', root).addEventListener('click', e => {
      const b = e.target.closest('[data-tab]'); if (!b) return;
      currentTab = b.dataset.tab;
      $('.ya-tabs', root).querySelectorAll('[data-tab]').forEach(x => x.classList.toggle('on', x === b));
      loadTab(currentTab);
    });
    $('#yaBody', root).addEventListener('click', handleAction);
    $('#yaBody', root).addEventListener('input', e => { if (e.target.id === 'yaSearch') renderUsers(e.target.value); });
    return root;
  }

  function close() { if (root) root.classList.remove('open'); }
  function body(html) { $('#yaBody', ensureRoot()).innerHTML = html; }

  async function checkAdmin() {
    if (isOwner()) return true;
    const s = db(); if (!s || !me()) return false;
    const r = await s.rpc('is_current_user_admin');
    if (r.error) throw r.error;
    return r.data === true;
  }

  async function open() {
    try {
      if (!(await checkAdmin())) { say('Нет прав администратора', 'red'); return; }
      ensureRoot().classList.add('open');
      currentTab = 'users';
      $('.ya-tabs', root).querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === 'users'));
      await loadTab('users');
    } catch (e) { say('Не удалось открыть админ-панель: ' + (e.message || e), 'red'); }
  }

  async function loadTab(tab) {
    if (tab === 'users') return loadUsers();
    if (tab === 'chats') return loadChats();
    if (tab === 'groups') return loadGroups();
    if (tab === 'premium') return loadPremium();
    if (tab === 'history') return loadHistory();
    if (tab === 'stats') return loadStats();
  }

  async function loadUsers() {
    body('<div class="ya-loading">Загружаем пользователей…</div>');
    const r = await db().from('profiles').select('id,username,display_name,email,is_admin,is_banned,banned_until,muted_until,created_at').order('created_at', {ascending:false}).limit(500);
    if (r.error) { body('<div class="ya-empty">Ошибка загрузки: ' + esc(r.error.message) + '</div>'); return; }
    users = r.data || [];
    body('<input class="ya-search" id="yaSearch" placeholder="Поиск по имени или @username"><div id="yaUsersList"></div><div class="ya-note">Блокировка, мут и выдача прав выполняются серверными проверками. Создатель и собственный аккаунт защищены от модерации.</div>');
    renderUsers('');
  }

  function renderUsers(query) {
    const q = String(query || '').trim().toLowerCase();
    const list = users.filter(u => [u.username,u.display_name,u.email].some(v => String(v || '').toLowerCase().includes(q)));
    const owner = isOwner();
    $('#yaUsersList', root).innerHTML = list.map(u => {
      const protectedUser = u.id === (me() || {}).id || String(u.email || '').toLowerCase() === 'levshlapa919@gmail.com';
      const tags = (String(u.email || '').toLowerCase() === 'levshlapa919@gmail.com' ? '<span class="ya-tag gold">Создатель · OWNER</span>' : (u.is_admin ? '<span class="ya-tag gold">Администратор</span>' : '')) +
        (u.is_banned ? '<span class="ya-tag red">Заблокирован</span>' : '') +
        (u.muted_until && Date.parse(u.muted_until) > Date.now() ? '<span class="ya-tag">Мут до ' + esc(new Date(u.muted_until).toLocaleString('ru-RU')) + '</span>' : '');
      const actions = '<button class="ya-action gold" data-act="details" data-uid="' + esc(u.id) + '">Данные</button>' + (protectedUser ? '<span class="ya-note">Защищённый аккаунт</span>' :
        '<button class="ya-action" data-act="mute" data-min="10" data-uid="' + esc(u.id) + '">Мут 10м</button>' +
        '<button class="ya-action" data-act="mute" data-min="60" data-uid="' + esc(u.id) + '">Мут 1ч</button>' +
        '<button class="ya-action" data-act="mute" data-min="1440" data-uid="' + esc(u.id) + '">Мут 24ч</button>' +
        '<button class="ya-action" data-act="unmute" data-uid="' + esc(u.id) + '">Снять мут</button>' +
        (u.is_banned ? '<button class="ya-action" data-act="unban" data-uid="' + esc(u.id) + '">Разбан аккаунта</button>' : '<button class="ya-action red" data-act="ban" data-uid="' + esc(u.id) + '">Бан аккаунта</button>') +
        '<button class="ya-action red" data-act="device-ban" data-uid="' + esc(u.id) + '">Бан устройства</button>' +
        '<button class="ya-action" data-act="device-unban" data-uid="' + esc(u.id) + '">Снять бан устройства</button>' +
        (owner ? '<button class="ya-action gold" data-act="admin" data-value="' + (!u.is_admin) + '" data-uid="' + esc(u.id) + '">' + (u.is_admin ? 'Снять админа' : 'Выдать админа') + '</button><button class="ya-action red" data-act="delete-user" data-uid="' + esc(u.id) + '">Удалить аккаунт</button>' : ''));
      return '<article class="ya-row"><div class="ya-info"><div class="ya-name">' + esc(u.display_name || u.username) + '</div><div class="ya-meta">@' + esc(u.username) + ' · ' + esc(u.email) + '</div><div class="ya-tags">' + tags + '</div></div><div class="ya-actions">' + actions + '</div></article>';
    }).join('') || '<div class="ya-empty">Пользователи не найдены</div>';
  }

  async function showUserDetails(uid) {
    const u = users.find(x => x.id === uid);
    if (!u) return;
    const protectedUser = uid === (me() || {}).id || String(u.email || '').toLowerCase() === 'levshlapa919@gmail.com';
    body('<button class="ya-action" data-back="users">← К списку</button>' +
      '<div class="ya-row" style="display:block"><div class="ya-name" style="font-size:17px">Данные аккаунта</div>' +
      '<div class="ya-meta">ID: ' + esc(u.id) + '</div>' +
      '<label class="ya-meta" for="yaEditUsername">Юзернейм</label><input id="yaEditUsername" maxlength="20" value="' + esc(u.username || '') + '" class="ya-search" style="margin:5px 0 12px">' +
      '<label class="ya-meta" for="yaEditDisplay">Отображаемое имя</label><input id="yaEditDisplay" maxlength="50" value="' + esc(u.display_name || '') + '" class="ya-search" style="margin:5px 0 12px">' +
      '<div class="ya-meta">Email аккаунта</div>' + (isOwner() && !protectedUser ? '<input id="yaEditEmail" type="email" maxlength="254" value="' + esc(u.email || '') + '" class="ya-search" style="margin:5px 0 12px"><button class="ya-action gold" data-act="save-email" data-uid="' + esc(uid) + '">Сменить почту</button>' : '<div class="ya-meta">' + esc(u.email || 'не указан') + '</div>') +
      '<div class="ya-meta">Регистрация: ' + (u.created_at ? esc(new Date(u.created_at).toLocaleString('ru-RU')) : 'нет данных') + '</div>' +
      '<div class="ya-actions" style="margin-top:14px">' +
      (protectedUser ? '<span class="ya-note">Изменение защищённого аккаунта недоступно</span>' : '<button class="ya-action gold" data-act="save-profile" data-uid="' + esc(uid) + '">Сохранить данные</button>') +
      (u.email ? '<button class="ya-action" data-act="reset-password" data-uid="' + esc(uid) + '">Отправить сброс пароля</button>' : '') +
      (isOwner() && !protectedUser ? '<button class="ya-action red" data-act="delete-user" data-uid="' + esc(uid) + '">Полностью удалить аккаунт</button>' : '') +
      '</div>' +
      (isOwner() && !protectedUser ? '<label class="ya-meta" for="yaNewPassword" style="display:block;margin-top:16px">Новый пароль пользователя</label><input id="yaNewPassword" type="password" minlength="10" maxlength="72" autocomplete="new-password" placeholder="Минимум 10 символов" class="ya-search" style="margin:5px 0 10px"><button class="ya-action gold" data-act="set-password" data-uid="' + esc(uid) + '">Задать новый пароль</button>' : '') +
      '<div class="ya-note">Пароль не показывается и не сохраняется в панели. Создатель может задать новый пароль через защищённую серверную функцию; также доступен сброс письмом.</div></div>');
  }

  async function handleAction(e) {
    const groupAction = e.target.closest('[data-gact]'); if (groupAction) { await handleGroupAction(groupAction); return; }
    const back = e.target.closest('[data-back]'); if (back) { loadTab(back.dataset.back); return; }
    const detail = e.target.closest('[data-act="details"]'); if (detail) { showUserDetails(detail.dataset.uid); return; }
    const groupCard = e.target.closest('[data-group-id]'); if (groupCard) { openGroup(groupCard.dataset.groupId); return; }
    const chat = e.target.closest('[data-chat]'); if (chat) { openChat(chat.dataset.chat); return; }
    const b = e.target.closest('[data-act],[data-premium]'); if (!b || busy) return;
    const uid = b.dataset.uid; if (!uid) return;
    if (b.dataset.act === 'save-email') {
      if (!isOwner()) { say('Только создатель может менять почту', 'red'); return; }
      const email = ($('#yaEditEmail', root).value || '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { say('Введите корректный email', 'red'); return; }
      if (!window.confirm('Изменить email этого аккаунта на ' + email + '?')) return;
      b.disabled = true;
      const result = await db().functions.invoke('owner-manage-accounts', { body: { action: 'set-email', user_id: uid, email } });
      if (result.error || !result.data || result.data.ok !== true) { say('Не удалось сменить почту: ' + ((result.data && result.data.error) || (result.error && result.error.message) || 'ошибка сервера'), 'red'); b.disabled = false; return; }
      say('Почта аккаунта изменена');
      await loadUsers();
      return;
    }
    if (b.dataset.act === 'delete-user') {
      if (!isOwner()) { say('Только создатель может удалять аккаунты', 'red'); return; }
      const typed = window.prompt('Полностью удалить аккаунт вместе с профилем и связанными данными? Для подтверждения введи DELETE.');
      if (typed !== 'DELETE') { say('Удаление отменено'); return; }
      b.disabled = true;
      const result = await db().functions.invoke('owner-manage-accounts', { body: { action: 'delete-user', user_id: uid } });
      if (result.error || !result.data || result.data.ok !== true) { say('Не удалось удалить аккаунт: ' + ((result.data && result.data.error) || (result.error && result.error.message) || 'ошибка сервера'), 'red'); b.disabled = false; return; }
      say('Аккаунт полностью удалён');
      await loadUsers();
      return;
    }
    if (b.dataset.act === 'device-ban' || b.dataset.act === 'device-unban') {
      if (!(await checkAdmin())) { say('Нет прав администратора', 'red'); return; }
      const ban = b.dataset.act === 'device-ban';
      if (!window.confirm(ban
        ? 'Заблокировать все устройства, с которых этот пользователь входил в YZITK?'
        : 'Снять блокировку со всех зарегистрированных устройств этого пользователя?')) return;
      b.disabled = true;
      const result = await db().functions.invoke('yzitk-device-ban', {
        body: { action: ban ? 'ban-user-devices' : 'unban-user-devices', user_id: uid }
      });
      if (result.error || !result.data || result.data.ok !== true) {
        say('Не удалось выполнить действие: ' + ((result.data && result.data.error) || (result.error && result.error.message) || 'ошибка сервера'), 'red');
        b.disabled = false;
        return;
      }
      say((ban ? 'Устройства заблокированы: ' : 'Блокировка устройств снята: ') + Number(result.data.count || 0));
      await loadUsers();
      return;
    }
    if (b.dataset.act === 'reset-password') {
      const u = users.find(x => x.id === uid);
      if (!u || !u.email) { say('У пользователя нет email', 'red'); return; }
      if (!(await checkAdmin())) { say('Нет прав администратора', 'red'); return; }
      if (!window.confirm('Отправить письмо для сброса пароля на ' + u.email + '?')) return;
      const rr = await db().auth.resetPasswordForEmail(u.email, { redirectTo: location.origin + location.pathname });
      if (rr.error) { say('Ошибка отправки: ' + rr.error.message, 'red'); return; }
      say('Письмо для сброса отправлено на ' + u.email);
      return;
    }
    if (b.dataset.act === 'set-password') {
      if (!isOwner()) { say('Только создатель может задавать пароль', 'red'); return; }
      const passwordInput = $('#yaNewPassword', root);
      const password = passwordInput ? passwordInput.value : '';
      if (password.length < 10 || password.length > 72) { say('Пароль должен содержать от 10 до 72 символов', 'red'); return; }
      if (!window.confirm('Задать новый пароль этому аккаунту? Старый пароль восстановить нельзя.')) return;
      b.disabled = true;
      const result = await db().functions.invoke('owner-set-user-password', { body: { user_id: uid, password } });
      if (result.error || !result.data || result.data.ok !== true) {
        say('Не удалось сменить пароль: ' + ((result.data && result.data.error) || (result.error && result.error.message) || 'ошибка сервера'), 'red');
        b.disabled = false;
        return;
      }
      if (passwordInput) passwordInput.value = '';
      say('Новый пароль установлен');
      b.disabled = false;
      return;
    }
    busy = true; b.disabled = true;
    try {
      let r;
      if (b.dataset.act === 'save-profile') {
        if (!(await checkAdmin())) throw new Error('Нет прав администратора');
        const username = ($('#yaEditUsername', root).value || '').trim().replace(/^@/, '');
        const display_name = ($('#yaEditDisplay', root).value || '').trim();
        if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) throw new Error('Юзернейм: 3–20 символов, латиница, цифры и _');
        if (!display_name || display_name.length > 50) throw new Error('Имя должно быть от 1 до 50 символов');
        const upd = await db().from('profiles').update({username, display_name}).eq('id', uid);
        if (upd.error) throw upd.error;
        say('Данные профиля обновлены');
        await loadUsers();
        return;
      }
      if (b.dataset.act === 'ban') r = await db().rpc('admin_ban', {p_user:uid,p_minutes:null});
      else if (b.dataset.act === 'unban') r = await db().rpc('admin_unban', {p_user:uid});
      else if (b.dataset.act === 'mute') r = await db().rpc('admin_mute', {p_user:uid,p_minutes:Number(b.dataset.min)});
      else if (b.dataset.act === 'unmute') r = await db().rpc('admin_mute', {p_user:uid,p_minutes:0});
      else if (b.dataset.act === 'admin') r = await db().rpc('admin_set_admin', {p_user:uid,p_admin:b.dataset.value === 'true'});
      else if (b.dataset.premium === 'grant') r = await db().rpc('admin_set_premium', {p_user:uid,p_active:true,p_days:30});
      else if (b.dataset.premium === 'revoke') r = await db().rpc('admin_set_premium', {p_user:uid,p_active:false,p_days:30});
      if (!r) throw new Error('Неизвестное действие');
      if (r.error) throw r.error;
      if (!r.data || r.data.ok !== true) throw new Error((r.data && r.data.error) || 'Сервер отклонил действие');
      say('Изменения сохранены');
      await loadTab(currentTab);
    } catch (err) { say('Ошибка: ' + (err.message || err), 'red'); b.disabled = false; }
    finally { busy = false; }
  }


  async function loadGroups() {
    if (!isOwner()) { body('<div class="ya-empty">Раздел доступен только создателю</div>'); return; }
    body('<div class="ya-loading">Загружаем группы…</div>');
    const r = await db().from('chats').select('id,name,description,created_at,chat_members(user_id)').eq('type','group').order('created_at',{ascending:false}).limit(300);
    if (r.error) { body('<div class="ya-empty">Ошибка загрузки групп: ' + esc(r.error.message) + '</div>'); return; }
    body('<div class="ya-note">Полное управление группами: название, описание, участники и администраторы. Действия доступны только создателю.</div>' +
      (r.data || []).map(g => '<button class="ya-row" style="width:100%;text-align:left;color:inherit" data-group-id="' + esc(g.id) + '"><div class="ya-info"><div class="ya-name">' + esc(g.name || 'Группа без названия') + '</div><div class="ya-meta">' + (g.chat_members || []).length + ' участников · ' + esc(g.description || 'Без описания') + '</div></div><span class="ya-tag">Управлять</span></button>').join('') || '<div class="ya-empty">Групп пока нет</div>');
  }

  async function openGroup(id) {
    body('<div class="ya-loading">Загружаем управление группой…</div>');
    const [g,m,a] = await Promise.all([
      db().from('chats').select('id,name,description').eq('id',id).eq('type','group').maybeSingle(),
      db().from('chat_members').select('user_id,profiles(username,display_name)').eq('chat_id',id),
      db().from('group_admins').select('user_id').eq('chat_id',id)
    ]);
    if (g.error || m.error || a.error || !g.data) { body('<button class="ya-action" data-back="groups">← К группам</button><div class="ya-empty">Ошибка: ' + esc((g.error || m.error || a.error || {}).message || 'Группа не найдена') + '</div>'); return; }
    const admins = new Set((a.data || []).map(x => x.user_id));
    body('<button class="ya-action" data-back="groups">← К группам</button><div class="ya-row" style="display:block"><div class="ya-name">Настройки группы</div><label class="ya-meta" for="yaGroupName">Название</label><input id="yaGroupName" maxlength="80" class="ya-search" value="' + esc(g.data.name || '') + '"><label class="ya-meta" for="yaGroupDescription">Описание</label><textarea id="yaGroupDescription" maxlength="500" class="ya-search" rows="3">' + esc(g.data.description || '') + '</textarea><button class="ya-action gold" data-gact="rename" data-chat-id="' + esc(id) + '">Сохранить группу</button> <button class="ya-action red" data-gact="delete-group" data-chat-id="' + esc(id) + '">Удалить группу</button></div>' +
      '<div class="ya-row" style="display:block"><div class="ya-name">Добавить участника</div><input id="yaGroupAddUser" class="ya-search" placeholder="Точный @username"><button class="ya-action gold" data-gact="add-member" data-chat-id="' + esc(id) + '">Добавить</button></div><div class="ya-name" style="margin:14px 3px">Участники (' + (m.data || []).length + ')</div>' +
      (m.data || []).map(x => '<article class="ya-row"><div class="ya-info"><div class="ya-name">' + esc((x.profiles && (x.profiles.display_name || x.profiles.username)) || x.user_id) + '</div><div class="ya-meta">@' + esc((x.profiles && x.profiles.username) || '—') + '</div><div class="ya-tags">' + (admins.has(x.user_id) ? '<span class="ya-tag gold">Администратор группы</span>' : '<span class="ya-tag">Участник</span>') + '</div></div><div class="ya-actions"><button class="ya-action gold" data-gact="set-group-admin" data-value="' + (!admins.has(x.user_id)) + '" data-chat-id="' + esc(id) + '" data-uid="' + esc(x.user_id) + '">' + (admins.has(x.user_id) ? 'Снять админа' : 'Выдать админа') + '</button><button class="ya-action red" data-gact="remove-member" data-chat-id="' + esc(id) + '" data-uid="' + esc(x.user_id) + '">Удалить</button></div></article>').join('') || '<div class="ya-empty">В группе пока нет участников</div>');
  }

  async function handleGroupAction(b) {
    if (!isOwner()) { say('Только создатель может управлять группами', 'red'); return; }
    if (busy) return;
    const chatId = b.dataset.chatId;
    const action = b.dataset.gact;
    const payload = { action, chat_id: chatId };
    if (action === 'rename') {
      payload.name = ($('#yaGroupName', root).value || '').trim();
      payload.description = ($('#yaGroupDescription', root).value || '').trim();
    } else if (action === 'add-member') {
      const username = ($('#yaGroupAddUser', root).value || '').trim().replace(/^@/,'');
      if (!username) { say('Введи юзернейм', 'red'); return; }
      const found = await db().from('profiles').select('id').eq('username', username).maybeSingle();
      if (found.error || !found.data) { say('Пользователь не найден', 'red'); return; }
      payload.user_id = found.data.id;
    } else if (action === 'remove-member' || action === 'set-group-admin') {
      payload.user_id = b.dataset.uid;
      if (action === 'set-group-admin') payload.name = b.dataset.value;
    }
    if (action === 'delete-group' && !window.confirm('Удалить группу и всю её переписку? Это действие необратимо.')) return;
    if (action === 'remove-member' && !window.confirm('Удалить пользователя из группы?')) return;
    busy = true; b.disabled = true;
    try {
      const result = await db().functions.invoke('owner-manage-groups', { body: payload });
      if (result.error || !result.data || result.data.ok !== true) throw new Error((result.data && result.data.error) || (result.error && result.error.message) || 'Ошибка сервера');
      say('Изменения группы сохранены');
      if (action === 'delete-group') await loadGroups(); else await openGroup(chatId);
    } catch (e) { say('Ошибка: ' + (e.message || e), 'red'); b.disabled = false; }
    finally { busy = false; }
  }

  async function loadChats() {
    body('<div class="ya-loading">Загружаем чаты…</div>');
    const r = await db().from('chats').select('id,type,name,created_at,chat_members(user_id,profiles(username,display_name))').order('created_at', {ascending:false}).limit(150);
    if (r.error) { body('<div class="ya-empty">Ошибка загрузки чатов: ' + esc(r.error.message) + '</div>'); return; }
    body((r.data || []).map(c => {
      const names = (c.chat_members || []).map(m => m.profiles && (m.profiles.display_name || m.profiles.username)).filter(Boolean);
      const label = c.type === 'group' ? (c.name || 'Группа') : (names.join(', ') || 'Личный чат');
      return '<button class="ya-row" style="width:100%;text-align:left;color:inherit" data-chat="' + esc(c.id) + '"><div class="ya-info"><div class="ya-name">' + esc(label) + '</div><div class="ya-meta">' + (c.type === 'group' ? 'Группа' : 'Личный чат') + ' · ' + names.length + ' участников · ' + esc(new Date(c.created_at).toLocaleDateString('ru-RU')) + '</div></div><span class="ya-tag">Открыть</span></button>';
    }).join('') || '<div class="ya-empty">Чатов пока нет</div>');
  }

  async function openChat(id) {
    body('<div class="ya-loading">Загружаем переписку…</div>');
    const [chat,msg] = await Promise.all([
      db().from('chats').select('id,type,name').eq('id',id).maybeSingle(),
      db().from('messages').select('id,sender_id,content,created_at').eq('chat_id',id).order('created_at',{ascending:false}).limit(80)
    ]);
    if (chat.error || msg.error) { body('<button class="ya-action" data-back="chats">← Назад к чатам</button><div class="ya-empty">Ошибка: ' + esc((chat.error || msg.error).message) + '</div>'); return; }
    const ids = [...new Set((msg.data || []).map(x => x.sender_id).filter(Boolean))];
    let profiles = {};
    if (ids.length) {
      const p = await db().from('profiles').select('id,username,display_name').in('id',ids);
      if (!p.error) (p.data || []).forEach(x => profiles[x.id] = x);
    }
    const title = chat.data && (chat.data.name || (chat.data.type === 'group' ? 'Группа' : 'Личный чат'));
    body('<button class="ya-action" data-back="chats">← Назад к чатам</button><div class="ya-note">Чат: ' + esc(title || 'Переписка') + ' · последние 80 сообщений · только просмотр</div>' +
      (msg.data || []).map(m => '<article class="ya-row"><div class="ya-info"><div class="ya-name">' + esc((profiles[m.sender_id] && (profiles[m.sender_id].display_name || profiles[m.sender_id].username)) || 'Пользователь') + '</div><div class="ya-meta">' + esc(new Date(m.created_at).toLocaleString('ru-RU')) + '</div><div style="white-space:pre-wrap;overflow-wrap:anywhere;margin-top:7px">' + esc(m.content) + '</div></div></article>').join('') || '<div class="ya-empty">Сообщений нет</div>');
  }

  async function loadHistory() {
    body('<div class="ya-loading">Загружаем историю регистраций…</div>');
    const r = await db().from('registrations').select('username,email,created_at').order('created_at',{ascending:false}).limit(300);
    if (r.error) { body('<div class="ya-empty">История недоступна: ' + esc(r.error.message) + '</div>'); return; }
    body((r.data || []).map((x,i) => '<article class="ya-row"><div class="ya-info"><div class="ya-name">' + (i+1) + '. @' + esc(x.username) + '</div><div class="ya-meta">' + esc(x.email) + ' · ' + esc(new Date(x.created_at).toLocaleString('ru-RU')) + '</div></div></article>').join('') || '<div class="ya-empty">История регистраций пуста</div>');
  }

  async function loadPremium() {
    body('<div class="ya-loading">Загружаем подписки…</div>');
    const [p,s] = await Promise.all([
      db().from('profiles').select('id,username,display_name').order('username').limit(500),
      db().from('premium_subscriptions').select('user_id,plan,status,expires_at')
    ]);
    if (p.error || s.error) { body('<div class="ya-empty">Ошибка: ' + esc((p.error || s.error).message) + '</div>'); return; }
    const subs = Object.create(null); (s.data || []).forEach(x => subs[x.user_id] = x);
    const owner = isOwner();
    body('<div class="ya-note">Выдача Premium администратором не списывает TIX. Покупка пользователем через вкладку Premium списывает 1000 TIX за 30 дней.</div>' +
      (p.data || []).map(u => {
        const sub = subs[u.id], active = !!(sub && sub.status === 'active' && sub.expires_at && Date.parse(sub.expires_at) > Date.now());
        return '<article class="ya-row"><div class="ya-info"><div class="ya-name">' + esc(u.display_name || u.username) + '</div><div class="ya-meta">@' + esc(u.username) + ' · ' + (active ? 'до ' + esc(new Date(sub.expires_at).toLocaleDateString('ru-RU')) : 'не активна') + '</div></div><div class="ya-actions">' +
          (owner ? (active ? '<button class="ya-action red" data-premium="revoke" data-uid="' + esc(u.id) + '">Отключить</button>' : '<button class="ya-action gold" data-premium="grant" data-uid="' + esc(u.id) + '">Выдать 30 дней</button>') : '<span class="ya-note">Управление подпиской — только создатель</span>') +
          '</div></article>';
      }).join(''));
  }

  async function loadStats() {
    body('<div class="ya-loading">Считаем статистику…</div>');
    const tables = ['profiles','chats','messages','premium_subscriptions'];
    const results = await Promise.all(tables.map(t => db().from(t).select(t === 'premium_subscriptions' ? 'user_id' : 'id', {count:'exact',head:true})));
    const labels = ['Пользователи','Чаты','Сообщения','Записи Premium'];
    body('<div class="ya-stats">' + results.map((r,i) => '<div class="ya-stat"><b>' + (r.error ? '—' : Number(r.count || 0).toLocaleString('ru-RU')) + '</b><span>' + labels[i] + '</span></div>').join('') + '</div><div class="ya-note">Статистика отображает данные, доступные серверной роли администратора.</div>');
  }

  function syncButton() {
    const b = $('#btnAdmin'); if (!b) return;
    const u = me(); b.classList.toggle('hidden', !(u && (u.is_admin || isOwner())));
    b.setAttribute('aria-label', isOwner() ? 'Открыть панель создателя' : 'Открыть админ-панель');
  }

  function install() {
    syncButton();
    if (typeof window.renderMe === 'function' && !window.renderMe.__yzAdminV2) {
      const old = window.renderMe;
      const wrapped = function () { const out = old.apply(this, arguments); syncButton(); return out; };
      wrapped.__yzAdminV2 = true; window.renderMe = wrapped;
    }
    window.YZITKAdminOpen = open;
    const b = $('#btnAdmin');
    if (b) b.onclick = e => { if (e) e.preventDefault(); open(); };
    document.addEventListener('visibilitychange', syncButton);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, {once:true});
  else install();
})();