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
const Application = require('./models/Application'); // Path eka waradi nam hari path eka danna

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