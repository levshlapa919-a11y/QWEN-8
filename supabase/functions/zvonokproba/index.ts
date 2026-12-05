import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const SUPABASE_URL = (Deno.env.get("SUPABASE_URL") ?? "").replace(/\/$/, "");
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? (() => { try { return JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}").default ?? ""; } catch { return ""; } })();
const BOT_TOKEN = Deno.env.get("ZVONOKPROBA_BOT_TOKEN") ?? "";
const WEBHOOK_SECRET = Deno.env.get("ZVONOKPROBA_WEBHOOK_SECRET") ?? "";
const SETUP_SECRET = Deno.env.get("ZVONOKPROBA_SETUP_SECRET") ?? "";

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8" } });

async function telegram(method: string, payload: Record<string, unknown>) {
  if (!BOT_TOKEN) throw new Error("TELEGRAM_BOT_TOKEN is not configured");
  const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(result.description || `Telegram API HTTP ${response.status}`);
  return result.result;
}

async function checkAuthApi() {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { ok: false, detail: "Supabase URL/API key не настроены" };
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/health`, {
      headers: { apikey: SUPABASE_ANON_KEY }, signal: AbortSignal.timeout(5000),
    });
    return { ok: response.ok, detail: `HTTP ${response.status}` };
  } catch (error) { return { ok: false, detail: String(error).slice(0, 140) }; }
}

async function checkRealtime(): Promise<{ ok: boolean; detail: string }> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return { ok: false, detail: "Supabase URL/API key не настроены" };
  const wsUrl = SUPABASE_URL.replace(/^https:/, "wss:").replace(/^http:/, "ws:")
    + `/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_ANON_KEY)}&vsn=1.0.0`;
  return await new Promise((resolve) => {
    let settled = false;
    let socket: WebSocket | null = null;
    const finish = (ok: boolean, detail: string) => {
      if (settled) return;
      settled = true;
      try { socket?.close(); } catch { /* ignore */ }
      resolve({ ok, detail });
    };
    const timer = setTimeout(() => finish(false, "тайм-аут WebSocket (5 секунд)"), 5000);
    try {
      socket = new WebSocket(wsUrl);
      socket.onopen = () => { clearTimeout(timer); finish(true, "WebSocket handshake успешен"); };
      socket.onerror = () => { clearTimeout(timer); finish(false, "ошибка WebSocket handshake"); };
      socket.onclose = (event) => {
        if (!settled) { clearTimeout(timer); finish(false, `соединение закрыто (code ${event.code})`); }
      };
    } catch (error) { clearTimeout(timer); finish(false, String(error).slice(0, 140)); }
  });
}

async function runCheck() {
  const [auth, realtime] = await Promise.all([checkAuthApi(), checkRealtime()]);
  const mark = (ok: boolean) => ok ? "✅" : "❌";
  return [
    "YZITK · Проверка звонковой инфраструктуры", "",
    `${mark(auth.ok)} Supabase API: ${auth.detail}`,
    `${mark(realtime.ok)} Supabase Realtime: ${realtime.detail}`, "",
    "Важно: это проверка доступности API и WebSocket. Она не проверяет микрофон, динамик, ICE/STUN или передачу видео между устройствами.",
    "Для полной проверки WebRTC нужны два подключённых клиента YZITK.",
  ].join("\n");
}

async function handleTelegram(req: Request): Promise<Response> {
  if (!WEBHOOK_SECRET || req.headers.get("x-telegram-bot-api-secret-token") !== WEBHOOK_SECRET)
    return json({ error: "unauthorized" }, 401);
  const update = await req.json();
  const message = update.message;
  if (!message?.chat?.id || !message?.text) return json({ ok: true });
  const chatId = message.chat.id;
  const text = String(message.text).trim();
  if (/^\/start(?:@\w+)?(?:\s|$)/i.test(text)) {
    await telegram("sendMessage", { chat_id: chatId, text: [
      "Привет! Я YZITK Call Check.", "",
      "/check — проверить доступность Supabase API и Realtime WebSocket.",
      "/help — показать команды.", "",
      "Проверка не подключается к твоему микрофону и не записывает звук.",
    ].join("\n") });
    return json({ ok: true });
  }
  if (/^\/(help|commands)(?:@\w+)?$/i.test(text)) {
    await telegram("sendMessage", { chat_id: chatId, text: "/check — проверить Supabase API и Realtime WebSocket.\n/help — помощь." });
    return json({ ok: true });
  }
  if (/^\/check(?:@\w+)?$/i.test(text)) {
    const status = await telegram("sendMessage", { chat_id: chatId, text: "Проверяю Supabase API и Realtime WebSocket…" });
    await telegram("editMessageText", { chat_id: chatId, message_id: status.message_id, text: await runCheck() });
    return json({ ok: true });
  }
  await telegram("sendMessage", { chat_id: chatId, text: "Неизвестная команда. Отправь /check для проверки или /help для списка команд." });
  return json({ ok: true });
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  if (req.method === "GET" && url.pathname.endsWith("/health"))
    return json({ ok: true, service: "yzitk-call-check", configured: !!BOT_TOKEN && !!WEBHOOK_SECRET && !!SETUP_SECRET });
  if (req.method === "GET" && url.pathname.endsWith("/setup")) {
    if (!SETUP_SECRET || url.searchParams.get("secret") !== SETUP_SECRET) return json({ error: "unauthorized" }, 401);
    if (!BOT_TOKEN || !WEBHOOK_SECRET) return json({ error: "bot_secrets_missing" }, 503);
    const webhookUrl = SUPABASE_URL + "/functions/v1/zvonokproba";
    await telegram("setWebhook", { url: webhookUrl, secret_token: WEBHOOK_SECRET, allowed_updates: ["message"] });
    return json({ ok: true, webhook: "registered" });
  }
  if (req.method === "POST") {
    try { return await handleTelegram(req); }
    catch (error) { console.error("[zvonokproba]", error); return json({ ok: false }, 200); }
  }
  return json({ error: "method_not_allowed" }, 405);
});
