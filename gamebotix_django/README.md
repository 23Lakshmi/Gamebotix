# GameBotix — Django + MySQL backend

This replaces the original Node/Express backend with a Django REST Framework
API, and replaces the storage layer with MySQL (the original prototype never
actually wrote to Firebase at runtime — it used a local `gamebotix_db.json`
file — so this migration maps that JSON schema onto proper MySQL tables).

## What changed
- `server.ts` + `server/routes/*.ts` + `server/db.ts` → Django project `config/`
  and app `core/` (models, serializers, views, urls).
- JSON-file storage → MySQL, via Django's ORM (`core/models.py`).
- Every original endpoint kept the same URL path and JSON shape, so the
  existing React frontend (`src/`) works against it with only one change:
  the dev server now proxies `/api` to Django instead of Express
  (see `vite.config.ts`).
- The Gemini-only AI helper (`server/services/aiService.ts`) became
  `core/ai_service.py`: it tries a local Ollama model first (matching the
  Ollama/Llama-3 stack), and falls back to the same rule-based game-rules
  knowledge base if Ollama isn't running.

## Setup

```bash
# 1. Create the MySQL database + user (adjust credentials as you like)
mysql -u root -e "
  CREATE DATABASE gamebotix_db;
  CREATE USER 'gamebotix'@'localhost' IDENTIFIED BY 'gamebotix_pass';
  GRANT ALL PRIVILEGES ON gamebotix_db.* TO 'gamebotix'@'localhost';
"

# 2. Install backend dependencies
pip install -r requirements.txt

# 3. Migrate + seed demo data (same admin/CPU/pro_gamer accounts as before)
python manage.py migrate
python manage.py seed_demo_data

# 4. Run the API
python manage.py runserver 0.0.0.0:8000
```

Environment variables (all optional, shown with their defaults):
`DB_NAME=gamebotix_db`, `DB_USER=gamebotix`, `DB_PASSWORD=gamebotix_pass`,
`DB_HOST=localhost`, `DB_PORT=3306`, `OLLAMA_HOST=http://localhost:11434`,
`OLLAMA_MODEL=llama3`.

## Running the frontend against it

In the `gamebotix/` (frontend) folder:

```bash
npm install
npm run dev   # or: npx vite --host 0.0.0.0 --port 5173
```

`vite.config.ts` now proxies `/api` and `/uploads` to `http://localhost:8000`,
so just open the Vite dev server URL — no other frontend changes needed.

## Demo accounts (from seed_demo_data)
- `pro_gamer` / `player123` — regular user
- `botix_cpu` / `cpu123` — regular user (bot-flavored demo account)
- `admin` / `admin123` (+ admin secret key `GameBotixAdmin2026!`) — via the
  `/api/auth/admin-login` endpoint

## Notes / things worth knowing
- Auth stays intentionally simple for parity with the original prototype:
  the Bearer token *is* the user's id (see `core/authentication.py`).
  Passwords are now properly hashed with Django's `make_password`/
  `check_password` (the original stored them in plain text) — swap in
  SimpleJWT if you want real token expiry before this goes anywhere public.
- `player_ids`/`likes`/etc. are stored as MySQL JSON columns via Django's
  `JSONField`, matching the arrays used in the original schema.
- Django's own admin site lives at `/django-admin/` so it doesn't collide
  with the app's own `/api/admin/...` moderation endpoints.
