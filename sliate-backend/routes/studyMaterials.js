const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const StudyMaterial = require('../models/StudyMaterial');

// Configure Multer for local storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(__dirname, '../uploads/materials');
    if (!fs.existsSync(dir)){
        fs.mkdirSync(dir, { recursive: true });
    }
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    // Generate a unique filename: timestamp-originalName
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname.replace(/\s+/g, '-'));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
  fileFilter: (req, file, cb) => {
    // Accept pdf, ppt, pptx, doc, docx, xls, xlsx
    const allowedTypes = /pdf|ppt|pptx|msword|officedocument.wordprocessingml.document|xls|xlsx|officedocument.spreadsheetml.sheet/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      return cb(null, true);
    } else {
      cb(new Error('Only PDFs, Word, Excel, and PowerPoint files are allowed!'));
    }
  }
});

// POST: Upload a new study material
router.post('/', upload.single('file'), async (req, res) => {
  try {
    const { title, subject, lecturerId } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ error: 'Please upload a file' });
    }

    const fileUrl = `/uploads/materials/${req.file.filename}`;

    const newMaterial = new StudyMaterial({
      title,
      subject,
      lecturerId,
      fileUrl,
      originalName: req.file.originalname
    });

    await newMaterial.save();
    res.status(201).json(newMaterial);
  } catch (err) {
    console.error('Error uploading material:', err);
    res.status(500).json({ error: err.message || 'Server error uploading file' });
  }
});

// GET: Fetch study materials for a specific lecturer
router.get('/:lecturerId', async (req, res) => {
  try {
    const materials = await StudyMaterial.find({ lecturerId: req.params.lecturerId })
      .sort({ uploadDate: -1 });
    res.status(200).json(materials);
  } catch (err) {
    console.error('Error fetching materials:', err);
    res.status(500).json({ error: 'Server error fetching materials' });
  }
});

// DELETE: Delete a study material
router.delete('/:id', async (req, res) => {
  try {
    const material = await StudyMaterial.findById(req.params.id);
    if (!material) {
      return res.status(404).json({ error: 'Material not found' });
    }

    // Attempt to delete file from local storage
    const filePath = path.join(__dirname, '..', material.fileUrl);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await StudyMaterial.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Material deleted successfully' });
  } catch (err) {
    console.error('Error deleting material:', err);
    res.status(500).json({ error: 'Server error deleting material' });
  }
});

module.exports = router;
