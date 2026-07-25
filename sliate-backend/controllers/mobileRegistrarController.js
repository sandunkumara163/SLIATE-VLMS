const RegistrarTodo = require('../models/RegistrarTodo');
const Student = require('../models/Student');

exports.getMobileRegistrarDashboard = async (req, res) => {
    try {
        const role = String(req.user.role).toLowerCase();
        if (role !== 'register' && role !== 'registrar' && role !== 'admin') {
            return res.status(403).json({ success: false, message: "Forbidden: Access denied" });
        }

        // 1. Stats
        const pendingRegistrations = await RegistrarTodo.countDocuments({ category: 'Registration', completed: false });
        const transcriptRequests = await RegistrarTodo.countDocuments({ category: 'Transcript', completed: false });
        const academicUpdates = await RegistrarTodo.countDocuments({ category: 'Academic', completed: false });

        // 2. Enrollments Aggregation
        let enrollmentsAgg = await Student.aggregate([
            { $group: { _id: "$department", students: { $sum: 1 } } },
            { $sort: { students: -1 } }
        ]);

        let enrollments = enrollmentsAgg.map(agg => ({
            department: agg._id || 'General',
            students: agg.students
        }));

        // Graceful fallback for empty DB
        if (enrollments.length === 0) {
            enrollments = [
                { department: 'HNDIT', students: 0 },
                { department: 'HNDA', students: 0 },
                { department: 'HNDE', students: 0 }
            ];
        }

        // 3. To-Do List (Recent Action Items)
        const todoDocs = await RegistrarTodo.find({ completed: false })
            .sort({ createdAt: -1 })
            .limit(10);

        const todoList = todoDocs.map(todo => ({
            id: todo._id,
            task: todo.task,
            category: todo.category
        }));

        res.json({
            success: true,
            data: {
                stats: {
                    pendingRegistrations,
                    transcriptRequests,
                    academicUpdates
                },
                enrollments,
                todoList
            }
        });

    } catch (error) {
        console.error("Mobile Registrar Dashboard Error:", error);
        res.status(500).json({ success: false, error: "Failed to fetch dashboard summary" });
    }
};
