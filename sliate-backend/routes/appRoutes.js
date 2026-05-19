// routes/appRoutes.js
const express = require('express');
const router = express.Router();
const appController = require('../controllers/appController');
const { verifyToken } = require('../middleware/authMiddleware');
const multer = require('multer');
const path = require('path');

// --- MULTER SETUP: PDF files save karana widiha ---
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/'); // Ara hadapu uploads folder eka
    },
    filename: function (req, file, cb) {
        // File ekata unique namak denawa (e.g., 16900000_cv.pdf)
        cb(null, Date.now() + '_' + file.originalname); 
    }
});

const upload = multer({ 
    storage: storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === "application/pdf") {
            cb(null, true);
        } else {
            cb(new Error("Only PDF format is allowed!"), false);
        }
    }
});

// --- ROUTES ---
// ALUTH: .single('cvFile') kiyana eka add kara
router.post('/submit', upload.single('cvFile'), appController.submitApplication);

router.get('/hod-applications', verifyToken, appController.getApplicationsForHOD); 

// routes/appRoutes.js eke yatinma meka danna:
router.get('/registrar-applications', verifyToken, appController.getApplicationsForRegistrar);

module.exports = router;