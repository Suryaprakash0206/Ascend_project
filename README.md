# Ascend

A personal placement planner with daily tasks, study history, drive reminders, interview practice and analytics.

## Start on Windows

Extract the entire ZIP. Double-click **Start-Ascend.cmd**. The launcher uses Python 3.11–3.13 on PATH. If packages are missing it creates a .venv and downloads the dependencies on first run. The ZIP includes the production frontend. Keep the terminal open while using [Ascend](http://127.0.0.1:8765/). Stop with Ctrl+C. If the port is busy set ASCEND_PORT to a free port before running start.py.

Alternative from the project root in PowerShell:

```powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r backend/requirements.txt
.\.venv\Scripts\python start.py
```

## Use the planner

- Five editable starter tasks appear only on first initialization. Click the task heading to switch between today and tomorrow. Use the three dots to edit or archive a task. Tomorrow's tasks can be planned ahead and checked off when the day arrives.
- Submit today after completing at least 60% of a nonempty list. Submission locks those tasks and colors the heatmap. Midnight follows Asia/Kolkata. The streak counts submitted dates through yesterday until today is submitted. Enable weekly freeze in Settings to bridge one gap per ISO week. It recalculates the current run without adding points for missed days.
- The calendar opens past days. Learning log minutes drive the charts. Drives supports drag and drop and stage selection in the edit form. Enter assessment and interview dates for in-app reminders. There are no external messages.
- The sidebar has a 25-minute timer. Settings controls your display name and exports active workspace data as JSON. This export includes private notes and interview text. For a full backup stop Ascend and copy backend/ascend.db. Restore by placing that file back while the server is stopped.
- Local mode is for a trusted computer only. Anyone using that machine can access the app. It binds to loopback. Do not expose it through a tunnel or reverse proxy without login.

## Source development

The React/Vite frontend uses TanStack Query, Lucide, custom CSS animation, SVG scenery and accessible HTML controls. FastAPI, Pydantic and SQLAlchemy live in backend. Use Node 22.12+ or 24. In separate shells, from the project root after creating the virtual environment above:

```powershell
cd backend
..\.venv\Scripts\python -m uvicorn main:app --reload --port 8000
```

```powershell
cd frontend
npm ci
npm run dev
```

Use the Vite URL. It proxies /api to port 8000. Run npm run build in frontend after editing the client to refresh the bundled UI. From a source-only checkout, start.py automatically builds a missing dist folder. Run python -m unittest -v or python -m pytest from backend with the environment activated. Tests use temporary SQLite. API calls require X-Ascend: 1 plus a bearer token when login is enabled. The API schema is at /docs.

## Optional login, Claude and Supabase

Copy backend/.env.example to backend/.env. Never commit credentials. Restart the API after changes.

1. For single-user JWT login, run python credentials.py in backend and place the output plus ADMIN_EMAIL in .env. Access tokens last 12 hours. Login is required for PostgreSQL and external origins. Use HTTPS and rate-limit login at your host before public exposure.
2. Set ANTHROPIC_API_KEY and CLAUDE_MODEL to enable Claude for new sessions. Interview setup, supplied context and answers go to Anthropic and may incur costs. Follow-ups stream over SSE. Finishing generates scores, strengths, gaps and three suggested tasks. Without a key, local practice uses fixed question sets and self-review prompts. No AI scores are invented.
3. For Supabase use a dedicated empty database or isolated schema. Set DATABASE_URL to the server-side PostgreSQL connection string with the postgresql+psycopg driver, URL-encoded password and sslmode=require. Use a direct or session pooler connection as the table owner. Run **python -m alembic upgrade head** in backend before starting PostgreSQL mode. The migration enables row-level security on app tables with no public policies. Keep database access server-side. Switching databases starts a separate workspace. Existing SQLite history stays local.
4. SQLite initializes automatically. For future migrations on an existing initial SQLite schema, stamp 0001 with Alembic first. Back up before schema changes.
5. For separate deployment, set VITE_API_URL at frontend build time to the HTTPS backend origin without /api or trailing slash. Set FRONTEND_ORIGIN on the API to the exact frontend origin and ALLOWED_HOSTS to the API hostname. Host frontend/dist as a static site. Run uvicorn main:app --host 0.0.0.0 --port $PORT from backend after configuring authentication and migrations.

## Repository

Target remote is https://github.com/Suryaprakash0206/Ascend_project.git. Check existing remote history before pushing. Exclude .env, database files, virtual environments and node_modules. The ZIP includes dist for convenience. Git tracks the source and lockfile.
