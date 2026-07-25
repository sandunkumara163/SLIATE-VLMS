const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const User = require('../models/User');
const Application = require('../models/Application');
const AtiBranch = require('../models/AtiBranch');
const settingsController = require('../controllers/settingsController');
const Notification = require('../models/Notification');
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


// Login logs ගන්න Route එක
router.get('/login-logs', authController.getLoginLogs);
router.delete('/login-logs', authController.deleteLoginLogs);

// Get all users (Admin ta balanna)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().select('-password'); 
    res.status(200).json(users);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: "Server error while fetching users" });
  }
});

// 1. Delete User
router.delete('/users/:id', async (req, res) => {
  try {
    const { reason, hodName, ati, department } = req.body || {};
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });
    
    await Notification.create({
      role: 'admin',
      title: 'Lecturer Deleted',
      message: `Lecturer ${user.name} (${user.email}) was deleted by HOD ${hodName || 'Admin'} from ${ati || 'System'} - ${department || 'System'}. Reason: ${reason || 'Admin Action'}`,
      type: 'warning'
    });

    await User.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({ message: 'Error deleting user' });
  }
});

// 2. Suspend / Activate User (Disable/Enable)
router.put('/users/:id/toggle-status', async (req, res) => {
  try {
    const { reason, hodName, ati, department } = req.body || {};
    const user = await User.findById(req.params.id);
    user.isActive = !user.isActive; // True nam False karanawa, False nam True karanawa
    if (!user.isActive) {
      user.suspendReason = reason || '';
    } else {
      user.suspendReason = '';
    }
    await user.save();
    
    // Send notification if suspended
    if (!user.isActive) {
      await Notification.create({
        role: 'admin',
        title: 'Lecturer Suspended',
        message: `Lecturer ${user.name} (${user.email}) was suspended by HOD ${hodName || 'Admin'} from ${ati || 'System'} - ${department || 'System'}. Reason: ${reason || 'Admin Action'}`,
        type: 'warning'
      });
    }

    res.status(200).json({ message: `User ${user.isActive ? 'Activated' : 'Suspended'} successfully`, user });
  } catch (error) {
    console.error("Error updating user status:", error);
    res.status(500).json({ message: 'Error updating user status' });
  }
});

// 3. Edit User Details
router.put('/users/:id', async (req, res) => {
  try {
    const { name, email, role, ati, department } = req.body;
    const updatedUser = await User.findByIdAndUpdate(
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

// =========================================================
// ALUTH: Interview Management Endpoint
// =========================================================
router.put('/applications/:id/interview', authController.updateInterviewStatus);
router.put('/applications/:id/interview-schedule', authController.updateInterviewSchedule);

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