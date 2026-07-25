const Subject = require('../models/Subject');

// Get all subjects with optional filtering
exports.getSubjects = async (req, res) => {
    try {
        const { year, semester, department, ati } = req.query;
        const filter = {};
        if (year) filter.year = year;
        if (semester) filter.semester = semester;
        if (department) filter.department = department;
        if (ati) filter.ati = ati;

        const subjects = await Subject.find(filter).lean().sort({ year: 1, subjectName: 1 });
        
        // Dynamically calculate assignedLecturers by checking unique lecturers in Timetable
        const Timetable = require('../models/Timetable');
        for (let sub of subjects) {
            const uniqueLecturers = await Timetable.distinct('lecturerId', {
                subject: sub.subjectCode,
                department: sub.department,
                ati: sub.ati
            });
            sub.assignedLecturers = uniqueLecturers.length;
        }

        res.status(200).json(subjects);
    } catch (error) {
        console.error("Error fetching subjects:", error);
        res.status(500).json({ message: "Error fetching subjects" });
    }
};

// Add a new subject
exports.addSubject = async (req, res) => {
    try {
        const { subjectName, subjectCode, year, semester, requiredLecturers, totalSemesterHours, department, ati } = req.body;
        
        // Check if subject code already exists for this dept/ati
        const existingSubject = await Subject.findOne({ subjectCode, department, ati });
        if (existingSubject) {
            return res.status(400).json({ message: "Subject code already exists in this department." });
        }

        const newSubject = new Subject({
            subjectName,
            subjectCode,
            year,
            semester,
            requiredLecturers,
            totalSemesterHours,
            department,
            ati
        });

        await newSubject.save();
        res.status(201).json({ message: "Subject created successfully", subject: newSubject });
    } catch (error) {
        console.error("Error adding subject:", error);
        res.status(500).json({ message: "Error adding subject" });
    }
};

// Update a subject
exports.updateSubject = async (req, res) => {
    try {
        const { id } = req.params;
        const updatedSubject = await Subject.findByIdAndUpdate(
            id,
            req.body,
            { returnDocument: 'after', runValidators: true }
        );
        if (!updatedSubject) {
            return res.status(404).json({ message: "Subject not found" });
        }
        res.status(200).json({ message: "Subject updated successfully", subject: updatedSubject });
    } catch (error) {
        console.error("Error updating subject:", error);
        res.status(500).json({ message: "Error updating subject" });
    }
};

// Toggle permanent lecturer coverage
exports.togglePermanent = async (req, res) => {
    try {
        const { id } = req.params;
        const subject = await Subject.findById(id);
        if (!subject) {
            return res.status(404).json({ message: "Subject not found" });
        }
        
        subject.coveredByPermanent = !subject.coveredByPermanent;
        await subject.save();
        
        res.status(200).json({ message: "Subject permanent status toggled", subject });
    } catch (error) {
        console.error("Error toggling permanent status:", error);
        res.status(500).json({ message: "Error toggling status" });
    }
};

// Delete a subject
exports.deleteSubject = async (req, res) => {
    try {
        const { id } = req.params;
        const deletedSubject = await Subject.findByIdAndDelete(id);
        if (!deletedSubject) {
            return res.status(404).json({ message: "Subject not found" });
        }
        res.status(200).json({ message: "Subject deleted successfully" });
    } catch (error) {
        console.error("Error deleting subject:", error);
        res.status(500).json({ message: "Error deleting subject" });
    }
};
