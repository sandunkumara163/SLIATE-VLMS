const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, // Target user (e.g. Admin)
    role: { type: String, enum: ['admin', 'hod', 'registrar', 'lecturer'], required: true }, // Or broadcast to role
    message: { type: String, required: true },
    type: { type: String, default: 'info' }, // 'info', 'warning', 'success', 'error'
    isRead: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
