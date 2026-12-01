# GardenLens 🌱

GardenLens is a lightweight image recognition mobile web application developed as a final year project for visitors of the Singapore Botanic Gardens. It helps visitors identify plants, flowers and architectural features using their mobile camera or uploaded images.

**Live application:** https://gardenlens.netlify.app

## Technologies and architecture

| Component | Technology | Hosting |
| --- | --- | --- |
| Frontend | React, Vite, JavaScript, CSS, React Router | Netlify |
| Backend | Node.js, Express, Multer | Render |
| Authentication, database and storage | Supabase Auth, PostgreSQL, Supabase Storage | Supabase |
| Recognition service | Python, FastAPI, TensorFlow Lite, OpenCV, Pillow, NumPy | Render |

The frontend uses Supabase for authentication and profile retrieval, Express for registration and privileged administrative operations, and FastAPI for image recognition.

## Current features

- Public homepage, navigation, camera capture and gallery upload.
- Registration, login and logout for Local and Tourist users.
- Plant Enthusiast applications with supporting credentials and portfolio; administrator approval required.
- Image cropping, blur detection, confidence checking and recognition results.
- User Admin dashboard, application approval/rejection, account suspension/unsuspension/deletion, and administrative activity logs.
- Rejected application history and account cleanup to support re-registration.

Favourites, recognition history, account details, feedback and trail games currently have placeholder pages on main. Platform Manager, story cards, sharing, quiz and other planned features are not yet established on main. Email notifications for administrative actions are deferred.

## Prerequisites

