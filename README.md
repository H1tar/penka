# Pěnka — выездная химчистка мебели (Чехия)

Веб-приложение для одной компании: клиент выбирает мебель в 3D, видит предварительную цену, отправляет заявку и получает личную ссылку на заказ. Владелец ведёт заявки и настройки в кабинете. Весь интерфейс на чешском, цены в Kč.

## Быстрый старт (DEMO)

Нужно: Node.js 22+, PostgreSQL 16.

```bash
cp .env.example .env          # APP_MODE=demo уже стоит
npm install
npm run db:migrate            # создаёт таблицы
npm run demo:seed             # ukázková data: 8 заявок, 2 пользователя
npm run dev                   # http://localhost:3000
```

Кабинет: http://localhost:3000/kabinet
- majitel@penka-demo.cz / UkazkoveHeslo1 (владелец)
- dispecer@penka-demo.cz / UkazkoveHeslo2 (диспетчер)

Все демо-данные вымышленные (телефоны +420 700 000 xxx, домен penka-demo.cz).

## Команды

| Команда | Что делает |
|---|---|
| `npm run dev` / `build` / `start` | разработка / сборка / запуск |
| `npm run lint`, `npm run typecheck` | ESLint и TypeScript |
| `npm test` | юнит- и интеграционные тесты (нужна БД, схема `penka_test`) |
| `npm run test:e2e` | полный путь в браузере: телефон и ПК (сначала `build` + `start`) |
| `npm run db:generate` / `db:migrate` | миграции Drizzle |
| `npm run demo:seed` / `demo:purge` | залить / удалить демо-данные |
| `npm run user:create -- --email … --name "…"` | создать владельца (пароль генерируется) |

## Документация

- [docs/architektura.md](docs/architektura.md) — устройство проекта и где что менять
- [docs/provoz.md](docs/provoz.md) — переход DEMO → PRODUCTION, почта, бэкапы
- [docs/nova-instance.md](docs/nova-instance.md) — запуск для второй компании и оценка времени
