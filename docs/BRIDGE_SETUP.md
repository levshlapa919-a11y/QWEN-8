# Настройка серверного моста YZITK CHATS

## 1. Supabase
1. Открой SQL Editor проекта YZITK.
2. Выполни файл `bridge-schema.sql`.
3. Скопируй UUID владельца моста из Authentication → Users.

## 2. Deno Deploy
Обнови приложение Deno Deploy файлом `deno/main.ts` из репозитория и добавь secrets. Не вставляй токены в GitHub, сайт или этот чат:
- `SUPABASE_ANON_KEY` — publishable/anon key проекта Supabase.
- `SUPABASE_SERVICE_ROLE_KEY` — service_role key (никому не отправлять и не помещать в GitHub).
- `BRIDGE_OWNER_USER_ID` — UUID владельца.
- `TELEGRAM_BOT_TOKEN` и `TELEGRAM_WEBHOOK_SECRET`.
- `MAX_BOT_TOKEN` и `MAX_WEBHOOK_SECRET`.
- `TELEGRAM_OWNER_CHAT_ID` и `MAX_OWNER_USER_ID` — можно добавить после первого запуска ботов.

После деплоя адреса:
- Telegram: `https://qwen-8-na41ghp7kcc8.levshlapa919-a11y.deno.net/bridge/webhook/telegram`
- MAX: `https://qwen-8-na41ghp7kcc8.levshlapa919-a11y.deno.net/bridge/webhook/max`

После добавления основных секретов открой вкладку «МОСТ» и нажми «Подключить ботов»: сервер сам зарегистрирует webhook-и. Отправь `/start` обоим ботам, затем посмотри их ID в YZITK inbox и добавь их в `TELEGRAM_OWNER_CHAT_ID` и `MAX_OWNER_USER_ID`. После сохранения этих двух секретов перезапусти Deno Deploy. Затем отправь `/start` обоим ботам. В YZITK inbox появятся их ID чатов: добавь ID Telegram в `TELEGRAM_OWNER_CHAT_ID`, а ID MAX в `MAX_OWNER_USER_ID`, затем перезапусти приложение Deno Deploy. Ручные шаги ниже нужны только для диагностики или повторной настройки.\n\n## 3. Telegram webhook
Установи webhook методом setWebhook, передав HTTPS URL выше и secret_token, равный `TELEGRAM_WEBHOOK_SECRET`. Не публикуй токен бота в чате или репозитории.

## 4. MAX webhook
Подпиши бота на события через MAX Bot API `POST /subscriptions`. В теле запроса укажи:
- `url`: `https://qwen-8-na41ghp7kcc8.levshlapa919-a11y.deno.net/bridge/webhook/max`
- `update_types`: `["message_created", "bot_started"]`
- `secret`: значение `MAX_WEBHOOK_SECRET`

MAX будет передавать секрет в заголовке `X-Max-Bot-Api-Secret`; сервер проверяет его перед обработкой. Используй HTTPS и актуальный адрес API `platform-api2.max.ru`.
## 5. Проверка
Авторизованный владелец получает историю через `GET /bridge/inbox` и отправляет ответ через `POST /bridge/send` с JSON:
`{"platform":"telegram","external_chat_id":"...","external_chat_type":"chat","text":"Ответ" }`. For MAX direct messages, `external_chat_type` is `user`; for group chats it is `chat`.

Входящие сообщения от контактов сохраняются в YZITK и дублируются в личный чат владельца на другой платформе (после настройки owner ID). Ответить можно из YZITK кнопкой «Ответить» или из личного чата с ботом командой `/reply ID текст`. Это не зеркало личных аккаунтов: собеседники пишут именно подключённым ботам и должны сами начать с ними диалог.
