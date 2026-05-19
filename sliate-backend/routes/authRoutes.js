const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const Lecturer = require('../models/Lecturer');
const Application = require('../models/Application');
const AtiBranch = require('../models/AtiBranch');
const settingsController = require('../controllers/settingsController');
const multer = require('multer');
const path = require('path');

// ========================================================
// File extension eka (e.g., .pdf) makinne nathi wenna 
// diskStorage pawichi karala save karana kramaya
// ========================================================
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/'); // Save wena folder eka
    },
    filename: function (req, file, cb) {
        // Original file eke extension eka aran eka agata ekathu karanawa
        cb(null, 'gazette-' + Date.now() + path.extname(file.originalname)); 
    }
});

const upload = multer({ storage: storage });

// Routes tika kalin widihatama
router.get('/settings/gazette', settingsController.getSettings);
router.put('/settings/gazette', upload.single('gazettePdf'), settingsController.updateSettings);

router.post('/login', authController.login); // Login wenna
router.post('/register', authController.createTestUser); // Test user kenek hadanna

// Get all users (Admin ta balanna)
router.get('/users', async (req, res) => {
  try {
    const users = await Lecturer.find().select('-password'); 
    res.status(200).json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: "Server error while fetching users" });
  }
});

// 1. Delete User
router.delete('/users/:id', async (req, res) => {
  try {
    await Lecturer.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting user' });
  }
});

// 2. Suspend / Activate User (Disable/Enable)
router.put('/users/:id/toggle-status', async (req, res) => {
  try {
    const user = await Lecturer.findById(req.params.id);
    user.isActive = !user.isActive; // True nam False karanawa, False nam True karanawa
    await user.save();
    res.status(200).json({ message: `User ${user.isActive ? 'Activated' : 'Suspended'} successfully`, user });
  } catch (error) {
    res.status(500).json({ message: 'Error updating user status' });
  }
});

// 3. Edit User Details
router.put('/users/:id', async (req, res) => {
  try {
    const { name, email, role, ati, department } = req.body;
    const updatedUser = await Lecturer.findByIdAndUpdate(
      req.params.id, 
      { name, email, role, ati, department }, 
      { returnDocument: 'after' } 
    );
    res.status(200).json(updatedUser);
  } catch (error) {
    res.status(500).json({ message: 'Error updating user details' });
  }
});

// Get all applications (Admin ta balanna)
router.get('/applications', async (req, res) => {
  try {
    const apps = await Application.find(); 
    res.status(200).json(apps);
  } catch (error) {
    console.error("Error fetching applications:", error);
    res.status(500).json({ message: "Server error while fetching applications" });
  }
});

// =========================================================
// ALUTH KALLA: Update Application Status (Approve/Reject/Shortlist)
// Meken kelinma authController eke thiyena function eka call wenawa
// =========================================================
router.put('/applications/:id/status', authController.updateApplicationStatus);

// ==========================================
// ATI BRANCHES API ROUTES
// ==========================================

// 1. Get all ATI Branches
router.get('/atis', async (req, res) => {
  try {
    const atis = await AtiBranch.find();
    res.status(200).json(atis);
  } catch (error) {
    res.status(500).json({ message: "Error fetching ATIs" });
  }
});

// 2. Add a new ATI Branch
router.post('/atis', async (req, res) => {
  try {
    const newAti = new AtiBranch(req.body);
    await newAti.save();
    res.status(201).json({ message: "ATI Branch created successfully", newAti });
  } catch (error) {
    res.status(500).json({ message: "Error creating ATI Branch. Name might already exist." });
  }
});

// 3. Edit ATI Branch
router.put('/atis/:id', async (req, res) => {
  try {
    const updatedAti = await AtiBranch.findByIdAndUpdate(
      req.params.id, 
      req.body, 
      { returnDocument: 'after' }
    );
    res.status(200).json({ message: "ATI Branch updated successfully", updatedAti });
  } catch (error) {
    res.status(500).json({ message: "Error updating ATI Branch" });
  }
});

// 4. Delete ATI Branch
router.delete('/atis/:id', async (req, res) => {
  try {
    await AtiBranch.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: "ATI Branch deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting ATI Branch" });
  }
});

// 5. Toggle ATI Status (Active/Inactive)
router.put('/atis/:id/toggle', async (req, res) => {
  try {
    const ati = await AtiBranch.findById(req.params.id);
    ati.isActive = !ati.isActive;
    await ati.save();
    res.status(200).json({ message: "ATI status updated", ati });
  } catch (error) {
    res.status(500).json({ message: "Error updating ATI status" });
  }
});

// WADA GATHMA DE: Export eka yata matama thiyenna ona
module.exports = router;