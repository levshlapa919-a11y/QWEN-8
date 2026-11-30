# Настройка серверного моста YZITK CHATS

## 1. Supabase
1. Открой SQL Editor проекта YZITK.
2. Выполни файл `bridge-schema.sql`.
3. Скопируй UUID владельца моста из Authentication → Users.

## 2. Deno Deploy
Обнови приложение Deno Deploy файлом `deno/main.ts` из репозитория и добавь secrets:
- `SUPABASE_ANON_KEY` — publishable/anon key проекта Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` — service_role key (никому не отправлять и не помещать в GitHub).
- `BRIDGE_OWNER_USER_ID` — UUID владельца.
- `TELEGRAM_BOT_TOKEN` и `TELEGRAM_WEBHOOK_SECRET`.
- `MAX_BOT_TOKEN` и `MAX_WEBHOOK_SECRET`.

После деплоя адреса:
- Telegram: `https://<DENO_DEPLOY_HOST>/bridge/webhook/telegram`
- MAX: `https://<DENO_DEPLOY_HOST>/bridge/webhook/max`

## 3. Telegram webhook
Установи webhook методом setWebhook, передав HTTPS URL выше и secret_token, равный `TELEGRAM_WEBHOOK_SECRET`. Не публикуй токен бота в чате или репозитории.

## 4. MAX webhook
Подпиши бота на события через MAX Bot API `POST `/subscriptions`, указав HTTPS URL `/bridge/webhook/max` and update types `message_created` and `bot_started`. Если платформа поддерживает передачу секретного заголовка для webhook, настрой его на значение `MAX_WEBHOOK_SECRET`; если нет — добавь проверку подписи по актуальному формату MAX прежде чем включать публичный webhook.

## 5. Проверка
Авторизованный владелец получает историю через `GET /bridge/inbox` и отправляет ответ через `POST /bridge/send` с JSON:
`{"platform":"telegram","external_chat_id":"...","external_chat_type":"chat","text":"Ответ" }`. For MAX direct messages, `external_chat_type` is `user`; for group chats it is `chat`.

Сейчас это персональный мост одного владельца: входящие сообщения сохраняются в его inbox, а ответ отправляется обратно в исходный мессенджер. Автоматическая пересылка одного человека между разными ботами не включена, потому что для этого нужно безопасно связать его аккаунты на обеих платформах.
