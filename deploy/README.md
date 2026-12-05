# ZhekaFit: развёртывание

Сайт фитнес-клуба: каталог абонементов, тренеров, зон и расписания, запись на пробную, групповую и персональную тренировку.

## Архитектура

```
 Браузер ──HTTPS :443──▶ nginx (обратный прокси, TLS)
                          ├── /      ──▶ frontend (nginx + статика React, порт 80)
                          └── /api/  ──▶ backend  (Node.js + Express, порт 3000)
                                              │ HTTPS (REST + RPC)
                                              ▼
                                   Supabase (PostgreSQL, внешний сервис)
```

Контейнеры `frontend` и `backend` не публикуют порты наружу, снаружи доступен только прокси nginx (80 и 443).

## Сервисы

| Сервис | Технология | Внутренний порт | Продакшен-сервер |
|---|---|---|---|
| nginx | nginx 1.27 (обратный прокси, TLS) | 80, 443 | nginx с сертификатом Let's Encrypt |
| frontend | React 18 + Vite, раздача через nginx | 80 | тот же образ, за прокси |
| backend | Node.js 22 + Express | 3000 | тот же образ, за прокси |
| База данных | Supabase (PostgreSQL 17) | 5432 (внешний сервис) | проект Supabase |

## Переменные окружения и секреты

Только имена, значения хранятся в файле `.env`, которого нет в репозитории (образец: `.env.example`).

| Переменная | Назначение |
|---|---|
| `SUPABASE_URL` | адрес проекта Supabase |
| `SUPABASE_KEY` | публичный (publishable) ключ Supabase |
| `CACHE_TTL_SECONDS` | время хранения справочников в кэше API |

## Запуск и остановка

```bash
cp .env.example .env            # заполнить значения из Supabase
mkcert -install                 # один раз: доверять локальному центру сертификации
mkcert -cert-file deploy/certs/zhekafit.localhost.pem \
       -key-file  deploy/certs/zhekafit.localhost-key.pem zhekafit.localhost
docker compose up -d --build    # собрать и запустить
docker compose ps               # проверить статус контейнеров
docker compose logs -f backend  # логи API
docker compose down             # остановить и удалить контейнеры
```

После запуска сайт доступен по адресу <https://zhekafit.localhost>.

## База данных

SQL лежит в `database/`: `01_schema.sql` (таблицы, ограничения, функции, права) и `02_seed.sql` (начальные данные). Выполнить их по порядку в SQL Editor проекта Supabase.

Таблицы: `zones`, `trainers`, `memberships`, `membership_zones`, `group_classes`, `schedule`, `clients`, `bookings`. Данные клиентов и заявок закрыты правилами RLS: напрямую их прочитать нельзя, только через функции `create_booking`, `find_booking` и `schedule_load`.

## Скриншоты

Все файлы лежат в папке `deploy/screenshots/`.

**1. Вывод `docker compose ps`**

![docker compose ps](screenshots/docker-compose-ps.png)

**2. Страница проекта `https://zhekafit.localhost` с замком в адресной строке**

![Сайт по HTTPS](screenshots/site-https.png)

**3. Вкладка Network: запрос к API и заголовки ответа**

![Network, заголовки ответа](screenshots/network-api.png)

![Network, заголовки запроса](screenshots/network-api-2.png)

**4. Список контейнеров в Docker Desktop с открытыми портами**

![Docker Desktop](screenshots/docker-desktop.png)

**5. Успешное выполнение workflow GitHub Actions (дополнительное задание)**

![GitHub Actions](screenshots/github-actions.png)

## Возникшие ошибки и способы устранения

| Ошибка | Причина | Решение |
|---|---|---|
| nginx не стартует, `cannot load certificate` | нет файлов сертификата в `deploy/certs/` | создать сертификат командой `mkcert` (см. выше) |
| Браузер пишет «Подключение не защищено» | сертификат не доверенный | выполнить `mkcert -install` и перезапустить браузер |
| API отвечает 500 «Сервер временно недоступен» | не заполнен `.env` или неверный ключ Supabase | проверить `SUPABASE_URL` и `SUPABASE_KEY`, перезапустить `docker compose up -d` |
| nginx отвечает 504 на `/api/...`, в логах backend `getaddrinfo EAI_AGAIN your-project-ref.supabase.co` | в `.env` остался шаблонный адрес из `.env.example` | записать реальные `SUPABASE_URL` и `SUPABASE_KEY`, затем `docker compose up -d --force-recreate backend` (файл `.env` читается при создании контейнера) |
| `permission denied for table` при запросе к API | не выполнены права из `01_schema.sql` | повторно выполнить блок `grant` и функции из схемы |
| Порт 80 или 443 занят | на компьютере работает другой веб-сервер | остановить его или изменить порты в `docker-compose.yml` |
| `zhekafit.localhost` не открывается | старый браузер не знает зону `.localhost` | добавить строку `127.0.0.1 zhekafit.localhost` в файл hosts |

## Что изменить для публикации на реальном сервере

1. Купить домен и направить A-запись на IP сервера, заменить `zhekafit.localhost` на домен в `deploy/nginx/nginx.conf`.
2. Вместо сертификата `mkcert` выпустить сертификат Let's Encrypt (certbot или контейнер Caddy/Traefik) и открыть на сервере порты 80 и 443.
3. Хранить `.env` только на сервере или в секретах CI, использовать отдельный проект Supabase для продакшена.
4. Ограничить CORS и заголовки доменом сайта, включить автоматический перезапуск и сбор логов.
5. Автоматизировать выкладку: workflow GitHub Actions собирает образы, публикует их в реестр и по SSH перезапускает `docker compose pull && docker compose up -d`.

## Проверка перед отправкой

```bash
git status                       # убедиться, что в списке нет .env, ключей и сертификатов
git ls-files | grep -E "\.env$|\.pem$|\.key$"   # команда не должна ничего вывести
```

Файлы `.env`, `*.pem`, `*.key` и содержимое `deploy/certs/` исключены через `.gitignore`.
