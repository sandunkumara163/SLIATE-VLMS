# SLIATE VLMS (Virtual Learning Management System)

A comprehensive Virtual Learning Management System designed for the Sri Lanka Institute of Advanced Technological Education (SLIATE). This system facilitates academic and administrative operations, connecting Students, Lecturers, Registrars, and Heads of Departments (HOD) in a single integrated platform.

## 🚀 Features

- **Authentication & Authorization**: Secure login with JWT and role-based access control (Student, Lecturer, HOD, Registrar).
- **Academic Management**: Manage subjects, study materials, class marks, and timetables.
- **Attendance & Biometrics**: Track student and lecturer attendance with biometric integration capabilities.
- **Payment Management**: Automated calculation and tracking of lecturer payments based on attendance and hours.
- **Communication**: Integrated chat system, announcements, and email notifications.
- **Administrative Tools**: Manage leaves, lecturer profiles, student registrations, and applications.
- **AI Integration**: Powered by Google Gemini AI for smart features and assistance.
- **Automated Tasks**: Scheduled cron jobs for data cleanup and routine tasks.

## 🛠 Tech Stack

**Frontend:**
- React 19
- Vite
- Tailwind CSS
- React Router DOM
- Axios
- Recharts (Data Visualization)
- SweetAlert2 (Popups/Alerts)
- HTML2PDF & jsPDF (Report Generation)

**Backend:**
- Node.js
- Express.js
- MongoDB & Mongoose
- Google Generative AI (Gemini)
- JSON Web Token (JWT)
- bcryptjs (Password Hashing)
- node-cron (Task Scheduling)
- Nodemailer (Email Services)
- Multer (File Uploads)

## 📁 Project Structure

```text
sliate-vlms/
│
├── sliate-app/             # React Frontend Application
│   ├── src/                # UI Components, Pages, Assets
│   ├── public/             # Static Files
│   ├── package.json
│   └── tailwind.config.js
│
├── sliate-backend/         # Express Backend Application
│   ├── controllers/        # Business Logic
│   ├── models/             # Mongoose Schemas
│   ├── routes/             # API Routes
│   ├── middleware/         # Auth & Validation Middleware
│   ├── utils/              # Helper Functions
│   ├── uploads/            # Uploaded Files Directory
│   ├── index.js            # Server Entry Point
│   └── package.json
│
└── README.md               # Project Documentation
```

## ⚙️ Prerequisites

- **Node.js** (v18 or higher recommended)
- **MongoDB** (Local or Atlas)

## 💻 Installation & Setup

1. **Clone the repository**
   ```bash
   git clone <your-github-repo-url>
   cd "sliate vlms"
   ```

2. **Backend Setup**
   ```bash
   cd sliate-backend
   npm install
   ```
   - Create a `.env` file in the `sliate-backend` directory and add the necessary environment variables (e.g., `MONGO_URI`, `PORT`, `JWT_SECRET`, etc.).

3. **Frontend Setup**
   ```bash
   cd ../sliate-app
   npm install
   ```

## 🚀 Running the Application

To run the application locally, you need to start both the backend server and the frontend development server.

**1. Start the Backend Server:**
```bash
cd sliate-backend
npm run dev
```
*(Runs on http://localhost:5000)*

**2. Start the Frontend Server:**
```bash
cd sliate-app
npm run dev
```
*(Runs on http://localhost:5173)*

## 🛡️ Security Features
- **Rate Limiting**: Protects login endpoints from brute-force attacks.
- **Data Sanitization**: Prevents NoSQL injection attacks.
- **CORS Configuration**: Restricts API access to authorized frontend domains.

## 📝 License
This project is developed for educational and administrative purposes at SLIATE.
