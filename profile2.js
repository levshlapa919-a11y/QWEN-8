/* golda-mesenger: профиль на весь экран как в Telegram, подарки и NFT, магазин подарков, меню ботов */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => { let s = String(n == null ? 0 : n).split('.')[0]; if (/^-?inf/i.test(s)) return s[0] === '-' ? '-∞' : '∞'; if (/e\+/i.test(s)) { const m = (+n).toPrecision(15).match(/^(\d)\.?(\d*?)0*e\+(\d+)$/); if (m) s = m[1] + m[2] + '0'.repeat(+m[3] - m[2].length); } if (!/^-?\d+$/.test(s)) s = String(Math.floor(+n || 0)); return s.replace(/\B(?=(\d{3})+(?!\d))/g, ' '); };
  const bigN = v => { const s = String(v).replace(/\s/g, ''); return /^\d{1,60}$/.test(s) && /[1-9]/.test(s) ? s.replace(/^0+/, '') : null; };
  const bv = r => (r.data && (r.data.balance_t != null ? r.data.balance_t : r.data.balance)) || 0;
  const GOLD = '00000000-0000-4000-8000-000000901d07', GOLDA = '00000000-0000-4000-8000-00000000b001', PRIME = '00000000-0000-4000-8000-00000000b002';
  const OWNERS = ['03d24548-56f1-4329-a7f0-466c18b8a8c9', '6c02c4d5-c674-432d-9a5c-86e31c465790'];
  const isOwner = () => OWNERS.includes(meId());
  const BOTS = { [GOLD]: 'gold', [GOLDA]: 'golda', [PRIME]: 'prime' };
  const RAR = { common: 'Обычный', uncommon: 'Необычный', rare: 'Редкий', epic: 'Эпический', legendary: 'Легендарный' };
  const meId = () => (typeof ME !== 'undefined' && ME) ? ME.id : null;
  /* анимированные эмодзи (Noto Animated Emoji); если анимации нет — обычный эмодзи с лёгким покачиванием */
  const ae = e => { const cp = [...String(e)].map(c => c.codePointAt(0).toString(16)).join('_'); return `<img class="ae" alt="${E(e)}" data-e="${E(e)}" data-t="0" src="https://fonts.gstatic.com/s/e/notoemoji/latest/${cp}/512.webp" loading="lazy">`; };
  document.addEventListener('error', ev => {
    const im = ev.target; if (!im || im.tagName !== 'IMG' || !im.classList.contains('ae')) return;
    const e = im.dataset.e; if (im.dataset.t === '0' && /fe0f/.test(im.src)) { im.dataset.t = '1'; im.src = im.src.replace(/_fe0f/g, ''); return; }
    const sp = document.createElement('span'); sp.className = 'ae-fb'; sp.textContent = e; im.replaceWith(sp);
  }, true);
  const gi = g => { if (!g) return ''; const url = /^https?:\/\//i.test(String(g.image_url || '')) ? String(g.image_url) : ''; if (g.kind === 'nft' && url) return `<img class="ae gi mx-art-real" alt="${E(g.name)}" src="${E(url)}" loading="lazy" decoding="async">`; if (g.kind === 'nft' && window.GoldaMint && window.GoldaMint.art) return window.GoldaMint.art(g); return url ? `<img class="ae gi" alt="${E(g.name)}" src="${E(url)}" loading="lazy" decoding="async">` : (window.GoldaArt ? window.GoldaArt.svg(g) : ''); };
  const bgOf = g => (window.GoldaArt ? window.GoldaArt.bg(g) : '#1b2430');
  const say = (t, k) => { try { toast(t, k); } catch (e) { } };

  /* ---------- подарки: карточки ---------- */
  function giftCard(ug) {
    const g = ug.gifts || {};
    return `<button type="button" class="gf ${g.kind === 'nft' ? 'nft' : ''} r-${E(g.rarity)}" data-ug="${E(ug.id)}" style="background:${bgOf(g)}"><span class="gf-e">${gi(g)}</span><span class="gf-n">${E(g.name)}</span>${ug.serial ? `<span class="gf-s">#${ug.serial}</span>` : ''}</button>`;
  }
  async function loadGifts(uid, box, cnt) {
    box.innerHTML = '<div class="gf-empty">Загрузка…</div>';
    const { data, error } = await sb.from('user_gifts').select('id,serial,msg,anon,hidden,locked,created_at,from_id,owner_id,gifts(name,emoji,kind,supply,rarity,bg1,bg2,price,image_url,collection)').eq('owner_id', uid).order('created_at', { ascending: false });
    if (error || !data) { box.innerHTML = '<div class="gf-empty">Не удалось загрузить</div>'; return; }
    const list = (uid === meId() || isOwner()) ? data.slice() : data.filter(x => !x.hidden); box._d = list; if (cnt) cnt.textContent = list.length ? list.length : '';
    box.innerHTML = list.length ? list.map(giftCard).join('') : '<div class="gf-empty">Подарков пока нет</div>';
  }
  const who = id => (typeof PROFILES !== 'undefined' && PROFILES[id]) || (typeof USERS !== 'undefined' && USERS.find(u => u.id === id)) || null;
  const dt = d => new Date(d).toLocaleString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' в');
  function showGift(ug, onChange) {
    const g = ug.gifts, mine = ug.owner_id === meId(), from = ug.anon ? null : who(ug.from_id), to = who(ug.owner_id);
    const o = document.createElement('div'); o.className = 'gs-ov';
    const rows = [['От', ug.anon ? '<span class="gs-mut">Скрыто</span>' : `<span class="gs-who">${from ? avatarHTML(from, 's') : ''}<b>${E(from ? (from.display_name || from.username) : '—')}</b></span>`]];
    if (!mine) rows.push(['Кому', `<span class="gs-who">${to ? avatarHTML(to, 's') : ''}<b>${E(to ? (to.display_name || to.username) : '—')}</b></span>`]);
    rows.push(['Дата', E(dt(ug.created_at))], ['Стоимость', fmt(g.price) + ' TIX']);
    if (ug.serial) rows.push(['NFT', `#${ug.serial}${g.supply ? ' из ' + g.supply : ''} · ${RAR[g.rarity] || ''}`]);
    o.innerHTML = `<div class="gs" style="--g1:${E(g.bg1)};--g2:${E(g.bg2)};--pt:${bgOf(g)}"><div class="gs-grab"></div><div class="gs-halo">${gi(g)}</div>
      <div class="gs-t">${mine ? 'Подарок Вам' : 'Подарок для ' + E(to ? (to.display_name || to.username) : '')}</div><div class="gs-n">${E(g.name)}</div>
      ${ug.msg ? `<div class="gs-m">${E(ug.msg)}</div>` : ''}
      <div class="gs-tab">${rows.map(r => `<div class="gs-r"><div class="gs-k">${r[0]}</div><div class="gs-v">${r[1]}</div></div>`).join('')}</div>
      ${mine ? `<div class="gs-hide">Подарок ${ug.hidden ? 'скрыт из' : 'виден в'} вашем профиле. <button type="button" id="gsHide">${ug.hidden ? 'Показать' : 'Скрыть'} ›</button></div>` : ''}
      ${mine && !ug.locked ? `<button class="gs-sell" type="button" id="gsSell">Продать за ${fmt(Math.floor(Number(g.price) * 0.7))} TIX</button><div class="gs-more" id="gsMore"></div>` : ''}
      ${mine && g.kind === 'nft' && ug.serial ? `<button class="gs-sell alt" type="button" id="gsMkt">${ug.locked ? 'Управлять лотом на рынке' : 'Выставить на рынок'}</button>` : ''}
      <button class="gs-ok" type="button">OK</button>${mine ? '<button class="gs-del" type="button" id="gsDel">🗑 Удалить из профиля</button>' : (isOwner() ? '<div class="gs-ow"><button type="button" id="gsOwTake">👑 Забрать себе</button><button type="button" id="gsOwDel">🗑 Удалить</button></div>' : '')}</div>`;
    if (mine && g.kind !== 'nft' && !ug.locked) sb.from('user_gifts').select('id', { count: 'exact', head: true }).eq('owner_id', ug.owner_id).eq('gift_id', g.id).eq('locked', false).then(r => { const n = r.count || 0, m = o.querySelector('#gsMore'); if (m && n > 1) m.innerHTML = `<button type="button" class="gs-sell alt" id="gsSellAll">Продать все ${n} шт. за ${fmt(Math.floor(Number(g.price) * 0.7) * n)} TIX</button>`; });
    o.onclick = async ev => {
      if (ev.target === o || ev.target.closest('.gs-ok')) return o.remove();
      if (ev.target.id === 'gsOwDel' || ev.target.id === 'gsOwTake') { const take = ev.target.id === 'gsOwTake'; const { data } = await sb.rpc(take ? 'owner_take_gift' : 'owner_delete_gift', { p_id: ug.id }); if (data) { say(take ? 'Подарок теперь у тебя' : 'Подарок удалён'); o.remove(); if (onChange) onChange(); } else say('Не получилось', 'red'); return; }
      if (ev.target.id === 'gsMkt') { o.remove(); if (window.GoldaMint) window.GoldaMint.listNft(ug, onChange); return; }
      if (ev.target.id === 'gsSell') { const b = ev.target; if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Точно продать? Нажми ещё раз'; return; } const { data } = await sb.rpc('sell_gift', { p_id: ug.id }); if (data && data.ok) { say('Продано: +' + fmt(data.amount) + ' TIX'); o.remove(); if (onChange) onChange(); } else say(data && data.error === 'locked' ? 'Подарок сейчас на аукционе или в обмене' : 'Не получилось продать', 'red'); return; }
      if (ev.target.id === 'gsSellAll') { const b = ev.target; if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Точно? Нажми ещё раз'; return; } const { data } = await sb.rpc('sell_gifts', { p_gift: g.id, p_qty: 200 }); if (data && data.ok) { say('Продано ' + data.sold + ' шт.: +' + fmt(data.amount) + ' TIX'); o.remove(); if (onChange) onChange(); } else say('Не получилось продать', 'red'); return; }
      if (ev.target.id === 'gsDel') { const b = ev.target; if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Точно удалить? Нажми ещё раз'; return; } const { error } = await sb.rpc('delete_gift', { p_id: ug.id }); if (!error) { say('Подарок удалён'); o.remove(); if (onChange) onChange(); } else say('Не удалось удалить', 'red'); return; }
      if (ev.target.id === 'gsHide') { const h = !ug.hidden; const { error } = await sb.rpc('hide_gift', { p_id: ug.id, p_hide: h }); if (!error) { ug.hidden = h; say(h ? 'Подарок скрыт из профиля' : 'Подарок снова в профиле'); o.remove(); if (onChange) onChange(); } }
    };
    document.body.appendChild(o);
  }
  window.showGiftSheet = showGift;
  window.openGiftShop = uid => openShop(uid);
  document.addEventListener('click', e => {
    const b = e.target.closest('.gf[data-ug]'); if (!b) return;
    const box = b.closest('.gift-grid'), ug = (box._d || []).find(x => x.id === b.dataset.ug); if (!ug) return;
    showGift(ug, () => { const id = box.id === 'mGifts' ? meId() : (lastUser && lastUser.id); if (id) loadGifts(id, box, box.id === 'mGifts' ? $('#mGiftCnt') : $('#uGiftCnt')); });
  });

  /* ---------- подарок в переписке ---------- */
  const _pm = window.parseMedia, _mh = window.mediaHTML, _pv = window.previewOf, GC = {};
  window.parseMedia = function (c) { const m = String(c).match(/^\[\[gift\|([0-9a-f-]{36})\]\]([\s\S]*)$/); return m ? { kind: 'gift', id: m[1], cap: '' } : _pm(c); };
  function giftMsgBody(ug) {
    if (!ug) return '<div class="gm-load">Подарок…</div>';
    const g = ug.gifts, to = who(ug.owner_id), from = who(ug.from_id);
    return `<div class="gm r-${E(g.rarity)}" style="background:${bgOf(g)}"><div class="gm-e">${gi(g)}</div><div class="gm-i"><div class="gm-h">Подарок · ${E(from ? (from.display_name || from.username) : '')} → ${E(to ? (to.display_name || to.username) : '')}</div><div class="gm-n">${E(g.name)}</div><div class="gm-s">${ug.serial ? `NFT #${ug.serial}${g.supply ? ' из ' + g.supply : ''} · ` : ''}${fmt(g.price)} TIX</div>${ug.msg ? `<div class="gm-t">${E(ug.msg)}</div>` : ''}</div></div>`;
  }
  window.mediaHTML = function (md) { if (md && md.kind === 'gift') return `<div class="gift-msg" data-id="${E(md.id)}">${giftMsgBody(GC[md.id])}</div>`; return _mh(md); };
  window.previewOf = function (lm, chat) { const md = window.parseMedia(lm.content); if (md && md.kind === 'gift') return (lm.sender_id === meId() ? 'Вы: ' : '') + '🎁 Подарок'; return _pv(lm, chat); };
  async function hydrateGifts() {
    for (const el of document.querySelectorAll('.gift-msg')) {
      if (el.dataset.l) continue; el.dataset.l = 1;
      const { data } = await sb.from('user_gifts').select('id,serial,msg,anon,hidden,locked,created_at,from_id,owner_id,gifts(name,emoji,kind,supply,rarity,bg1,bg2,price,image_url,collection)').eq('id', el.dataset.id).maybeSingle();
      if (data) { GC[data.id] = data; el.innerHTML = giftMsgBody(data); el._ug = data; }
    }
  }
  new MutationObserver(hydrateGifts).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('click', e => { const el = e.target.closest('.gift-msg'); if (el && GC[el.dataset.id]) showGift(GC[el.dataset.id]); });

  /* ---------- магазин подарков ---------- */
  async function openShop(uid) {
    const u = (typeof PROFILES !== 'undefined' && PROFILES[uid]) || (typeof USERS !== 'undefined' && USERS.find(x => x.id === uid)) || {};
    const [gr, wr] = await Promise.all([sb.from('gifts').select('*').order('price', { ascending: false }), sb.from('prime_wallets').select('balance_t').maybeSingle()]);
    const gifts = gr.data || []; let bal = bv(wr), tab = 'gift', sel = null, qty = 1;
    const o = document.createElement('div'); o.className = 'xo shop';
    o.innerHTML = `<div class="xo-top"><button class="icon-btn x" type="button" data-x>✕</button><div class="xo-title">Подарок для ${E(u.display_name || u.username || '')}</div><div class="sh-bal" id="shBal"></div></div>
      <div class="sh-tabs"><button data-t="gift" class="on">🎁 Подарки</button><button data-t="nft">💎 NFT</button></div>
      <div class="sh-grid" id="shGrid"></div>
      <div class="sh-buy" id="shBuy"></div>`;
    document.body.appendChild(o);
    const paintBal = () => { o.querySelector('#shBal').innerHTML = fmt(bal) + ' TIX' + ' <button type="button" id="shEx" style="border:0;background:var(--neon);color:var(--p1);border-radius:99px;padding:2px 9px;font:800 12px var(--font);margin-left:4px;cursor:pointer">＋ обмен</button>'; const x = o.querySelector('#shEx'); if (x) x.onclick = ev => { ev.stopPropagation(); openExchange(() => sb.from('prime_wallets').select('balance_t').maybeSingle().then(r => { bal = (r.data && r.data.balance) || 0; paintBal(); })); }; };
    function grid() {
      o.querySelector('#shGrid').innerHTML = gifts.filter(g => g.kind === tab).sort((a, b) => tab === 'nft' ? b.price - a.price : a.price - b.price).map(g => {
        const left = g.supply ? g.supply - g.sold : null, out = left !== null && left <= 0;
        return `<button type="button" class="sg r-${E(g.rarity)} ${out ? 'out' : ''} ${sel && sel.id === g.id ? 'sel' : ''}" data-id="${g.id}" style="background:${bgOf(g)}"><span class="gf-e">${gi(g)}</span><span class="gf-n">${E(g.name)}</span><span class="sg-p">${fmt(g.price)} TIX</span>${left !== null ? `<span class="gf-s">${out ? 'распродано' : 'осталось ' + left}</span>` : ''}</button>`;
      }).join('');
    }
    function buy() {
      const b = o.querySelector('#shBuy');
      if (!sel) { b.innerHTML = '<div class="sh-hint">Выбери подарок</div>'; return; }
      b.innerHTML = `<div class="sh-sel">${E(sel.emoji)} <b>${E(sel.name)}</b> — ${fmt(sel.price)} TIX</div><input class="inp" id="shMsg" maxlength="200" placeholder="Добавить сообщение (необязательно)"><label class="sh-anon"><input type="checkbox" id="shAnon"> Скрыть, что это от меня</label><div class="sh-qty"><span>Количество</span><button type="button" id="shQm">−</button><input id="shQ" inputmode="numeric" value="${qty}"><button type="button" id="shQp">+</button></div><button class="btn primary" id="shGo" type="button">Подарить за ${fmt(Number(sel.price) * qty)} TIX</button>${isOwner() ? '<button class="btn ghost" id="shIcon" type="button" style="margin-top:8px;width:100%">🖼 Задать иконку подарка</button><input type="file" id="shIconIn" accept="image/*" class="hidden">' : ''}`;
      const ic = b.querySelector('#shIcon'); if (ic) { ic.onclick = () => b.querySelector('#shIconIn').click(); b.querySelector('#shIconIn').onchange = async ev => {
        const f = ev.target.files[0]; if (!f) return; ic.disabled = true; ic.textContent = 'Загружаем…';
        try { const path = 'gifts/' + sel.id + '_' + Date.now() + '.' + (f.name.split('.').pop() || 'png').toLowerCase(); const up = await sb.storage.from('avatars').upload(path, f, { upsert: true, contentType: f.type });
          if (up.error) throw up.error; const url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;
          const r = await sb.rpc('owner_set_gift_image', { p_gift: sel.id, p_url: url }); if (!r.data) throw 0; sel.image_url = url; say('Иконка сохранена'); grid(); buy();
        } catch (er) { ic.disabled = false; ic.textContent = '🖼 Задать иконку подарка'; say('Не удалось загрузить иконку', 'red'); } }; }
      const maxQ = sel.supply ? Math.max(1, Math.min(100, sel.supply - sel.sold)) : 100;
      const setQ = v => { qty = Math.min(maxQ, Math.max(1, Math.floor(+v) || 1)); b.querySelector('#shQ').value = qty; b.querySelector('#shGo').textContent = 'Подарить за ' + fmt(Number(sel.price) * qty) + ' TIX'; };
      b.querySelector('#shQm').onclick = () => setQ(qty - 1); b.querySelector('#shQp').onclick = () => setQ(qty + 1);
      b.querySelector('#shQ').oninput = ev => { const v = ev.target.value.replace(/\D/g, ''); ev.target.value = v; if (v) setQ(v); };
      b.querySelector('#shGo').onclick = async () => {
        const go = b.querySelector('#shGo'); go.disabled = true; go.textContent = 'Отправляем…';
        const { data, error } = qty > 1 ? await sb.rpc('send_gift_bulk', { p_gift: sel.id, p_to: uid, p_qty: qty, p_msg: b.querySelector('#shMsg').value, p_anon: b.querySelector('#shAnon').checked }) : await sb.rpc('send_gift', { p_gift: sel.id, p_to: uid, p_msg: b.querySelector('#shMsg').value, p_anon: b.querySelector('#shAnon').checked });
        if (error || !data || !data.ok) {
          const er = data && data.error; go.disabled = false; go.textContent = 'Подарить за ' + fmt(Number(sel.price) * qty) + ' TIX';
          say(er === 'no_money' ? 'Не хватает TIX' : er === 'sold_out' ? 'Этот NFT распродан' : 'Не получилось отправить', 'red'); return;
        }
        say('Подарок отправлен 🎁'); o.remove();
        const box = $('#uGifts'); if (box && $('#userOverlay').classList.contains('open')) loadGifts(uid, box, $('#uGiftCnt')); const mb = $('#mGifts'); if (mb && uid === meId()) loadGifts(uid, mb, $('#mGiftCnt'));
      };
    }
    o.onclick = e => {
      if (e.target.closest('[data-x]')) return o.remove();
      const t = e.target.closest('.sh-tabs button'); if (t) { tab = t.dataset.t; sel = null; o.querySelectorAll('.sh-tabs button').forEach(x => x.classList.toggle('on', x === t)); grid(); buy(); return; }
      const c = e.target.closest('.sg'); if (c && !c.classList.contains('out')) { sel = gifts.find(g => g.id === +c.dataset.id); qty = 1; grid(); buy(); }
    };
    paintBal(); grid(); buy();
  }
  window.openGiftShop = openShop;

  /* ---------- профиль другого пользователя (на весь экран) ---------- */
  let lastUser = null;
  function ensureUserUi() {
    const ov = $('#userOverlay'); if (!ov || ov.dataset.tg) return; ov.dataset.tg = 1; ov.classList.add('tg-prof');
    const modal = ov.querySelector('.modal'), about = $('#uAbout'), lbl = about && about.previousElementSibling;
    const act = document.createElement('div'); act.id = 'uActions'; act.className = 'tg-act';
    act.innerHTML = `<button type="button" data-a="write"><i><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v14H4z"/><path d="M4 7l8 6 8-6"/></svg></i><span>Написать</span></button><button type="button" data-a="call"><i><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 4h3.5l1.5 4-2 1.500a11 11 0 0 0 5 5l1.500-2 4 1.500v3.500a2 2 0 0 1-2 2A15 15 0 0 1 3.500 6a2 2 0 0 1 2-2z"/></svg></i><span>Звонок</span></button><button type="button" data-a="video"><i><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="12" height="12" rx="2"/><path d="M15 10l6-3v10l-6-3"/></svg></i><span>Видео</span></button><button type="button" data-a="gift"><i><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.500" y="8" width="17" height="12" rx="1.500"/><path d="M12 8v12M3.500 12.500h17M12 8c-2-3.500-5.500-3-5.500-.8C6.500 8.500 9 8 12 8zm0 0c2-3.500 5.500-3 5.500-.8C17.500 8.500 15 8 12 8z"/></svg></i><span>Подарить</span></button><button type="button" data-a="tix"><i><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M4 12h16M12 7v11"/></svg></i><span>TIX</span></button>`;
    const hero = document.createElement('section'); hero.id = 'uProfileHero'; hero.className = 'u-profile-hero';
    hero.innerHTML = '<div class="uph-noise"></div><div class="uph-top"><span class="uph-mark">Y</span><span class="uph-label">YZITK / PROFILE</span><span class="uph-live">● COMMUNITY</span></div><div class="uph-bottom"><div class="uph-kicker">PERSONAL SPACE</div><div class="uph-name" id="uphName">Профиль</div><div class="uph-handle" id="uphHandle">@username</div></div><div class="uph-orbit"></div>';
    const profileRow = modal.querySelector('.prof-row');
    profileRow.before(hero);
    profileRow.after(act);
    const sec = document.createElement('div'); sec.className = 'tg-sec'; sec.id = 'uGiftSec';
    sec.innerHTML = '<div class="tg-sec-h">🎁 Подарки <span id="uGiftCnt" class="tg-cnt"></span></div><div class="gift-grid" id="uGifts"></div>';
    const rb = modal.querySelector('.row-btns'); rb.before(sec);
    if (lbl) lbl.classList.add('tg-lbl');
    act.onclick = async e => {
      const b = e.target.closest('button'); if (!b || !lastUser) return;
      const id = lastUser.id;
      if (b.dataset.a === 'write') { ov.classList.remove('open'); await openDirectWith(id); }
      else if (b.dataset.a === 'gift') openShop(id);
      else if (b.dataset.a === 'tix') { ov.classList.remove('open'); if (window.GoldaMint) window.GoldaMint.send(id); }
      else { ov.classList.remove('open'); await openDirectWith(id); setTimeout(() => { const x = $(b.dataset.a === 'call' ? '#callAudioBtn' : '#callVideoBtn'); if (x) x.click(); }, 500); }
    };
  }
  const _ou = window.openUserModal;
  if (typeof _ou === 'function') {
    window.openUserModal = function (u) {
      _ou(u); try {
        ensureUserUi(); lastUser = u;
        const heroName = $('#uphName'), heroHandle = $('#uphHandle');
        if (heroName) heroName.textContent = u.display_name || u.username || 'Профиль';
        if (heroHandle) heroHandle.textContent = '@' + (u.username || 'user');
        const hero = $('#uProfileHero'); if (hero) hero.classList.toggle('is-self', u.id === meId());
        const isBot = !!BOTS[u.id], me = u.id === meId();
        $('#uActions').style.display = me ? 'none' : '';
        $('#uActions').querySelectorAll('[data-a=call],[data-a=video],[data-a=gift]').forEach(b => b.style.display = isBot ? 'none' : '');
        $('#uGiftSec').style.display = isBot ? 'none' : '';
        if (!isBot) loadGifts(u.id, $('#uGifts'), $('#uGiftCnt'));
        ownerTools(u, isBot || me);
      } catch (e) { console.error(e); }
    };
  }

  function ask(title, ph, val, cb) {
    const o = document.createElement('div'); o.className = 'gs-ov';
    o.innerHTML = `<div class="gs"><div class="gs-grab"></div><div class="gs-t" style="font-size:19px">${E(title)}</div><input class="inp" id="askIn" style="margin-top:14px;width:100%" placeholder="${E(ph)}" value="${E(val || '')}"><button class="gs-ok" type="button">Готово</button></div>`;
    o.onclick = ev => { if (ev.target === o) return o.remove(); if (ev.target.closest('.gs-ok')) { const v = o.querySelector('#askIn').value; o.remove(); cb(v); } };
    document.body.appendChild(o); setTimeout(() => o.querySelector('#askIn').focus(), 100);
  }
  function ownerTools(u, hide) {
    let box = $('#uOwner');
    if (!box) { box = document.createElement('div'); box.id = 'uOwner'; box.className = 'tg-sec'; $('#uGiftSec').after(box); }
    if (!isOwner() || hide) { box.style.display = 'none'; return; }
    box.style.display = '';
    box.innerHTML = '<div class="tg-sec-h">👑 Создатель</div><div class="ow-b"><button type="button" id="owTake">💰 Забрать gold</button><button type="button" id="owName">✏️ Сменить юзернейм</button><button type="button" id="owGive">Выдать TIX</button><button type="button" id="owPrime">Забрать TIX</button></div><div class="ow-i" id="owInfo"></div>';
    sb.from('gold_wallets').select('balance_t').eq('user_id', u.id).maybeSingle().then(r => { const i = $('#owInfo'); if (i) i.textContent = 'У пользователя: ' + fmt(bv(r)) + ' gold'; });
    $('#owTake').onclick = () => ask('Сколько gold забрать у @' + u.username + '?', 'Например 500', '', async v => {
      const n = bigN(v); if (!n) return say('Введи число больше нуля', 'red');
      const { data } = await sb.rpc('owner_take_gold', { p_user: u.id, p_amount: n });
      if (data && data.ok) { say('Забрано ' + fmt(data.taken) + ' gold'); $('#owInfo').textContent = 'У пользователя: ' + fmt(data.balance) + ' gold'; } else say('Не получилось', 'red');
    });
    $('#owGive').onclick = () => { if (window.GoldaMint) window.GoldaMint.ownerTix(u.id); };
    $('#owPrime').onclick = () => ask('Сколько TIX забрать у @' + u.username + '?', 'Например 10', '', async v => {
      const n = bigN(v); if (!n) return say('Введи число больше нуля', 'red');
      const { data } = await sb.rpc('owner_take_prime', { p_user: u.id, p_amount: n });
      if (data && data.ok) say('Забрано ' + fmt(data.taken) + ' TIX'); else say('Не получилось', 'red');
    });
    $('#owName').onclick = () => ask('Новый юзернейм для @' + u.username, 'латиница, цифры, _ (3–20)', u.username, async v => {
      const { data } = await sb.rpc('owner_set_username', { p_user: u.id, p_name: v });
      if (data && data.ok) { u.username = data.username; if (typeof PROFILES !== 'undefined' && PROFILES[u.id]) PROFILES[u.id].username = data.username; $('#uUname').textContent = '@' + data.username; say('Юзернейм изменён'); }
      else say(data && data.error === 'taken' ? 'Этот юзернейм занят' : data && data.error === 'bad_name' ? 'Только латиница, цифры и _ (3–20)' : 'Не получилось', 'red');
    });
  }

  function openExchange(done) {
    sb.from('gold_wallets').select('balance_t').eq('user_id', meId()).maybeSingle().then(r => {
      const g = String(bv(r)), max = /inf/i.test(g) ? '∞' : (BigInt(g.split('.')[0]) / 500n).toString();
      ask('Обмен: сколько TIX получить? (у тебя ' + fmt(g) + ' gold — хватит на ' + fmt(max) + ')', 'Например 2 (за 1 000 gold)', max !== '0' ? '1' : '', async v => {
        const n = bigN(v); if (!n) return say('Введи число больше нуля', 'red');
        const { data } = await sb.rpc('exchange_gold', { p_primes: n });
        if (data && data.ok) { say('Обменяно: +' + fmt(n) + ' TIX'); if (done) done(); const b = $('#shBal'); if (b) b.textContent = fmt(data.prime) + ' TIX'; }
        else say(data && data.error === 'no_gold' ? 'Не хватает gold: нужно ' + fmt((BigInt(n) * 500n).toString()) : 'Не получилось', 'red');
      });
    });
  }
  window.openGoldExchange = openExchange;

  /* ---------- мой профиль: баланс TIX и подарки ---------- */
  const _om = window.openMyProfile;
  if (typeof _om === 'function') {
    window.openMyProfile = function () {
      _om(); try {
        const ov = $('#profileOverlay'); ov.classList.add('tg-prof');
        const modal = ov.querySelector('.modal'); let sec = $('#mGiftSec');
        if (!sec) {
          sec = document.createElement('div'); sec.id = 'mGiftSec'; sec.className = 'tg-sec';
          sec.innerHTML = '<div class="tg-sec-h">🪙 Gold: <b id="mGold">…</b></div><div class="tg-sec-h" style="margin-top:6px">💎 TIX: <b id="mPrime">…</b></div><button type="button" class="btn primary" id="mExch" style="width:100%;margin:6px 0 4px">💱 Обменять gold на TIX</button><div class="ow-i">Курс: 500 gold = 1 TIX</div><div class="tg-sec-h" style="margin-top:14px">🎁 Мои подарки <span id="mGiftCnt" class="tg-cnt"></span></div><div class="gift-grid" id="mGifts"></div>';
          modal.querySelector('.pf-ava').after(sec);
          const sg = document.createElement('button'); sg.type = 'button'; sg.className = 'btn ghost'; sg.id = 'mGiftSelf'; sg.style.cssText = 'margin-top:12px;width:100%';
          sg.textContent = '🎁 Подарить подарок себе'; sg.onclick = () => openShop(meId()); sec.appendChild(sg);
        }
        loadGifts(meId(), $('#mGifts'), $('#mGiftCnt'));
        const refBal = () => { sb.from('prime_wallets').select('balance_t').maybeSingle().then(r => { const e = $('#mPrime'); if (e) e.textContent = fmt(bv(r)); }); sb.from('gold_wallets').select('balance_t').eq('user_id', meId()).maybeSingle().then(r => { const e = $('#mGold'); if (e) e.textContent = fmt(bv(r)); }); };
        refBal(); window._refBal = refBal;
        const eb = $('#mExch'); if (eb) eb.onclick = () => openExchange(refBal);
      } catch (e) { console.error(e); }
    };
  }

  /* ---------- меню бота вместо кучи кнопок ---------- */
  function botNow() {
    if (typeof CHATS === 'undefined' || typeof CURRENT === 'undefined' || !CURRENT) return null;
    const chat = CHATS.find(c => c.id === CURRENT); if (!chat || chat.type !== 'direct') return null;
    const o = (chat.members || []).find(m => m.id !== meId()); return o && BOTS[o.id] ? { kind: BOTS[o.id], peer: o } : null;
  }
  function sendText(t) { const i = $('#msgInput'); i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); $('#sendBtn').click(); }
  function prefill(t) { const i = $('#msgInput'); i.value = t; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus(); }
  let bet = 100;
  function menuItems(kind) {
    const owner = isOwner();
    if (kind === 'gold') return [
      ['💰 Баланс', () => sendText('баланс')], ['🎁 Бонус', () => sendText('бонус')], ['🏆 Топ', () => sendText('топ')], ['❓ Помощь', () => sendText('помощь')],
      ['🔴 Красное', () => sendText('рулетка ' + bet + ' к')], ['⚫ Чёрное', () => sendText('рулетка ' + bet + ' ч')], ['🟢 Зеро', () => sendText('рулетка ' + bet + ' з')], ['💣 Мины', () => sendText('мины ' + bet)],
      ['🚀 Краш ×2', () => sendText('краш ' + bet + ' 2')], ['🚀 Краш ×5', () => sendText('краш ' + bet + ' 5')], ['🎰 Слоты', () => sendText('слоты ' + bet)], ['⚔️ Дуэль…', () => prefill('дуэль @')], ['✅ Принять', () => sendText('принять')], ['🙅 Отказ', () => sendText('отказ')],
      ['🪙 Орёл', () => sendText('монетка ' + bet + ' орёл')], ['🪙 Решка', () => sendText('монетка ' + bet + ' решка')], ['🎲 Кости', () => sendText('кости ' + bet)],
      ['💱 Обменять на TIX', () => openExchange()], ['💱 Обмен ×1', () => sendText('обмен 1')], ['💱 Курс', () => sendText('курс')], ['💸 Перевод…', () => prefill('перевод @')]
    ].concat(owner ? [['✨ Выдать себе…', () => prefill('@megold ')]] : []);
    if (kind === 'prime') return [
      ['💎 Баланс', () => sendText('баланс')], ['🧾 История', () => sendText('история')], ['🎁 Подарки', () => sendText('подарки')], ['❓ Помощь', () => sendText('помощь')], ['🪙 Получить gold', () => sendText('купить')], ['💱 Обмен ×1', () => sendText('обмен 1')], ['💱 Обмен ×5', () => sendText('обмен 5')], ['💱 Курс', () => sendText('курс')], ['💸 Перевод…', () => prefill('перевод @')]
    ].concat(owner ? [['✨ Выдать…', () => prefill('праймики @')]] : []);
    return [];
  }
  function openMenu(bot) {
    const o = document.createElement('div'); o.className = 'bm-ov';
    const chips = bot.kind === 'gold' ? `<div class="bm-bet">Ставка: ${[50, 100, 500, 1000].map(v => `<button type="button" data-b="${v}" class="${v === bet ? 'on' : ''}">${v}</button>`).join('')}</div>` : '';
    const items = menuItems(bot.kind);
    o.innerHTML = `<div class="bm-sheet"><div class="bm-grab"></div><div class="bm-title">${E(bot.peer.display_name || bot.peer.username)} · меню</div>${chips}<div class="bm-grid">${items.map((it, i) => `<button type="button" data-i="${i}">${it[0]}</button>`).join('')}</div></div>`;
    o.onclick = e => {
      if (e.target === o) return o.remove();
      const b = e.target.closest('[data-b]'); if (b) { bet = +b.dataset.b; o.querySelectorAll('[data-b]').forEach(x => x.classList.toggle('on', x === b)); return; }
      const c = e.target.closest('[data-i]'); if (c) { o.remove(); items[+c.dataset.i][1](); }
    };
    document.body.appendChild(o);
  }
  function tickBot() {
    const bot = botNow(), inner = $('.ib-inner'); document.body.classList.toggle('in-bot', !!bot); document.body.classList.toggle('bot-sys', !!bot && bot.kind === 'golda');
    if (!inner) return; let btn = $('#botMenuBtn');
    if (!btn) { btn = document.createElement('button'); btn.id = 'botMenuBtn'; btn.type = 'button'; btn.className = 'icon-btn'; btn.title = 'Меню бота'; btn.textContent = '☰'; btn.onclick = () => { const b = botNow(); if (b) openMenu(b); }; inner.prepend(btn); }
    btn.style.display = bot && bot.kind !== 'golda' ? '' : 'none';
    let note = $('#botSysNote'); const msgs = $('#messages');
    if (bot && bot.kind === 'golda') { if (!note && msgs) { note = document.createElement('div'); note.id = 'botSysNote'; note.textContent = 'Системный бот — отвечать ему не нужно'; $('#inputBar').after(note); } }
    else if (note) note.remove();
  }
  setInterval(tickBot, 500);

  /* ---------- Юпик: огонёк за ежедневную переписку ---------- */
  const STREAK = {};
  const msk = off => new Date(Date.now() + 3 * 3600e3 + off * 864e5).toISOString().slice(0, 10);
  async function loadStreaks() {
    if (!meId()) return;
    const { data } = await sb.from('chat_streak').select('chat_id,streak,last_day,pend_day,pend_users'); if (!data) return;
    const t = msk(0), y = msk(-1);
    data.forEach(r => { const alive = r.last_day && r.last_day >= y && r.streak > 0; STREAK[r.chat_id] = { n: alive ? r.streak : 0, today: r.last_day === t, me: r.pend_day === t && (r.pend_users || []).includes(meId()), other: r.pend_day === t && (r.pend_users || []).some(x => x !== meId()) }; });
    paintStreaks();
  }
  function streakChat() {
    if (typeof CHATS === 'undefined' || typeof CURRENT === 'undefined' || !CURRENT) return null;
    const c = CHATS.find(x => x.id === CURRENT); if (!c || c.type !== 'direct') return null;
    const o = (c.members || []).find(m => m.id !== meId()); return o && !BOTS[o.id] ? { c, o } : null;
  }
  function paintStreaks() {
    document.querySelectorAll('.chat-item').forEach(el => {
      const st = STREAK[el.dataset.id], nm = el.querySelector('.ci-name'); if (!nm) return;
      let b = nm.querySelector('.yp'); if (!st || !st.n) { if (b) b.remove(); return; }
      if (!b) { b = document.createElement('span'); b.className = 'yp'; nm.appendChild(b); }
      b.textContent = '🔥' + st.n; b.classList.toggle('dim', !st.today);
    });
    const sc = streakChat(), box = document.querySelector('#headInfo > div:last-child');
    let ch = document.getElementById('ypChip');
    if (!sc || !box) { if (ch) ch.remove(); return; }
    const st = STREAK[CURRENT] || { n: 0 };
    if (!ch) { ch = document.createElement('button'); ch.id = 'ypChip'; ch.type = 'button'; box.appendChild(ch); ch.onclick = ev => { ev.stopPropagation(); showYupik(); }; }
    ch.className = 'yp-chip' + (st.n && st.today ? ' on' : st.n ? ' warn' : '');
    ch.innerHTML = '🔥 <b>Юпик</b> ' + (st.n || 0) + (st.n ? ' ' + (st.n % 10 === 1 && st.n !== 11 ? 'день' : (st.n % 10 >= 2 && st.n % 10 <= 4 && (st.n < 12 || st.n > 14) ? 'дня' : 'дней')) : '');
  }
  function showYupik() {
    const sc = streakChat(); if (!sc) return; const st = STREAK[CURRENT] || { n: 0 };
    const name = E(sc.o.display_name || sc.o.username);
    const o = document.createElement('div'); o.className = 'gs-ov';
    o.innerHTML = `<div class="gs"><div class="gs-grab"></div><div class="yp-big">🔥</div><div class="gs-t">Юпик: ${st.n || 0}</div><div class="gs-n">Пишите друг другу каждый день — огонёк растёт. Пропустите день — он погаснет.</div>
      <div class="gs-tab"><div class="gs-r"><div class="gs-k">Ты</div><div class="gs-v">${st.me ? '✅ написал(а) сегодня' : '⏳ ещё не писал(а)'}</div></div><div class="gs-r"><div class="gs-k">${name}</div><div class="gs-v">${st.other ? '✅ написал(а) сегодня' : '⏳ ещё не писал(а)'}</div></div></div>
      <button class="gs-ok" type="button">Понятно</button></div>`;
    o.onclick = ev => { if (ev.target === o || ev.target.closest('.gs-ok')) o.remove(); };
    document.body.appendChild(o);
  }
  setInterval(() => { if (document.visibilityState === 'visible') loadStreaks(); }, 30000);
  setInterval(paintStreaks, 1000);
  setTimeout(loadStreaks, 2000);
  window.refreshYupik = loadStreaks;
})();
