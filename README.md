# FleetCare — modular Django + React

## Architecture
- users: custom User model, authentication, JWT routes and roles.
- jobs: JobType, catalogue, filters, pagination, garage job menu and seed command.
- vehicles: Vehicle, odometer validation and dynamic due calculations.
- records: ServiceRecord, booking, cancellation, workshop queue, status transitions and dashboard.
- fleetcare: settings, root URL routing and shared response/role helpers.
- frontend: original React/Vite UI and API contract unchanged.

## Local setup (Windows PowerShell)
From the extracted FleetCare folder, terminal 1:
```powershell
cd backend
python -m venv env
.\env\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python manage.py migrate
python manage.py seed_jobs
python manage.py test
python manage.py runserver 8000
```
Terminal 2, from FleetCare:
```powershell
cd frontend
Copy-Item .env.example .env
npm ci
npm run dev
```
Open http://localhost:3000. Python 3.11–3.13 and Node 22 recommended.
Demo accounts: Devika / secret123 (owner), Suresh / secret123 (garage). Public demo only; never use real personal data.

## New GitHub repository and Render deployment
Create an empty repository, then from FleetCare:
```powershell
git init
git add .
git commit -m "Refactor FleetCare into modular Django apps"
git branch -M main
git remote add origin YOUR_NEW_REPOSITORY_URL
git push -u origin main
```
Create a NEW Render web service connected to the new repository (leave old deployment intact until verified).
- Python 3, main branch, root directory `backend`, Free instance.
- Build command: `pip install -r requirements.txt && python manage.py collectstatic --noinput`
- Start command: `bash start.sh`
- Environment: `DEBUG=False`, `SECRET_KEY` (generate a fresh secret), `PYTHON_VERSION=3.13.5`.
- Health check: `/api/jobs/`.
- Verify public API returns 48 jobs.
Create a new Render Static Site from the same repository:
- Root directory `frontend`, build `npm ci && npm run build`, publish `dist`.
- Environment: `VITE_API_BASE_URL` = new backend HTTPS origin (no trailing slash), `NODE_VERSION=22.16.0`.
- Rewrite `/*` to `/index.html`.
- Set `FRONTEND_URL` on backend to new frontend HTTPS origin (no trailing slash), redeploy backend.
- Verify catalogue, login, booking and collection. Free backend may sleep and SQLite changes may be lost on restart/redeploy.

## Database and verification
New initial migrations are included. Start with a fresh SQLite database; do not copy the old database into this project because app labels and tables changed. The original ZIP remains your backup. Demo seed recreates sample data; existing personal records are not migrated. No .git, virtualenv, node_modules, secrets or database included.
Backend checks, migrations, seed, collectstatic and two automated API integration tests passed in the preparation environment. The frontend is unchanged; install platform-native dependencies and build locally before deploying. Live deployment of this new version has not yet been performed.
