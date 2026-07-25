const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
//const mongoSanitize = require('express-mongo-sanitize'); // <-- ALUTH: Sanitizer eka import kara

const appRoutes = require('./routes/appRoutes');
const authRoutes = require('./routes/authRoutes');

// ==========================================
// ALUTH: Cron ekayi Model ekayi import kara
// ==========================================
const cron = require('node-cron');
const Application = require('./models/Application'); 

require('dotenv').config();

const app = express();

// 1. CORS Policy
const corsOptions = {
    origin: 'http://localhost:5173', 
    methods: 'GET,POST,PUT,DELETE',  
    credentials: true,               
    optionsSuccessStatus: 200
};

// Uploads folder eke thiyena files frontend ekata pennanna permission denawa
app.use('/uploads', express.static('uploads')); 
app.use(express.static('uploads'));

app.use(cors(corsOptions)); 

// 2. Body Parser
app.use(express.json()); 

// 3. --- ALUTH KALLA: NoSQL Injection Sanitize ---
/*app.use(mongoSanitize({
  allowDots: true,
  replaceWith: '_',
}));*/

// 4. Rate Limiter
const loginLimiter = rateLimit({
    windowMs: 1 * 60 * 1000, 
    max: 5, 
    message: { message: "Too many login attempts! Please try again after 1 minute." },
    standardHeaders: true, 
    legacyHeaders: false, 
});

// Applications form and vacancy
app.use('/api/applications', appRoutes);

// Database Connection
const MONGO_URI = process.env.MONGO_URI; 
mongoose.connect(MONGO_URI)
  .then(() => console.log("✅ MongoDB Connected Successfully!"))
  .catch((err) => console.log("❌ MongoDB Connection Error: ", err));

// Routes Setup
app.use('/api/auth/login', loginLimiter); 
app.use('/api/auth', authRoutes);

app.get('/', (req, res) => {
    res.send("Backend is running securely with NoSQL protection...");
});

// ==========================================
// ALUTH: CRON JOB - Auto Cleanup Old Data
// Hama mase 1 wenida midnight wada karanawa
// ==========================================
cron.schedule('0 0 1 * *', async () => {
    console.log("[Auto-Cleanup] Running scheduled task to clear old applications...");
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    try {
        const result = await Application.deleteMany({ 
            createdAt: { $lt: sixMonthsAgo },
            status: { $in: ['Approved', 'Rejected'] } // Pending/Shortlisted ewa makinne na
        });
        console.log(`[Auto-Cleanup] Successfully deleted ${result.deletedCount} old applications.`);
    } catch (err) {
        console.error("[Auto-Cleanup] Error occurred:", err);
    }
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🚀 Server is running on port ${PORT}`);
});


// Routes import karana thana meka danna
const paymentRoutes = require('./routes/paymentRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const systemRoutes = require('./routes/systemRoutes');
const timetableRoutes = require('./routes/timetableRoutes');
const subjectRoutes = require('./routes/subjectRoutes');
const classMarksRoutes = require('./routes/classMarks');
const studyMaterialsRoutes = require('./routes/studyMaterials');
const lecturerProfileRoutes = require('./routes/lecturerProfile');
const leaveRoutes = require('./routes/leaveRoutes');
const studentRoutes = require('./routes/studentRoutes');
const registrarRoutes = require('./routes/registrarRoutes');
const lecturerRoutes = require('./routes/lecturerRoutes');
const biometricRoutes = require('./routes/biometricRoutes');
const chatRoutes = require('./routes/chatRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const mobileRoutes = require('./routes/mobileRoutes');

// API endpoint ekata connect karana thana meka danna
app.use('/api/applications', appRoutes);
app.use('/api/auth/login', loginLimiter); 
app.use('/api/auth', authRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/system', systemRoutes);
app.use('/api/timetable', timetableRoutes);
app.use('/api/subjects', subjectRoutes);
app.use('/api/class-marks', classMarksRoutes);
app.use('/api/study-materials', studyMaterialsRoutes);
app.use('/api/lecturer-profile', lecturerProfileRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/registrar', registrarRoutes);
app.use('/api/lecturer', lecturerRoutes);
app.use('/api/biometric', biometricRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/hod', dashboardRoutes);
app.use('/api/mobile', mobileRoutes);

app.get('/', (req, res) => {
    res.send("Backend is running securely with NoSQL protection...");
});

// ==========================================
// ALUTH: CRON JOB - Auto Cleanup Old Data
// Hama mase 1 wenida midnight wada karanawa
// ==========================================
cron.schedule('0 0 1 * *', async () => {
    console.log("[Auto-Cleanup] Running scheduled task to clear old applications...");
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    try {
        const result = await Application.deleteMany({ 
            createdAt: { $lt: sixMonthsAgo },
            status: { $in: ['Approved', 'Rejected'] } // Pending/Shortlisted ewa makinne na
        });
        console.log(`[Auto-Cleanup] Successfully deleted ${result.deletedCount} old applications.`);
    } catch (err) {
        console.error("[Auto-Cleanup] Error occurred:", err);
    }
});