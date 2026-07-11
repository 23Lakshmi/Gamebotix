# GameBotix Setup & Run Guide

Follow these steps to run the GameBotix project on another laptop.

---

## 📋 Prerequisites

Make sure the following are installed:
1. **Node.js** (v18.x or newer)
2. **Python** (v3.10.x or newer)
3. **MySQL Server** (Running on port 3306)
4. *Optional:* **FFmpeg** (Add to system `PATH` for video reels compression & thumbnails)

---

## 🛠️ Step 1 — Database Configuration

The backend is configured to connect to MySQL by default.

### Option A: MySQL Setup (Recommended)
1. Start your MySQL service.
2. Log in to MySQL and run:
   ```sql
   CREATE DATABASE gamebotix_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   CREATE USER 'gamebotix'@'localhost' IDENTIFIED BY 'gamebotix_pass';
   GRANT ALL PRIVILEGES ON gamebotix_db.* TO 'gamebotix'@'localhost';
   FLUSH PRIVILEGES;
   ```

### Option B: Quick SQLite Fallback (No Server Needed)
If you don't have MySQL installed, open `gamebotix_django/config/settings.py` around line 91, and change the `DATABASES` setting to use SQLite:
```python
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.sqlite3',
        'NAME': BASE_DIR / 'db.sqlite3',
    }
}
```

---

## 🐍 Step 2 — Django Backend Setup

1. Open a terminal and navigate into the project directory.
2. Create a virtual environment:
   - **Windows**: `python -m venv venv`
   - **macOS/Linux**: `python3 -m venv venv`
3. Activate the virtual environment:
   - **Windows**: `venv\Scripts\activate`
   - **macOS/Linux**: `source venv/bin/activate`
4. Install python dependencies:
   ```bash
   pip install -r gamebotix_django/requirements.txt
   ```
5. Run migrations:
   ```bash
   python gamebotix_django/manage.py makemigrations
   python gamebotix_django/manage.py migrate
   ```
6. Start the server (Daphne handles both ASGI & WSGI for real-time WebSockets):
   ```bash
   python gamebotix_django/manage.py runserver 0.0.0.0:8000
   ```

---

## ⚛️ Step 3 — React Frontend Setup

1. Open a **second terminal** window in the project directory.
2. Install Node packages:
   ```bash
   npm install
   ```
3. Start the Vite dev server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to the printed local address (default is `http://localhost:3000`).

---

## 💡 Notes for Testing
- **Sign Up**: You can sign up directly in the UI to create accounts.
- **WebSocket URL**: The app connects automatically to `ws://localhost:8000/ws/updates/?token=<user_id>` for all presence, invitations, chat, and game notifications.
- **Port Conflicts**: If port `3000` or `8000` is already in use, stop the conflicting processes or change the ports in `package.json` / `vite.config.ts` and `api.ts`.
