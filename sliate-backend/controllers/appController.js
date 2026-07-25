// controllers/appController.js
const Application = require('../models/Application');

exports.submitApplication = async (req, res) => {
    try {
        // Frontend eken ena data tika gannawa
        const { nic, targetATI, departments } = req.body;
        
        let parsedDepartments = [];
        let parsedDepartmentSubjects = [];

        if (departments) {
            try { parsedDepartments = JSON.parse(departments); } catch (e) { parsedDepartments = [departments]; }
        }
        if (req.body.departmentSubjects) {
            try { parsedDepartmentSubjects = JSON.parse(req.body.departmentSubjects); } catch (e) {}
        }

        // 1. CV PDF eka upload welada balanawa
        if (!req.file) {
            return res.status(400).json({ message: "Please upload your CV (PDF format)." });
        }

        // 2. Base reference number
        const baseNum = 'APP-' + Math.floor(1000 + Math.random() * 9000);
        let referenceNumbers = [];
        let createdApps = [];

        // 3. Check if the user has already applied to this campus
        const existingApp = await Application.findOne({
            nic: nic,
            targetATI: targetATI
        });

        if (existingApp) {
            return res.status(400).json({ message: `You have already applied to ${targetATI} using this NIC. Only one application is allowed per campus.` });
        }

        // 4. Split by department
        for (const dept of parsedDepartments) {
            const deptSubjects = parsedDepartmentSubjects.filter(ds => ds.department === dept);
            const refNo = `${baseNum}-${dept}`;
            
            const newApp = new Application({
                ...req.body,
                departments: [dept],
                departmentSubjects: deptSubjects,
                cvFile: req.file.filename,
                referenceNumber: refNo
            });

            createdApps.push(newApp);
            referenceNumbers.push({ department: dept, ref: refNo });
        }

        // 4. Save all created applications
        await Promise.all(createdApps.map(app => app.save()));

        res.status(201).json({ 
            message: "Application submitted successfully!",
            referenceNumbers: referenceNumbers
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Error submitting application" });
    }
};

// ... (getApplicationsForHOD saha getApplicationsForRegistrar kalin widihatama thiyanna, ewa wenas karanna epa) ...
// ... (getApplicationsForHOD eka kalin widihatama thiyanna) ...
// --- ALUTH KALLA: HOD ge department ekata vitharak data dima ---
// controllers/appController.js

// 1. HOD ta data dena function eka
exports.getApplicationsForHOD = async (req, res) => {
    try {
        const { department, ati } = req.user; // Token eken gannawa

        if (!department || !ati) {
            return res.status(400).json({ message: "Your ATI or department is not set." });
        }

        // Database eken hoyanawa HOD ge ATI ekatayi, Department ekatayi galapena ewa
        const applications = await Application.find({ 
            targetATI: ati,
            departments: department 
        }).sort({ createdAt: -1 });

        res.status(200).json(applications);
    } catch (error) {
        res.status(500).json({ message: "Error fetching applications" });
    }
};

// 2. REGISTRAR ta data dena function eka (ALUTH)
exports.getApplicationsForRegistrar = async (req, res) => {
    try {
        const { ati } = req.user; 

        if (!ati) {
            return res.status(400).json({ message: "Your ATI is not set." });
        }

        // Registrar ta eyage ATI eke okkoma departments wala ewa penawa
        const applications = await Application.find({ 
            targetATI: ati 
        }).sort({ createdAt: -1 });

        res.status(200).json(applications);
    } catch (error) {
        res.status(500).json({ message: "Error fetching applications" });
    }
};

// Backend controller eke status update wena function eka meken replace karanna:

exports.updateApplicationStatus = async (req, res) => {
    try {
        // Frontend eken evana status ekayi, reason ekayi gannawa
        const { status, reason } = req.body; 
        const updateData = { status };
        
        // Reject karala hethuwa deela thiyenawa nam, eka updateData ekata danawa
        if (status === 'Rejected' && reason) {
            updateData.rejectionReason = reason;
        } else {
            // Reject nemei nam (Shortlist/Approve nam) reason eka blank karanawa
            updateData.rejectionReason = ''; 
        }

        const application = await Application.findByIdAndUpdate(
            req.params.id, 
            updateData, 
            { returnDocument: 'after' }
        );

        if (!application) {
            return res.status(404).json({ message: "Application not found" });
        }

        res.status(200).json(application);
    } catch (error) {
        console.error("Status Update Error:", error);
        res.status(500).json({ message: "Failed to update status" });
    }
};