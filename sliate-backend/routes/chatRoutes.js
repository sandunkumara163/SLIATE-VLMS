const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');

// Define the POST route for /api/chat
router.post('/', chatController.handleChat);

module.exports = router;
