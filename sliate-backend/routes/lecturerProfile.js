const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const User = require('../models/User');
const Application = require('../models/Application');

// Configure multer for profile pictures
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/profiles/');
  },
  filename: (req, file, cb) => {
    cb(null, `${req.params.id}-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only images are allowed!'));
    }
  }
});

// GET /api/lecturer-profile/:email
// Fetch CV data based on lecturer's email
router.get('/:email', async (req, res) => {
  try {
    const { email } = req.params;
    
    const lecturer = await User.findOne({ email });
    if (!lecturer) {
      return res.status(404).json({ message: 'Lecturer not found' });
    }

    const application = await Application.findOne({ email });
    
    res.json({
      lecturer,
      cvData: application || null
    });
  } catch (error) {
    console.error('Error fetching lecturer profile:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/lecturer-profile/:id/picture
// Upload and update profile picture
router.post('/:id/picture', upload.single('profilePicture'), async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const fileUrl = `/uploads/profiles/${req.file.filename}`;
    
    const updatedLecturer = await User.findByIdAndUpdate(
      id, 
      { profilePicture: fileUrl },
      { returnDocument: 'after' }
    );

    if (!updatedLecturer) {
      return res.status(404).json({ message: 'Lecturer not found' });
    }

    res.json({ message: 'Profile picture updated successfully', profilePicture: fileUrl });
  } catch (error) {
    console.error('Error uploading profile picture:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// PUT /api/lecturer-profile/update-cv
// Update CV Data (Application model)
router.put('/update-cv', async (req, res) => {
  try {
    const { email, firstName, lastName, phone, nic, address, district, highestQualification, specialization, university, experienceYears, experienceMonths } = req.body;
    
    // Check if the application exists based on the email
    const application = await Application.findOne({ email });
    if (!application) {
      return res.status(404).json({ message: 'Profile data not found' });
    }

    // Update the application fields (email is omitted)
    const updatedApplication = await Application.findOneAndUpdate(
      { email },
      { 
        firstName, lastName, phone, nic, address, district, 
        highestQualification, specialization, university, experienceYears, experienceMonths
      },
      { returnDocument: 'after' }
    );

    res.json({ message: 'Profile updated successfully', cvData: updatedApplication });
  } catch (error) {
    console.error('Error updating profile data:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
