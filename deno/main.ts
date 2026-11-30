// Deno Deploy: Supabase proxy + YZITK Bridge API.
// Configure secrets in Deno Deploy: SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY,
// BRIDGE_OWNER_USER_ID, TELEGRAM_BOT_TOKEN, TELEGRAM_WEBHOOK_SECRET,
// MAX_BOT_TOKEN, MAX_WEBHOOK_SECRET.
const TARGET = "zuxvcqdttptahwinlnpz.supabase.co";
const SUPABASE = "https://" + TARGET;
const CORS = {
  "access-control-allow-origin": "*",
  "access-control-expose-headers": "*",
  "access-control-allow-headers": "authorization, apikey, content-type, x-telegram-bot-api-secret-token, x-max-bot-api-secret",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { ...CORS, "content-type": "application/json; charset=utf-8" } });
const env = (key: string) => Deno.env.get(key) || "";
const readJson = async (req: Request) => {
  try { return await req.json(); } catch { return null; }
};
async function db(path: string, init: RequestInit = {}) {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not configured");
  const headers = new Headers(init.headers || {});
  headers.set("apikey", key); headers.set("authorization", "Bearer " + key);
  headers.set("content-type", "application/json");
  return fetch(SUPABASE + "/rest/v1/" + path, { ...init, headers });
}
async function currentUser(req: Request) {
  const auth = req.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const anon = env("SUPABASE_ANON_KEY");
  if (!anon) throw new Error("SUPABASE_ANON_KEY is not configured");
  const r = await fetch(SUPABASE + "/auth/v1/user", { headers: { apikey: anon, authorization: auth } });
  if (!r.ok) return null;
  return await r.json();
}
function ownerAllowed(user: any) {
  return !!user?.id && !!env("BRIDGE_OWNER_USER_ID") && user.id === env("BRIDGE_OWNER_USER_ID");
}
async function saveIncoming(platform: "telegram" | "max", chatId: string, userId: string, name: string, text: string, messageId: string, payload: unknown, chatType = "chat") {
  if (!chatId || !text) return;
  const r = await db("bridge_messages?on_conflict=platform,external_message_id", {
    method: "POST",
    headers: { prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({
      owner_id: env("BRIDGE_OWNER_USER_ID"), platform, external_chat_id: chatId,
      external_user_id: userId || null, external_chat_type: chatType, sender_name: name || "Пользователь",
      text: text.slice(0, 4000), external_message_id: messageId || (platform + "-" + crypto.randomUUID()),
      direction: "in", payload,
    }),
  });
  if (!r.ok) throw new Error("Database insert failed: " + r.status + " " + (await r.text()).slice(0, 300));
}
async function webhookTelegram(req: Request) {
  const secret = env("TELEGRAM_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret) return json({ error: "unauthorized" }, 401);
  const u = await readJson(req); const m = u?.message || u?.edited_message;
  if (m?.chat?.id != null && typeof m?.text === "string") {
    const from = m.from || {};
    await saveIncoming("telegram", String(m.chat.id), String(from.id || ""), [from.first_name, from.last_name].filter(Boolean).join(" ") || from.username || "Пользователь", m.text, String(m.message_id), u);
  }
  return json({ ok: true });
}
async function webhookMax(req: Request) {
  const secret = env("MAX_WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-max-bot-api-secret") !== secret) return json({ error: "unauthorized" }, 401);
  const u = await readJson(req); const m = u?.message || u?.update?.message;
  const body = m?.body || m;
  const recipient = m?.recipient || {};
  const sender = m?.sender || m?.user || {};
  const chatType = recipient.chat_type === "dialog" ? "user" : "chat";
  const chatId = chatType === "user" ? sender.user_id : (recipient.chat_id ?? m?.chat_id ?? u?.chat_id);
  const msgText = body?.text ?? m?.text;
  if (chatId != null && typeof msgText === "string") {
    await saveIncoming("max", String(chatId), String(sender.user_id || sender.id || ""), [sender.first_name, sender.last_name].filter(Boolean).join(" ") || sender.name || "Пользователь", msgText, String(body?.mid || m?.mid || u?.timestamp || crypto.randomUUID()), u, chatType);
  }
  return json({ ok: true });
}
async function bridgeApi(req: Request, u: URL) {
  const user = await currentUser(req);
  if (!ownerAllowed(user)) return json({ error: "forbidden" }, 403);
  if (u.pathname === "/bridge/setup" && req.method === "POST") {
    const results: Record<string, unknown> = {};
    const base = u.origin;
    const tgToken = env("TELEGRAM_BOT_TOKEN");
    const tgSecret = env("TELEGRAM_WEBHOOK_SECRET");
    if (tgToken && tgSecret) {
      const r = await fetch("https://api.telegram.org/bot" + tgToken + "/setWebhook", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: base + "/bridge/webhook/telegram", secret_token: tgSecret, allowed_updates: ["message", "edited_message"], drop_pending_updates: false }),
      });
      results.telegram = await r.json().catch(() => ({ ok: false }));
    } else results.telegram = { ok: false, error: "missing_server_secrets" };
    const maxToken = env("MAX_BOT_TOKEN");
    const maxSecret = env("MAX_WEBHOOK_SECRET");
    if (maxToken && maxSecret) {
      const r = await fetch("https://platform-api2.max.ru/subscriptions", {
        method: "POST", headers: { authorization: maxToken, "content-type": "application/json" },
        body: JSON.stringify({ url: base + "/bridge/webhook/max", update_types: ["message_created", "bot_started"], secret: maxSecret }),
      });
      results.max = await r.json().catch(() => ({ success: false }));
    } else results.max = { success: false, error: "missing_server_secrets" };
    return json({ ok: true, results });
  }
  if (u.pathname === "/bridge/inbox" && req.method === "GET") {
    const r = await db("bridge_messages?select=id,platform,external_chat_id,external_chat_type,external_user_id,sender_name,text,direction,created_at&owner_id=eq." + encodeURIComponent(user.id) + "&order=created_at.desc&limit=100");
    return new Response(await r.text(), { status: r.status, headers: { ...CORS, "content-type": "application/json" } });
  }
  if (u.pathname === "/bridge/send" && req.method === "POST") {
    const b = await readJson(req);
    const platform = b?.platform;
    const chatId = String(b?.external_chat_id || "");
    const chatType = b?.external_chat_type === "user" ? "user" : "chat";
    const text = String(b?.text || "").trim();
    if (!["telegram", "max"].includes(platform) || !chatId || !text || text.length > 4000) return json({ error: "invalid_request" }, 400);
    let response: Response;
    if (platform === "telegram") {
      const token = env("TELEGRAM_BOT_TOKEN"); if (!token) return json({ error: "telegram_not_configured" }, 503);
      response = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
      });
    } else {
      const token = env("MAX_BOT_TOKEN"); if (!token) return json({ error: "max_not_configured" }, 503);
      const q = new URLSearchParams(chatType === "user" ? { user_id: chatId } : { chat_id: chatId });
      response = await fetch("https://platform-api2.max.ru/messages?" + q.toString(), {
        method: "POST", headers: { authorization: token, "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result?.ok === false || result?.success === false) return json({ error: "delivery_failed", platform_response: result }, 502);
    const save = await db("bridge_messages", { method: "POST", headers: { prefer: "return=minimal" },
      body: JSON.stringify({ owner_id: user.id, platform, external_chat_id: chatId, external_chat_type: chatType, sender_name: "Я", text, direction: "out", external_message_id: platform + "-out-" + crypto.randomUUID() }) });
    if (!save.ok) return json({ error: "sent_but_history_failed" }, 502);
    return json({ ok: true });
  }
  return json({ error: "not_found" }, 404);
}
Deno.serve(async (req: Request) => {
  const u = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  try {
    if (u.pathname === "/bridge/webhook/telegram" && req.method === "POST") return await webhookTelegram(req);
    if (u.pathname === "/bridge/webhook/max" && req.method === "POST") return await webhookMax(req);
    if (u.pathname.startsWith("/bridge/")) return await bridgeApi(req, u);
    if (req.headers.get("upgrade")?.toLowerCase() === "websocket") {
      const { socket: client, response } = Deno.upgradeWebSocket(req);
      const up = new WebSocket("wss://" + TARGET + u.pathname + u.search);
      const q: (string | ArrayBufferLike | Blob | ArrayBufferView)[] = [];
      client.onmessage = (e) => { if (up.readyState === 1) up.send(e.data); else q.push(e.data); };
      up.onopen = () => { for (const m of q) up.send(m); q.length = 0; };
      up.onmessage = (e) => { if (client.readyState === 1) client.send(e.data); };
      up.onclose = () => { try { client.close(); } catch (_) {} };
      client.onclose = () => { try { up.close(); } catch (_) {} };
      up.onerror = () => { try { client.close(); } catch (_) {} };
      return response;
    }
    const headers = new Headers(req.headers);
    headers.set("host", TARGET); headers.delete("origin");
    const res = await fetch(SUPABASE + u.pathname + u.search, {
      method: req.method, headers, body: ["GET", "HEAD"].includes(req.method) ? undefined : req.body, redirect: "manual",
    });
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(CORS)) h.set(k, v);
    return new Response(res.body, { status: res.status, headers: h });
  } catch (e) {
    return json({ error: "bridge_server_error", message: String(e?.message || e) }, 500);
  }
});
