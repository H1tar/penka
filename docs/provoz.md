# Эксплуатация: переход DEMO → PRODUCTION

## 1. Сервер и база
- Node.js 22+, PostgreSQL 16, HTTPS-прокси (Caddy или nginx) перед `next start`.
- Создайте пустую базу и пользователя, пропишите `DATABASE_URL`.

## 2. `.env` для боевого режима
```
APP_MODE=production
PUBLIC_BASE_URL=https://www.vase-firma.cz
SESSION_SECRET=<openssl rand -base64 48>
UPLOAD_DIR=/var/lib/penka/uploads
MAIL_TRANSPORT=smtp
SMTP_URL=smtps://uzivatel:heslo@smtp.vas-poskytovatel.cz:465
MAIL_FROM="Vaše firma <objednavky@vase-firma.cz>"
OWNER_NOTIFY_EMAIL=majitel@vase-firma.cz
```
Приложение не запустится в production со стандартным `SESSION_SECRET` или с `smtp` без `SMTP_URL`.

## 3. Запуск
```bash
npm ci && npm run build
npm run db:migrate
npm run demo:purge          # если база раньше была в demo
npm run user:create -- --email majitel@vase-firma.cz --name "Jméno Příjmení"
npm start
```
Затем войдите в кабинет и заполните: **Firma** (название, IČO, DIČ, адрес, телефон, часы, регион), **Ceník**, **Hra a bonusy**, **Přístupy** (сотрудники).

## 4. Почта
- `outbox` — письма только сохраняются в таблицу `outbox` (видно в Systém). В demo всегда так.
- `smtp` — отправка через nodemailer; неудачные письма остаются в outbox со статусом ошибки.
- Подойдёт любой SMTP: Seznam, Forpsi, Google Workspace, Mailgun и т. п. Настройте SPF/DKIM для домена.

## 5. Бэкапы
- База: ежедневно `pg_dump -Fc penka > penka-$(date +%F).dump`, хранить вне сервера.
- Фото: каталог `UPLOAD_DIR` (rsync или снапшоты диска).
- Восстановление: `pg_restore -d penka файл.dump` и копирование `UPLOAD_DIR`.

## 6. Перед стартом
- Юрист проверяет Obchodní podmínky и Ochrana osobních údajů (кабинет → тексты берут данные фирмы автоматически).
- Проверьте путь заказа с реального телефона и тестовую заявку на свой номер, затем удалите её.