- [Git](https://git-scm.com/)
- [Node.js](https://nodejs.org/) 22.12+ (a supported LTS release recommended) and npm
- [Python](https://www.python.org/downloads/) 3.12.10 (matches the committed ML service version)
- [Visual Studio Code](https://code.visualstudio.com/) or another editor
- Authorized access to the shared GardenLens Supabase project and its configuration

Verify the installations:

```bash
git --version
node -v
npm -v
python --version
```

On macOS/Linux, use python3 if python is unavailable. Ensure the selected interpreter is Python 3.12.

## Step 1: Clone the repository

```bash
git clone https://github.com/WeiJie131/CSIT321-FYP.git
cd CSIT321-FYP
code .
```

If already cloned, synchronize your branch with main before starting new work, preserving any local changes.

## Step 2: Install frontend and backend dependencies

From the repository root:

```bash
npm ci
npm --prefix backend ci
```

## Step 3: Set up the ML service

### Windows (PowerShell)

From the repository root:

```powershell
cd ml-service
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
cd ..
```

### macOS / Linux

```bash
cd ml-service
python3 -m venv .venv
./.venv/bin/python -m pip install -r requirements.txt
cd ..
```

The trained model and class labels are already tracked in ml-service/models/. No model training is required to run the application. The startup script selects the virtual environment executable automatically; activation is not required.

## Step 4: Configure Supabase

Use the existing shared GardenLens Supabase project. No local MySQL server is required.

The current backend expects these tables in the public schema:

| Table | Purpose |
| --- | --- |
| profiles | User particulars, roles and account status |
| enthusiast_applications | Plant Enthusiast applications |
| rejected_enthusiast_applications | Archived rejected applications |
| admin_activity_logs | Account and administrative activity history |
| account_deletion_jobs | Account deletion progress and retries |

Supabase Auth manages authentication accounts and passwords. Do not create the obsolete public.users password_hash table.

The application also depends on database triggers, row-level security policies, administrative RPC functions, the account-status authentication hook, and the private enthusiast-credentials storage bucket. The bucket is intended for PDF, JPEG and PNG credentials up to 10 MB.

The complete database schema and migrations are not currently tracked in this repository. Ask the project database maintainer for the verified schema and settings if provisioning a new environment. Do not recreate or modify shared database objects just to run the application locally.

For the existing FYP configuration, email confirmation is disabled and new-user sign-up is enabled. Pending Plant Enthusiast accounts require approval before login. Do not change shared authentication settings without team agreement.

## Step 5: Configure environment variables

Create two local files. Obtain the project URL and appropriate API keys from the authorized project maintainer or Supabase project settings.

### Frontend: .env (repository root)

```dotenv
VITE_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
VITE_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
VITE_API_URL=http://localhost:5000
VITE_ML_API_URL=http://localhost:8000
```

In Vite development mode, API addresses are derived automatically from the browser hostname. Production builds use VITE_API_URL and VITE_ML_API_URL.

### Backend: backend/.env

```dotenv
PORT=5000
NODE_ENV=development
SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
SUPABASE_SERVICE_ROLE_KEY=YOUR_SECRET_OR_SERVICE_ROLE_KEY
FRONTEND_URL=http://localhost:5173
```

The variable names must match the source code, even when using the newer Supabase publishable and secret keys.

**Security:** Never place a secret/service-role key in a VITE_ variable or frontend code. Only authorized backend developers should receive privileged keys. Never commit actual .env files, credentials or administrator passwords. The repository's .gitignore excludes environment files and virtual environments.

## Step 6: Run all three services

From the repository root:

```bash
npm run dev
```

This starts all services in one terminal using concurrently.

| Service | Local URL |
| --- | --- |
| Frontend | http://localhost:5173 |
| Express backend | http://localhost:5000 |
| ML service | http://localhost:8000 |
| ML API documentation | http://localhost:8000/docs |
| ML health check | http://localhost:8000/health |

Open the frontend URL in your browser. Press Ctrl+C to stop the services.

The backend root endpoint should return:

```json
{
  "message": "GardenLens API is running",
  "database": "Supabase connected successfully"
}
```

The ML health endpoint should return:

```json
{
  "message": "Garden Lens API is working",
  "model_version": "v2"
}
```

For troubleshooting, individual services can be started in separate terminals from the repository root:

```bash
npm run dev:frontend
npm run dev:backend
npm run dev:ml
```

Use either the combined command or the individual commands, not both.

## Step 7: Test on a mobile phone

1. Connect your laptop and phone to the same Wi-Fi network.
2. Start the services with npm run dev.
3. Find your laptop's private IPv4 address (ipconfig on Windows, or your network settings on macOS/Linux).
4. Open http://YOUR_LAPTOP_IP:5173 on your phone.
5. If necessary, allow the development ports 5173, 5000 and 8000 through the firewall on the trusted private network.

The Express development CORS configuration currently permits 192.168.x.x frontend addresses; other private address ranges may require a coordinated configuration change.

Mobile browsers generally require HTTPS for live camera access. Gallery upload can be tested over local HTTP; use the deployed HTTPS application for live camera testing.

## Image recognition

The V2 TensorFlow Lite model accepts 224 × 224 RGB images. The API checks image size (10 MB maximum), corrects orientation, checks blur and returns the top three predictions. The current confidence threshold is 60%, and the blur threshold is 50.0.

Current labels:

- Others
- Z1.1_Tanglin_Gate
- Z1.2_Tembusu_Tree
- Z1.3_Holttum_Hall
- Z1.4_Frangipani
- Z1.5_Couroupita_Guianensis
- Z1.6_Vanda_Miss_Joaquim

The POST /predict endpoint accepts multipart form data with the field file. Possible recognition statuses are ok, not_sure and blurry.

## User Admin

Sign in using an authorized User Admin account and open Admin Dashboard from the sidebar. Administrator accounts are provisioned by authorized maintainers, not through public registration.

| Page | Route |
| --- | --- |
| Dashboard | /admin |
| Plant Enthusiast Applications | /admin/applications |
| Manage User Accounts | /admin/users |
| Activity Logs | /admin/activity-logs |

Administrative API requests use a Supabase bearer access token. The backend checks the current profile's role and active account status. Supporting credentials are accessed through temporary signed URLs. Use disposable test accounts when testing rejection or permanent deletion, especially on the shared database.

## Project structure

```text
CSIT321-FYP/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   └── server.js
├── ml-service/
│   ├── models/
│   ├── notebooks/
│   ├── test_images/
│   ├── main.py
│   ├── requirements.txt
│   ├── test_model.py
│   └── test_prediction.py
├── public/
├── scripts/
│   └── dev-ml.mjs
├── src/
│   ├── components/
│   ├── config/
│   ├── context/
│   ├── pages/
│   │   └── admin/
│   ├── services/
│   ├── styles/
│   ├── utils/
│   └── App.jsx
├── .gitignore
├── package.json
├── README.md
└── vite.config.js
```

## Production deployment

The following describes the intended existing hosting configuration. Confirm actual service settings with the deployment maintainer before changing them.

### Netlify (frontend)

- Base directory: repository root
- Build command: npm run build
- Publish directory: dist
- Configure VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_URL and VITE_ML_API_URL.
- VITE_API_URL: https://gardenlens-backend.onrender.com
- VITE_ML_API_URL: the existing deployed ML service HTTPS URL (obtain from the maintainer).
- public/_redirects supports React Router page refreshes.

### Render (Express backend)

- Root directory: backend
- Build command: npm ci
- Start command: npm start
- Set NODE_ENV=production, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY and FRONTEND_URL=https://gardenlens.netlify.app.
- Use Render's assigned PORT.

### Render (ML service)

- Root directory: ml-service
- Python version: 3.12.10
- Build command: pip install -r requirements.txt
- Start command: python -m uvicorn main:app --host 0.0.0.0 --port $PORT
- Set APP_ENV=production.
- Health check path: /health.

Do not use the local combined npm run dev command in production. Hosted services may take time to respond after inactivity.

## Testing and troubleshooting

| Issue | Check |
| --- | --- |
| ML virtual environment not found | Complete Step 3 and verify ml-service/.venv exists |
| Missing Node dependencies | Repeat Step 2 |
| Supabase connection failure | Verify backend/.env, project access and required schema |
| Login or registration fails | Check backend logs, account status and Supabase settings |
| Phone cannot connect | Check Wi-Fi, laptop IP, firewall and CORS |
| Camera unavailable on local phone | Use gallery upload or deployed HTTPS |
| Recognition fails | Check ML health endpoint, model files and API URL |
| Production route returns 404 | Check Netlify redirect configuration |

Before pushing changes, run npm run build and npm run lint, then manually test affected features. ML smoke-test scripts are available in ml-service/. A comprehensive automated frontend/backend test suite is not currently included.

## Team collaboration

Use your assigned development branch, synchronize with main before new work, review changes before merging, and coordinate database schema and deployment changes with the team. Avoid committing generated dependencies, virtual environments or secrets.

Repository: https://github.com/WeiJie131/CSIT321-FYP
