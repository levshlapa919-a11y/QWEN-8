/* YZITK Profile World: levels, frames, business card, pet, username history and effects */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const db = () => typeof sb !== 'undefined' && sb;
  const me = () => typeof ME !== 'undefined' && ME;
  const say = (s, k) => { try { if (typeof toast === 'function') toast(s, k); } catch (_) {} };
  const defaults = {
    frame: 'ice', effect: 'aurora',
    card: { title: 'Моя визитка', subtitle: 'На связи в YZITK', link: '' },
    pet: { kind: 'fox', name: 'Пиксель', mood: 65, points: 0 }
  };
  const pets = { fox: '🦊', cat: '🐈', dog: '🐶', dragon: '🐉', slime: '🟢', penguin: '🐧' };
  const frames = { none: 'Без рамки', ice: 'Лёд', gold: 'Золото', neon: 'Неон', ruby: 'Рубин', cosmic: 'Космос' };
  const effects = { none: 'Без эффекта', aurora: 'Северное сияние', pulse: 'Пульсация', stars: 'Звёзды', glass: 'Стекло' };
  const frameLevel = { none: 1, ice: 1, gold: 3, neon: 5, ruby: 8, cosmic: 12 };
  const cache = Object.create(null);
  let ownStats = null, ownHistory = [], lastOwn = '', lastPublic = '';
  const norm = d => {
    d = d && typeof d === 'object' ? d : {};
    const card = d.card && typeof d.card === 'object' ? d.card : {};
    const pet = d.pet && typeof d.pet === 'object' ? d.pet : {};
    return {
      frame: frames[d.frame] ? d.frame : 'ice',
      effect: effects[d.effect] ? d.effect : 'aurora',
      card: { title: String(card.title || defaults.card.title).slice(0, 40), subtitle: String(card.subtitle || defaults.card.subtitle).slice(0, 100), link: String(card.link || '').slice(0, 300) },
      pet: { kind: pets[pet.kind] ? pet.kind : 'fox', name: String(pet.name || 'Пиксель').slice(0, 20), mood: Math.max(0, Math.min(100, Number(pet.mood) || 0)), points: Math.max(0, Number(pet.points) || 0), level: Math.max(1, Number(pet.level) || 1) }
    };
  };
  async function load(uid) {
    if (!uid) return norm(defaults);
    if (cache[uid]) return cache[uid];
    const r = await db().from('profile_world').select('data').eq('user_id', uid).maybeSingle();
    if (r.error) throw r.error;
    cache[uid] = norm(r.data && r.data.data);
    return cache[uid];
  }
  async function save(d) {
    const u = me();
    if (!u || !db()) throw new Error('Нет активной сессии');
    const data = norm(d);
    const r = await db().from('profile_world').upsert({ user_id: u.id, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }).select('data').single();
    if (r.error) throw r.error;
    cache[u.id] = norm(r.data.data);
    return cache[u.id];
  }
  function levelFor(xp) {
    let level = Math.floor(Math.sqrt(Math.max(0, xp) / 60)) + 1;
    const floor = (level - 1) * (level - 1) * 60;
    const next = level * level * 60;
    return { level, current: Math.max(0, xp - floor), needed: next - floor, percent: Math.min(100, Math.round((xp - floor) / Math.max(1, next - floor) * 100)) };
  }
  async function stats(uid) {
    if (uid === me()?.id && ownStats) return ownStats;
    const [m, c] = await Promise.all([
      db().from('messages').select('id', { count: 'exact', head: true }).eq('sender_id', uid),
      db().from('calls').select('id', { count: 'exact', head: true }).eq('caller_id', uid)
    ]);
    const p = (typeof PROFILES !== 'undefined' && PROFILES[uid]) || (typeof USERS !== 'undefined' && USERS.find(x => x.id === uid)) || {};
    const days = p.created_at ? Math.max(0, Math.floor((Date.now() - Date.parse(p.created_at)) / 86400000)) : 0;
    const messages = m.error ? 0 : (m.count || 0), calls = c.error ? 0 : (c.count || 0);
    const xp = messages * 2 + calls * 8 + days;
    const result = { xp, messages, calls, days, ...levelFor(xp) };
    if (uid === me()?.id) ownStats = result;
    return result;
  }
  async function history(uid) {
    const r = await db().from('username_history').select('old_username,new_username,changed_at').eq('user_id', uid).order('changed_at', { ascending: false }).limit(10);
    if (r.error) throw r.error;
    return r.data || [];
  }
  function avatarTarget(root) {
    return [
      $('.yzgp-cover-avatar', root),
      $('.yzgp-public-avatar-slot', root),
      $('#uAva .ava'),
      $('#meCard .ava')
    ].filter(Boolean);
  }
  function applyLook(root, d) {
    if (!root) return;
    const frame = 'yzpw-frame-' + d.frame, effect = 'yzpw-effect-' + d.effect;
    avatarTarget(root).forEach(el => {
      Object.keys(frames).forEach(k => el.classList.remove('yzpw-frame-' + k));
      el.classList.add(frame);
    });
    const hero = $('#uProfileHero', root) || $('#yzgpPublicHero', root) || $('.yzitk-profile-cover', root) || $('.yzgp-preview-cover', root);
    if (hero) {
      Object.keys(effects).forEach(k => hero.classList.remove('yzpw-effect-' + k));
      hero.classList.add(effect);
    }
  }
  function progressHtml(s) {
    return '<div class="yzpw-level-row"><div><span class="yzpw-eyebrow">УРОВЕНЬ АККАУНТА</span><strong>Уровень ' + s.level + '</strong></div><b>' + s.xp.toLocaleString('ru-RU') + ' XP</b></div>' +
      '<div class="yzpw-progress"><i style="width:' + s.percent + '%"></i></div>' +
      '<div class="yzpw-muted">До следующего уровня: ' + Math.max(0, s.needed - s.current).toLocaleString('ru-RU') + ' XP · сообщения, звонки и активность</div>' +
      '<div class="yzpw-stats"><span><b>' + s.messages.toLocaleString('ru-RU') + '</b><small>сообщений</small></span><span><b>' + s.calls.toLocaleString('ru-RU') + '</b><small>звонков</small></span><span><b>' + s.days.toLocaleString('ru-RU') + '</b><small>дней в YZITK</small></span></div>';
  }
  function petHtml(d, own) {
    const p = d.pet;
    return '<div class="yzpw-pet-card"><div class="yzpw-pet-art">' + pets[p.kind] + '</div><div class="yzpw-pet-info"><b>' + esc(p.name) + '</b><small>' + (p.mood >= 75 ? 'Отличное настроение' : p.mood >= 40 ? 'В хорошем настроении' : 'Хочет внимания') + '</small><div class="yzpw-mood"><i style="width:' + p.mood + '%"></i></div><small>Настроение · ' + p.mood + '%</small></div>' + (own ? '<button type="button" class="yzpw-pet-btn" id="yzpwPet">Погладить</button>' : '') + '</div>';
  }
  function cardHtml(d) {
    const c = d.card, valid = /^https:\/\/\S+$/i.test(c.link);
    return '<div class="yzpw-business"><div class="yzpw-business-mark">Y</div><div class="yzpw-business-copy"><span>YZITK · DIGITAL CARD</span><b>' + esc(c.title) + '</b><small>' + esc(c.subtitle) + '</small>' + (valid ? '<a href="' + esc(c.link) + '" target="_blank" rel="noopener noreferrer">Открыть ссылку ↗</a>' : '') + '</div></div>';
  }
  function historyHtml(rows, current) {
    if (!rows.length) return '<div class="yzpw-muted">История начнёт собираться после первой смены юзернейма.</div>';
    return '<div class="yzpw-history">' + rows.map(r => '<div><span>@' + esc(r.old_username) + '</span><i>→</i><b>@' + esc(r.new_username) + '</b><small>' + new Date(r.changed_at).toLocaleDateString('ru-RU') + '</small></div>').join('') + '</div>';
  }
  function ownHtml(d, s, rows) {
    return '<section class="yzpw-panel" id="yzpwOwn">' +
      '<div class="yzpw-head"><span>01 / PROGRESSION</span><b>Мой уровень</b></div>' + progressHtml(s) +
      '<div class="yzpw-sep"></div><div class="yzpw-head"><span>02 / IDENTITY</span><b>Оформление аватара</b></div>' +
      '<div class="yzpw-edit-grid"><label>Рамка<select id="yzpwFrame">' + Object.keys(frames).map(k => '<option value="' + k + '"' + (d.frame === k ? ' selected' : '') + (s.level < (frameLevel[k] || 1) ? ' disabled' : '') + '>' + frames[k] + ((frameLevel[k] || 1) > 1 ? ' · ур. ' + frameLevel[k] : '') + '</option>').join('') + '</select></label>' +
      '<label>Эффект профиля<select id="yzpwEffect">' + Object.keys(effects).map(k => '<option value="' + k + '"' + (d.effect === k ? ' selected' : '') + '>' + effects[k] + '</option>').join('') + '</select></label></div>' +
      '<div class="yzpw-sep"></div><div class="yzpw-head"><span>03 / BUSINESS CARD</span><b>Моя визитка</b></div>' +
      '<div class="yzpw-edit-grid"><label>Заголовок<input id="yzpwCardTitle" maxlength="40" value="' + esc(d.card.title) + '"></label><label>Подпись<input id="yzpwCardSub" maxlength="100" value="' + esc(d.card.subtitle) + '"></label><label class="wide">Ссылка (необязательно)<input id="yzpwCardLink" maxlength="300" placeholder="https://..." value="' + esc(d.card.link) + '"></label></div>' +
      '<div class="yzpw-card-preview">' + cardHtml(d) + '</div>' +
      '<div class="yzpw-sep"></div><div class="yzpw-head"><span>04 / COMPANION</span><b>Питомец профиля</b></div>' +
      '<div class="yzpw-edit-grid"><label>Питомец<select id="yzpwPetKind">' + Object.keys(pets).map(k => '<option value="' + k + '"' + (d.pet.kind === k ? ' selected' : '') + '>' + pets[k] + ' ' + ({fox:'Лис',cat:'Кот',dog:'Пёс',dragon:'Дракон',slime:'Слайм',penguin:'Пингвин'}[k]) + '</option>').join('') + '</select></label><label>Имя питомца<input id="yzpwPetName" maxlength="20" value="' + esc(d.pet.name) + '"></label></div>' + petHtml(d, true) +
      '<div class="yzpw-sep"></div><div class="yzpw-head"><span>05 / HISTORY</span><b>История юзернеймов</b></div>' + historyHtml(rows, '') +
      '<button type="button" class="yzpw-save" id="yzpwSave">Сохранить оформление</button><div class="yzpw-note">XP считается автоматически. Рамка, визитка и питомец сохраняются в аккаунте.</div></section>';
  }
  function publicHtml(d, s, rows) {
    return '<section class="yzpw-panel yzpw-public" id="yzpwPublic">' +
      '<div class="yzpw-head"><span>YZITK / LEVEL</span><b>Уровень ' + s.level + '</b></div>' + progressHtml(s) +
      '<div class="yzpw-sep"></div><div class="yzpw-head"><span>PERSONAL CARD</span><b>Визитка</b></div>' + cardHtml(d) +
      '<div class="yzpw-sep"></div><div class="yzpw-head"><span>COMPANION</span><b>Питомец</b></div>' + petHtml(d, false) +
      '<div class="yzpw-sep"></div><div class="yzpw-head"><span>USERNAME LOG</span><b>История юзернеймов</b></div>' + historyHtml(rows, '') +
      '</section>';
  }
  function collectOwn() {
    const old = cache[me().id] || norm(defaults);
    return norm({
      frame: $('#yzpwFrame')?.value || old.frame,
      effect: $('#yzpwEffect')?.value || old.effect,
      card: { title: $('#yzpwCardTitle')?.value || old.card.title, subtitle: $('#yzpwCardSub')?.value || old.card.subtitle, link: $('#yzpwCardLink')?.value || old.card.link },
      pet: { kind: $('#yzpwPetKind')?.value || old.pet.kind, name: $('#yzpwPetName')?.value || old.pet.name, mood: old.pet.mood, points: old.pet.points, level: old.pet.level }
    });
  }
  async function renderOwn() {
    const u = me(), panel = $('#profileOverlay .modal');
    if (!u || !panel || !$('#profileOverlay').classList.contains('open')) return;
    const wrap = $('#yzgpOwnWrap', panel), summary = $('.yzgp-profile-summary', wrap || panel);
    if (!summary) return;
    const d = await load(u.id);
    const [s, rows] = await Promise.all([stats(u.id), history(u.id)]);
    ownHistory = rows;
    let box = $('#yzpwOwn', panel);
    if (!box) { box = document.createElement('div'); box.id = 'yzpwOwn'; (wrap || panel).appendChild(box); }
    box.outerHTML = ownHtml(d, s, rows);
    applyLook(panel, d);
    const saveBtn = $('#yzpwSave', panel);
    if (saveBtn) saveBtn.onclick = async () => {
      const v = collectOwn();
      if (v.card.link && !/^https:\/\/\S+$/i.test(v.card.link)) return say('Ссылка должна начинаться с https://', 'red');
      saveBtn.disabled = true; saveBtn.textContent = 'Сохраняем…';
      try { await save(v); say('Профиль обновлён'); await renderOwn(); await renderPublicIfOpen(u.id); }
      catch (e) { say('Не удалось сохранить: ' + (e.message || 'ошибка'), 'red'); saveBtn.disabled = false; saveBtn.textContent = 'Сохранить оформление'; }
    };
    const petBtn = $('#yzpwPet', panel);
    if (petBtn) petBtn.onclick = async () => {
      const v = norm(cache[u.id]); v.pet.mood = Math.min(100, v.pet.mood + 12); v.pet.points += 12;
      if (v.pet.points >= 100) { v.pet.points -= 100; v.pet.level += 1; v.pet.mood = 100; say('Питомец получил новый уровень!'); }
      try { await save(v); await renderOwn(); } catch (e) { say('Не удалось обновить питомца', 'red'); }
    };
  }
  async function renderPublic(uid) {
    const ov = $('#userOverlay'), panel = ov && ov.querySelector('.modal');
    if (!panel || !uid || !ov.classList.contains('open')) return;
    const d = await load(uid);
    const [s, rows] = await Promise.all([stats(uid), history(uid)]);
    let box = $('#yzpwPublic', panel);
    if (!box) { box = document.createElement('div'); box.id = 'yzpwPublic'; const gift = $('#uGiftSec', panel); if (gift) gift.before(box); else panel.appendChild(box); }
    box.outerHTML = publicHtml(d, s, rows);
    applyLook(panel, d);
  }
  async function renderPublicIfOpen(uid) {
    if ($('#userOverlay')?.classList.contains('open') && $('#uName')?.dataset.uid === uid) await renderPublic(uid);
  }
  function schedule() {
    const own = $('#profileOverlay'), pub = $('#userOverlay');
    if (own && own.classList.contains('open')) {
      const uid = me()?.id;
      if (uid && (uid !== lastOwn || !$('#yzpwOwn'))) { lastOwn = uid; renderOwn().catch(e => console.warn('[YZITK Profile World]', e)); }
    } else lastOwn = '';
    if (pub && pub.classList.contains('open')) {
      const uid = $('#uName')?.dataset.uid;
      if (uid && uid !== lastPublic) { lastPublic = uid; renderPublic(uid).catch(e => console.warn('[YZITK Profile World]', e)); }
    } else lastPublic = '';
  }
  function init() {
    const own = $('#profileOverlay'), pub = $('#userOverlay');
    if (own) new MutationObserver(() => { if (own.classList.contains('open')) { lastOwn = ''; schedule(); } }).observe(own, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    if (pub) new MutationObserver(() => { if (pub.classList.contains('open')) { lastPublic = ''; schedule(); } }).observe(pub, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    document.addEventListener('click', e => {
      if (e.target.closest('#meCard')) { lastOwn = ''; setTimeout(schedule, 180); }
      if (e.target.closest('#uWrite')) { lastPublic = ''; }
    });
    setTimeout(schedule, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true }); else init();
  window.YZITKProfileWorld = { refresh: () => { ownStats = null; lastOwn = ''; lastPublic = ''; schedule(); } };
})();