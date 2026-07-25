const mongoose = require('mongoose');

const registrarTodoSchema = new mongoose.Schema({
    task: { type: String, required: true },
    completed: { type: Boolean, default: false },
    category: { type: String, enum: ['Registration', 'Transcript', 'Academic', 'Other'], default: 'Other' },
    ati: { type: String, required: true } // to tie it to a specific ATI branch
}, { timestamps: true });

module.exports = mongoose.model('RegistrarTodo', registrarTodoSchema);
