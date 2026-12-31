# WebShield

**AI-Powered Web Application Vulnerability Assessment and Security Management Platform**

WebShield is a cybersecurity platform designed to help website owners assess their web application security through automated, non-destructive vulnerability checks. It provides security findings, severity classifications, remediation recommendations, security scores, and AI-assisted explanations.

## Live Application

- **Frontend:** https://webshield-frontend-kupk.onrender.com
- **Backend API:** [Add your WebShield backend Render URL]
- **API Documentation:** [Add your backend Render URL]/docs

## Features

- **User Authentication:** Secure registration and login with Argon2 password hashing and JWT authentication.
- **Website Management:** Add and manage websites with domain ownership verification.
- **Automated Security Scanning:** Perform authorized, non-destructive security assessments.
- **Vulnerability Detection:** Check for security weaknesses such as missing HTTP security headers, SSL/TLS configuration issues, insecure cookie attributes, unsafe redirects, and server information disclosure.
- **Security Findings:** View detected issues with severity levels, evidence, and remediation recommendations.
- **Security Dashboard:** Monitor websites, scan activity, findings, and security information.
- **AI Security Assistant:** Get understandable explanations and remediation guidance based on available security findings.
- **Scan History:** Review previous security assessments.
- **PDF Reports:** Generate downloadable security assessment reports.
- **Scan Progress:** Track scanning progress and current scan stages.

## Technology Stack

### Frontend
- React.js
- Vite
- JavaScript
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide React
- Three.js

### Backend
- Python
- FastAPI
- SQLAlchemy
- Uvicorn
- PyJWT
- Argon2

### Database
- PostgreSQL

### AI Integration
- Google Gemini API

### Deployment and Tools
- Render
- Git
- GitHub
- Visual Studio Code

## Project Architecture

```text
WebShield/
│
├── backend/
│   ├── main.py
│   ├── database.py
│   ├── models.py
│   ├── schemas.py
│   ├── security.py
│   ├── scanner/
│   ├── requirements.txt
│   └── ...
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── ...
│   ├── package.json
│   └── ...
│
├── .gitignore
└── README.md
```

*The directory listing is a simplified overview of the project.*

## Local Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/surjyatapa04/WebShield.git
cd WebShield
```

### 2. Backend Setup

Create and activate a virtual environment:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r backend/requirements.txt
```

Create a `.env` file in the project root and configure the required environment variables.

```env
DB_USER=your_database_user
DB_PASSWORD=your_database_password
DB_HOST=localhost
DB_PORT=5432
DB_NAME=webshield

JWT_SECRET_KEY=your_secure_secret
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite

CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Start the backend:

```powershell
python -m uvicorn backend.main:app --reload
```

Backend: `http://127.0.0.1:8000`

API documentation: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal:

```powershell
cd frontend
npm install
```

Create a frontend `.env` file:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

Start the frontend:

```powershell
npm run dev
```

Frontend: `http://localhost:5173`

## Security Considerations

WebShield incorporates security-focused design principles:

- Authentication using securely hashed passwords and JWT.
- Domain ownership verification before authorized scanning.
- Protection against Server-Side Request Forgery (SSRF).
- Restrictions against scanning private and non-public network addresses.
- Non-destructive security assessment techniques.
- Findings and recommendations based on available scan evidence.
- Environment variables for sensitive configuration and API credentials.

**Important:** WebShield is intended only for websites owned by the user or for which explicit authorization to perform security testing has been obtained.

## Deployment

WebShield is deployed using Render.

- Frontend: Render Static Site.
- Backend: Render Web Service.
- Database: Render PostgreSQL.

The frontend communicates with the backend through its configured API URL. Backend CORS settings restrict browser access to the configured frontend origins.

## Limitations

- Automated checks do not identify every possible web application vulnerability.
- Results depend on the target website's accessibility and the checks implemented.
- WebShield is not a replacement for a professional penetration test or comprehensive security audit.
- AI-generated explanations are intended as assistance and should be reviewed before applying security changes.

## Future Improvements

- Expand OWASP-aligned security assessment coverage.
- Improve scan scheduling and monitoring.
- Enhance security analytics and reporting.
- Expand remediation guidance and vulnerability prioritization.

## Author

**Surjyatapa Samanta**

B.Tech Computer Science and Engineering (AI & ML)

GitHub: https://github.com/surjyatapa04

LinkedIn: https://www.linkedin.com/in/surjyatapa-samanta-858894318/

---

*WebShield — Making Web Security More Understandable and Accessible.*