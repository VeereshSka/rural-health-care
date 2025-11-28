# 🏥 Rural Health Care System

<div align="center">

![Rural Health Care](https://img.shields.io/badge/Healthcare-Rural-green?style=for-the-badge)
![React](https://img.shields.io/badge/React-19.2.0-blue?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue?style=for-the-badge&logo=typescript)
![Electron](https://img.shields.io/badge/Electron-33.2.0-9FEAF9?style=for-the-badge&logo=electron)
![Flask](https://img.shields.io/badge/Flask-3.0-black?style=for-the-badge&logo=flask)
![SQLite](https://img.shields.io/badge/SQLite-Database-blue?style=for-the-badge&logo=sqlite)
![Gemini AI](https://img.shields.io/badge/Gemini-AI-orange?style=for-the-badge&logo=google)

**An AI-Powered Desktop & Web Application for Rural Healthcare Management**

🖥️ **Desktop App** | 🌐 **Web App** | ⚡ **Single Command Setup**

</div>

---

## 🚀 Quick Start (Single Command!)

```powershell
# First time setup (run once)
npm run setup

# Run as Desktop Application
npm run desktop

# Run as Web Application
npm run web
```

**Or use the batch files:**
- `setup.bat` - First time setup
- `start-desktop.bat` - Launch Desktop App
- `start-web.bat` - Launch Web App

---

## 📋 About The Project

This is a **Mini Project** developed for academic purposes at **Shaydri College of Engineering, Mangalore**.

The Rural Health Care System is an innovative healthcare management application designed specifically for rural areas. Available as both a **Desktop Application** (Electron) and **Web Application**, it provides flexibility while leveraging **Google's Gemini AI** to provide intelligent diagnosis assistance, prognosis prediction, and hospital/pharmacy locator services to improve healthcare accessibility in underserved regions.

### 👨‍💻 Developer

**Veeresh**  
AIML Student, Shaydri College of Engineering, Mangalore

---

## ✨ Features

### 🤖 AI-Powered Features
- **AI Diagnosis Assistant** - Get preliminary diagnosis based on symptoms using Gemini AI
- **Prognosis Predictor** - Predict patient outcomes with AI analysis
- **Hospital Locator** - Find nearby hospitals and healthcare facilities with AI

### 📊 Core Features
- **Dashboard & Analytics** - View admission trends, statistics, and critical alerts
- **Patient Management** - Complete CRUD operations for patient records and vitals
- **Doctor Management** - Manage healthcare provider information by location
- **Appointment Scheduling** - Book, reschedule, and manage appointments
- **Pharmacy Inventory** - Track medicines, stock levels, and expiry dates
- **Hospital Payments** - Handle payment processing and invoices
- **User Authentication** - Secure login and signup with JWT tokens
- **Multi-Location Support** - Manage facilities in Mangalore and Shivamogga

---

## 🛠️ Tech Stack

### Frontend
| Technology | Version | Purpose |
|------------|---------|---------|
| Electron | 33.2 | Desktop App Framework |
| React | 19.2 | UI Library |
| TypeScript | 5.8 | Type Safety |
| Vite | 6.2 | Build Tool |
| Tailwind CSS | CDN | Styling |

### Backend
| Technology | Version | Purpose |
|------------|---------|---------|
| Flask | 3.0 | Web Framework |
| SQLAlchemy | 3.1 | ORM |
| SQLite | 3 | Database |
| Flask-CORS | 4.0 | CORS Support |
| Flask-Migrate | 4.0 | Migrations |

### AI Integration
| Technology | Purpose |
|------------|---------|
| Google Gemini AI | Diagnosis & Prognosis |

---

## 📁 Project Structure

```
rural-health-care/
├── 📂 electron/                # Electron Main Process
│   ├── main.js                # Main process entry
│   ├── preload.js             # Preload script
│   └── electron.d.ts          # TypeScript definitions
│
├── 📂 assets/                  # App icons and resources
│   ├── icon.ico               # Windows icon
│   ├── icon.icns              # macOS icon
│   └── icon.png               # Linux icon
│
├── 📂 backend/                 # Flask Backend
│   ├── app/
│   │   ├── __init__.py        # App factory
│   │   ├── models.py          # Database models
│   │   ├── seed_data.py       # Initial data
│   │   └── routes/            # API endpoints
│   │       ├── patients.py    # Patient CRUD
│   │       ├── doctors.py     # Doctor CRUD
│   │       ├── appointments.py
│   │       ├── pharmacy.py
│   │       ├── auth.py        # Authentication
│   │       ├── ai_services.py # Gemini AI
│   │       └── dashboard.py   # Analytics
│   ├── config.py
│   ├── run.py                 # Start server
│   ├── requirements.txt
│   └── .env
│
├── 📂 components/              # React Components
│   ├── Dashboard.tsx
│   ├── Patients.tsx
│   ├── Doctors.tsx
│   ├── Appointments.tsx
│   ├── Pharmacy.tsx
│   ├── DiagnosisAssistant.tsx
│   ├── PrognosisPredictor.tsx
│   └── ...
│
├── 📂 services/
│   ├── api.ts                 # Backend API client
│   └── geminiService.ts       # Direct Gemini API
│
├── App.tsx
├── types.ts
├── package.json
└── .env.local
```

---

## 🚀 Getting Started

### Prerequisites

| Software | Version | Download |
|----------|---------|----------|
| Node.js | v18+ | [nodejs.org](https://nodejs.org/) |
| Python | v3.10+ | [python.org](https://python.org/) |
| pip | Latest | Comes with Python |

---

## 📦 Installation & Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/VeereshSka/rural-health-care.git
cd rural-health-care
```

### Step 2: One-Command Setup (Recommended)

**Option A: Double-click Setup**
```
Double-click: setup.bat
```

**Option B: Command Line Setup**
```powershell
npm run setup
```

This single command will:
- ✅ Install all Node.js dependencies
- ✅ Create Python virtual environment
- ✅ Install all Python dependencies

---

## ▶️ Running the Application

### 🖥️ Desktop Application (Single Command!)

**Option A: Double-click**
```
Double-click: start-desktop.bat
```

**Option B: Command Line**
```powershell
npm run desktop
```

This single command starts:
- ✅ Backend Flask server (http://localhost:5000)
- ✅ Frontend Vite server (http://localhost:3000)
- ✅ Electron Desktop Application

---

### 🌐 Web Application (Single Command!)

**Option A: Double-click**
```
Double-click: start-web.bat
```

**Option B: Command Line**
```powershell
npm run web
```

This single command starts:
- ✅ Backend Flask server (http://localhost:5000)
- ✅ Frontend Vite server (http://localhost:3000)
- ✅ Open browser to http://localhost:3000

---

### ⚙️ Manual Setup (Alternative)

<details>
<summary>Click to expand manual setup instructions</summary>

#### Setup Backend (Flask + SQLite)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

#### Setup Frontend (React + Vite)

```powershell
cd ..
npm install
```

#### Run Backend

```powershell
cd backend
.\venv\Scripts\Activate.ps1
python run.py
```

#### Run Frontend

```powershell
npm run dev
```

</details>

---

## 📦 Building Desktop Installers

### Build for Windows

```powershell
npm run dist:win
```

This creates:
- `release/Rural Medical Care System-1.0.0-x64.exe` (NSIS installer)
- `release/Rural Medical Care System-1.0.0-x64-portable.exe` (Portable version)

### Build for macOS

```bash
npm run dist:mac
```

### Build for Linux

```bash
npm run dist:linux
```

### Build for All Platforms

```bash
npm run dist
```

---

## 🔐 Default Login Credentials

| Role | Email | Password |
|------|-------|----------|
| 👨‍💼 Admin | admin@ruralcare.org | admin123 |
| 🧑‍🌾 Citizen | Sign up from the app | OTP/password chosen during sign-up |

Citizen accounts are self-service so field teams can register villagers without calling HQ. Admins can view every citizen enrollment inside the dashboard. The backend seed adds `savitha.gowda@ruralcare.org / citizen123` for quick demos.

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login & get JWT token |
| GET | `/api/auth/profile` | Get user profile |

### Patients
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/patients` | Get all patients |
| GET | `/api/patients/:id` | Get patient by ID |
| POST | `/api/patients` | Create patient |
| PUT | `/api/patients/:id` | Update patient |
| DELETE | `/api/patients/:id` | Delete patient |
| PUT | `/api/patients/:id/vitals` | Update vitals |

### Doctors
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/doctors` | Get all doctors |
| GET | `/api/doctors/specialties` | Get specialties list |
| POST | `/api/doctors` | Create doctor |
| PUT | `/api/doctors/:id/status` | Update status |

### AI Services
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/diagnosis` | Get AI diagnosis |
| POST | `/api/ai/prognosis` | Get AI prognosis |
| POST | `/api/ai/nearby-facilities` | Find hospitals |

---

## 📜 Available Scripts

| Command | Description |
|---------|-------------|
| `npm install` | Install frontend dependencies |
| `npm run dev` | Start frontend dev server |
| `npm run build` | Build for production |
| `pip install -r requirements.txt` | Install backend dependencies |
| `python run.py` | Start backend server |

---

## 🎓 Academic Information

| Field | Details |
|-------|---------|
| **Project Type** | Mini Project |
| **Course** | AI & Machine Learning |
| **Institution** | Shaydri College of Engineering, Mangalore |
| **Developer** | Veeresh |
| **Year** | 2025 |

---

## 🔧 Troubleshooting

### Backend Issues

**Virtual Environment Activation Error (PowerShell):**
```powershell
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

**Module Not Found:**
```bash
pip install -r requirements.txt
```

**Reset Database:**
```powershell
Remove-Item backend\instance\rural_health.db
python run.py
```

### Frontend Issues

**CORS Error:** Make sure backend is running on port 5000

**Port Already in Use:** The app will automatically use the next available port

---

## 📄 License

This project is created for educational/academic purposes.

---

## 🙏 Acknowledgements

- Google Gemini AI for powering the intelligent features
- Flask and React communities for excellent frameworks
- Shaydri College of Engineering for academic guidance

---

<div align="center">

**Made with ❤️ by Veeresh**

*Shaydri College of Engineering, Mangalore*

**🎓 Mini Project 2025 | AI & Machine Learning**

</div>
