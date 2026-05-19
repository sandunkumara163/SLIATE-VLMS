// controllers/appController.js
const Application = require('../models/Application');

exports.submitApplication = async (req, res) => {
    try {
        // Frontend eken ena data tika gannawa
        const { nic, targetATI, department } = req.body;

        // 1. NIC, ATI, saha Department 3ma ekama thiyena application ekak kalin thiyenawada balanawa
        const existingApp = await Application.findOne({ 
            nic: nic, 
            targetATI: targetATI, 
            departments: department // departments array eke me department eka thiyenawada balanawa
        });

        if (existingApp) {
            return res.status(400).json({ message: `You have already applied for the ${department} department at ${targetATI} using this NIC.` });
        }

        // 2. CV PDF eka upload welada balanawa
        if (!req.file) {
            return res.status(400).json({ message: "Please upload your CV (PDF format)." });
        }

        // 3. Aluth application eka save karanawa
        const newApp = new Application({
            ...req.body,
            departments: [department], // Array ekak widihata save karanawa AdminDash eka break wenne nathi wenna
            cvFile: req.file.filename
        });

        await newApp.save();
        res.status(201).json({ message: "Application submitted successfully!" });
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
            { new: true }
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