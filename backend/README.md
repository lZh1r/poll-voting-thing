# Backend голосований

## Запуск
Из корня проекта скопируйте `backend/.env.example` в `backend/.env`, затем
задайте `POSTGRES_PASSWORD` и случайный `JWT_SECRET` длиной не менее 32 символов.
При занятых портах измените `POSTGRES_PORT` и `BACKEND_PORT`.

`docker compose --env-file backend/.env -f backend/compose.yaml up --build -d --wait`

API доступно на `http://localhost:8000/docs` (или на выбранном `BACKEND_PORT`).
Для остановки: `docker compose --env-file backend/.env -f backend/compose.yaml down`.
