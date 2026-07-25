const mongoose = require('mongoose');

const loginHistorySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  userName: String,
  role: String,
  loginTime: { type: Date, default: Date.now, expires: 2592000 },
  ipAddress: String, // IP Address
  deviceInfo: String, // Device Info (User-Agent)
  status: String // 'Success' or 'Logout'
});

module.exports = mongoose.model('LoginHistory', loginHistorySchema);