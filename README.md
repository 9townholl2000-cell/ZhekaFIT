# ZhekaFit

Сайт современного фитнес-клуба: абонементы с короткими описаниями, карточки тренеров, зоны клуба, групповые и персональные тренировки, расписание и запись на пробное занятие.

Автор: Горшков Евгений, группа Пр-24.102.

![Сайт ZhekaFit](deploy/screenshots/site-https.png)

## Стек

- Frontend: React 18 + Vite
- Backend: Node.js 22 + Express
- База данных: Supabase (PostgreSQL 17)
- Инфраструктура: Docker Compose, nginx (HTTPS), GitHub Actions

## Быстрый старт

Нужны Docker Desktop и [mkcert](https://github.com/FiloSottile/mkcert).

```
cp .env.example .env
```

Откройте `.env` и впишите свои `SUPABASE_URL` и `SUPABASE_KEY` (Supabase, Project Settings, API). Затем создайте сертификат и запустите проект:

```
mkcert -install
mkcert -cert-file deploy/certs/zhekafit.localhost.pem -key-file deploy/certs/zhekafit.localhost-key.pem zhekafit.localhost
docker compose up -d --build
```

Сайт откроется на https://zhekafit.localhost. Остановить: `docker compose down`.

## Структура репозитория

| Папка | Что внутри |
|---|---|
| `frontend/` | сайт на React |
| `backend/` | API на Express и тесты |
| `database/` | схема и начальные данные PostgreSQL |
| `deploy/` | конфигурация nginx, подробный README по развёртыванию, скриншоты |
| `docs/` | презентация и текст выступления |
| `.github/workflows/` | автоматическая проверка (тесты, линтер, сборка) |

Подробности о развёртывании, архитектуре, переменных окружения, найденных ошибках и публикации на реальном сервере: [deploy/README.md](deploy/README.md).
