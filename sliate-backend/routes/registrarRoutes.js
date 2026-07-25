const express = require('express');
const router = express.Router();
const RegistrarTodo = require('../models/RegistrarTodo');
const Student = require('../models/Student');

// Seed some initial Todos if none exist for this ATI
const seedTodos = async (ati) => {
    const count = await RegistrarTodo.countDocuments({ ati });
    if (count === 0) {
        const seedData = [
            { task: "Approve 1st Year Registrations", category: "Registration", ati },
            { task: "Process HNDIT Transcripts", category: "Transcript", ati },
            { task: "Update Academic Calendar", category: "Academic", ati },
            { task: "Verify HNDA Enrollments", category: "Registration", ati },
            { task: "Issue Semester Results", category: "Academic", ati }
        ];
        await RegistrarTodo.insertMany(seedData);
    }
};

// GET /api/registrar/stats
router.get('/stats', async (req, res) => {
    try {
        const ati = req.query.ati;
        if (!ati) return res.status(400).json({ message: "ATI is required" });

        await seedTodos(ati);

        // 1. Calculate KPIs based on Todos
        const pendingTodos = await RegistrarTodo.find({ ati, completed: false });
        let pendingRegistrations = 0;
        let transcriptRequests = 0;
        let academicUpdates = 0;

        pendingTodos.forEach(todo => {
            if (todo.category === 'Registration') pendingRegistrations++;
            if (todo.category === 'Transcript') transcriptRequests++;
            if (todo.category === 'Academic') academicUpdates++;
        });

        // 2. Calculate Chart Data based on Students
        const students = await Student.find({ ati });
        const deptCounts = {};
        students.forEach(s => {
            if (!deptCounts[s.department]) deptCounts[s.department] = 0;
            deptCounts[s.department]++;
        });

        const chartData = Object.keys(deptCounts).map(dept => ({
            name: dept,
            students: deptCounts[dept]
        }));

        res.json({
            kpi: {
                pendingRegistrations,
                transcriptRequests,
                academicUpdates
            },
            chartData
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
});

// GET /api/registrar/todos
router.get('/todos', async (req, res) => {
    try {
        const ati = req.query.ati;
        if (!ati) return res.status(400).json({ message: "ATI is required" });

        const todos = await RegistrarTodo.find({ ati, completed: false }).sort({ createdAt: -1 });
        res.json(todos);
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
});

// PUT /api/registrar/todos/:id
router.put('/todos/:id', async (req, res) => {
    try {
        const todo = await RegistrarTodo.findById(req.params.id);
        if (!todo) return res.status(404).json({ message: "Todo not found" });

        todo.completed = true;
        await todo.save();

        res.json({ message: "Task marked as completed", todo });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
});

module.exports = router;
