// controllers/authController.js
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Application = require('../models/Application');
const LoginHistory = require('../models/LoginHistory'); 
const sendEmail = require('../utils/emailService'); // <-- ALUTH: Email service eka import kala
const Notification = require('../models/Notification');

// Helper Function: Generate Employee ID dynamically
const generateEmpId = async (atiName, departmentName) => {
    const atiMap = {
        'ATI Kandy': 'KAN', 'ATI Colombo': 'COL', 'ATI Galle': 'GAL', 'ATI Kurunegala': 'KUR', 'ATI Dehiwala': 'DEH', 'ATI Jaffna': 'JAF', 'ATI Kegalle': 'KEG', 'ATI Badulla': 'BAD', 'ATI Trincomalee': 'TRI', 'ATI Anuradhapura': 'ANU', 'ATI Tangalle': 'TAN', 'ATI Nawalapitiya': 'NAW', 'ATI Gampaha': 'GAM', 'ATI Vavuniya': 'VAV', 'ATI Mannar': 'MAN', 'ATI Samanthurai': 'SAM', 'ATI Ratnapura': 'RAT'
    };
    const deptMap = {
        'HNDIT': 'IT', 'HNDA': 'ACC', 'HNDE': 'ENG', 'HNDM': 'MGT', 'HNDBA': 'BA', 'HNDTHM': 'THM', 'HND in English': 'ENG', 'HNDBSE': 'BSE', 'HNDPM': 'PM'
    };
    
    const atiCode = atiMap[atiName] || 'GEN';
    
    let deptCode = deptMap[departmentName];
    if (!deptCode) {
        if (departmentName) {
            let clean = departmentName.replace(/HND|HM| Dept/gi, '').replace(/[^A-Za-z]/g, '');
            if (clean.length === 0) clean = departmentName.replace(/[^A-Za-z]/g, '');
            deptCode = clean.toUpperCase().substring(0, 3);
            if (!deptCode) deptCode = 'GEN';
        } else {
            deptCode = 'GEN';
        }
    }

    const prefix = `LEC-${atiCode}-${deptCode}-`;

    const lastUser = await User.findOne({ empId: new RegExp(`^${prefix}`) }).sort({ empId: -1 });

    let nextNumber = 1;
    if (lastUser && lastUser.empId) {
        const parts = lastUser.empId.split('-');
        const lastPart = parts[parts.length - 1];
        if (!isNaN(lastPart)) {
            nextNumber = parseInt(lastPart, 10) + 1;
        }
    }
    return `${prefix}${nextNumber.toString().padStart(3, '0')}`;
};

// 1. Login Function Eka
exports.login = async (req, res) => {
    try {
        const { email, psw } = req.body;
        
        if (!email || !psw) {
            console.log("Missing email or psw!");
            return res.status(400).json({ message: "Email and password required!" });
        }

        const user = await User.findOne({ email: email });
        if (!user) {
            console.log("User not found for email:", email);
            return res.status(404).json({ message: "User not found!" });
        }

        // =========================================================
        // Maintenance Mode Check
        // =========================================================
        const GlobalSettings = require('../models/GlobalSettings');
        const settings = await GlobalSettings.findOne();
        if (settings && settings.isMaintenanceMode && user.role !== 'admin') {
            return res.status(503).json({ message: "System is currently under maintenance. Please try again later." });
        }

        // =========================================================
        // Account eka suspend nam login wena eka nawaththanawa
        // =========================================================
        if (user.isActive === false) {
            await Notification.create({
                role: 'admin',
                message: `Failed login attempt for suspended account: ${user.email}`,
                type: 'error'
            });
            return res.status(403).json({ 
                message: "Your account is temporarily suspended. Please contact the Admin." 
            });
        }

        const isMatch = await bcrypt.compare(psw, user.password);
        console.log("bcrypt.compare result (isMatch):", isMatch);
        
        if (!isMatch) {
            await Notification.create({
                role: 'admin',
                message: `Failed login attempt: Invalid password for ${user.email} from IP ${req.ip || req.connection.remoteAddress}`,
                type: 'warning'
            });
            return res.status(401).json({ message: "Invalid password!" });
        }

        // =========================================================
        // Session Logging
        // =========================================================
        try {
            const newLogin = new LoginHistory({
                userId: user._id,
                userName: user.name,
                role: user.role,
                ipAddress: req.ip || req.connection.remoteAddress, 
                deviceInfo: req.headers['user-agent'], 
                status: 'Success'
            });
            await newLogin.save();
        } catch (logError) {
            console.error("Login history save error:", logError);
        }
        // =========================================================

        // Token ekata 'department' saha 'ati' ekathu kara
        const token = jwt.sign(
            { 
                id: user._id, 
                role: user.role, 
                department: user.department,
                departments: user.departments || [user.department],
                ati: user.ati 
            }, 
            process.env.JWT_SECRET, 
            { expiresIn: '1h' } 
        );

        res.status(200).json({ 
            message: "Login successful!", 
            token: token, 
            user: { 
                id: user._id, 
                name: user.name, 
                email: user.email, 
                role: user.role, 
                department: user.department,
                departments: user.departments || [user.department],
                ati: user.ati 
            } 
        });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

// 2. Test User hadana eka
exports.createTestUser = async (req, res) => {
    try {
        const { name, email, password, role, department, ati, empId } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) return res.status(400).json({ message: "User exists!" });

        let finalEmpId = empId;
        if (!finalEmpId) {
            if (role === 'lecturer') {
                finalEmpId = await generateEmpId(ati, department);
            } else {
                finalEmpId = `${role.toUpperCase()}-${Date.now().toString().slice(-6)}`;
            }
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const newUser = new User({ 
            name, 
            email, 
            empId: finalEmpId,
            password: hashedPassword, 
            role, 
            department, 
            ati, 
            isActive: true 
        });
        
        await newUser.save();
        res.status(201).json({ message: "User created successfully!", user: newUser });
    } catch (error) {
        console.error("User creation error:", error);
        res.status(500).json({ message: "Error creating user", error: error.message });
    }
};

// 6. Update Interview Schedule
exports.updateInterviewSchedule = async (req, res) => {
    try {
        const { interviewDate, department } = req.body;
        
        const application = await Application.findById(req.params.id);
        if (!application) return res.status(404).json({ message: "Application not found" });

        const deptIndex = application.departmentSubjects.findIndex(ds => ds.department === department);
        if (deptIndex === -1) return res.status(404).json({ message: "Department not found in application" });

        application.departmentSubjects[deptIndex].interviewDate = interviewDate;
        await application.save();

        // Email notification
        try {
            const applicantEmail = application.email;
            const applicantName = `${application.firstName} ${application.lastName}`;
            const campusName = application.targetATI || 'SLIATE';
            
            const formattedDate = new Date(interviewDate).toLocaleString('en-US', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
                hour: '2-digit', minute: '2-digit'
            });

            const subject = "SLIATE VLMS - Interview Scheduled";
            const message = `Dear ${applicantName},\n\nYour interview for the ${department} department at ${campusName} has been scheduled.\n\nDate & Time: ${formattedDate}\n\nPlease be present on time.\n\nBest Regards,\nSLIATE Administration.`;

            await sendEmail(applicantEmail, subject, message);
        } catch (emailErr) {
            console.error("Email sending failed:", emailErr);
        }

        res.json({ message: "Interview schedule updated successfully", application });
    } catch (error) {
        console.error("Interview schedule update error:", error);
        res.status(500).json({ message: "Server error updating interview schedule" });
    }
};

// 3. Application Status ekayi Reject Reason ekayi update karana eka
exports.updateApplicationStatus = async (req, res) => {
    try {
        console.log("🚀 --- STATUS UPDATE REQUEST  ---");
        console.log("Target ID:", req.params.id);
        console.log("Frontend comes Data:", req.body); 

        const { status, reason, department } = req.body; 
        
        const application = await Application.findById(req.params.id);
        if (!application) {
            return res.status(404).json({ message: "Application not found" });
        }

        // Find the specific department subject entry
        const deptIndex = application.departmentSubjects.findIndex(ds => ds.department === department);
        if (deptIndex === -1) {
             return res.status(404).json({ message: "Department not found in application" });
        }

        application.departmentSubjects[deptIndex].status = status;
        if (status === 'Rejected' && reason) {
            application.departmentSubjects[deptIndex].rejectionReason = reason;
        } else {
            application.departmentSubjects[deptIndex].rejectionReason = '';
        }

        await application.save();

        // ==========================================
        // ALUTH: Email Notification Yawanawa
        // ==========================================
        try {
            const applicantEmail = application.email; 
            const applicantName = `${application.firstName} ${application.lastName}`;
            
            const GlobalSettings = require('../models/GlobalSettings');
            const settings = await GlobalSettings.findOne() || {};

            let subject = "SLIATE VLMS - Application Status Update";
            let message = `Dear ${applicantName},\n\nYour visiting lecturer application status for the ${department} department has been updated to: ${status.toUpperCase()}.\n\n`;

            if (status === 'Shortlisted') {
                message += "Congratulations! You have been shortlisted for an interview. We will contact you soon with the interview schedule.";
            } else if (status === 'Approved') {
                message += settings.approvalEmailTemplate || "Congratulations! Your application has been officially approved. Welcome to the SLIATE academic staff!";
            } else if (status === 'Rejected') {
                const rejectText = settings.rejectionEmailTemplate || "Unfortunately, your application was not successful at this time.";
                message += `${rejectText}\nReason: ${reason || 'Not specified'}\n\nThank you for your interest in SLIATE.`;
            }

            if (applicantEmail) {
                await sendEmail(applicantEmail, subject, message); 
            }
        } catch (emailErr) {
            console.error("❌ Email sending failed:", emailErr);
        }
        // ==========================================

        await Notification.create({
            role: 'admin',
            message: `Application for ${application.firstName} ${application.lastName} (${department}) was ${status}.`,
            type: status === 'Approved' ? 'success' : status === 'Rejected' ? 'error' : 'info'
        });

        res.status(200).json(application);
    } catch (error) {
        console.error("Status Update Error:", error);
        res.status(500).json({ message: "Failed to update status" });
    }
};

// 4. Login Logs ganna eka
exports.getLoginLogs = async (req, res) => {
    try {
        const logs = await LoginHistory.find().sort({ loginTime: -1 }).limit(100); 
        res.status(200).json(logs);
    } catch (error) {
        console.error("Error fetching logs:", error);
        res.status(500).json({ message: "Error fetching login logs" });
    }
};

// Delete all Login Logs manually
exports.deleteLoginLogs = async (req, res) => {
    try {
        await LoginHistory.deleteMany({});
        res.status(200).json({ message: "All login logs deleted successfully" });
    } catch (error) {
        console.error("Error deleting logs:", error);
        res.status(500).json({ message: "Error deleting login logs" });
    }
};

// 5. Update Interview Status
exports.updateInterviewStatus = async (req, res) => {
    try {
        console.log("🚀 --- INTERVIEW STATUS UPDATE ---");
        const { marks, status, failReason, department } = req.body;
        
        const application = await Application.findById(req.params.id);
        if (!application) {
            return res.status(404).json({ message: "Application not found" });
        }

        const deptIndex = application.departmentSubjects.findIndex(ds => ds.department === department);
        if (deptIndex === -1) {
             return res.status(404).json({ message: "Department not found in application" });
        }

        application.departmentSubjects[deptIndex].interviewMarks = marks;
        application.departmentSubjects[deptIndex].interviewStatus = status;

        if (status === 'Failed') {
            if (!failReason) {
                return res.status(400).json({ message: "Fail reason is mandatory" });
            }
            application.departmentSubjects[deptIndex].interviewFailReason = failReason;
            application.departmentSubjects[deptIndex].status = 'Interview Failed';
        } else if (status === 'Passed') {
            application.departmentSubjects[deptIndex].interviewFailReason = '';
            application.departmentSubjects[deptIndex].status = 'Interview Passed';
        }

        await application.save();

        // Email notification and User Account Creation if passed
        if (status === 'Passed') {
            try {
                const applicantEmail = application.email;
                const applicantName = `${application.firstName} ${application.lastName}`;
                const campusName = application.targetATI || 'SLIATE';
                
                // --- ALUTH: Auto create user account or link existing ---
                const existingUser = await User.findOne({ email: applicantEmail });
                let accountCreatedMsg = '';

                if (!existingUser) {
                    const finalEmpId = await generateEmpId(campusName, department);
                    const defaultPassword = '123';
                    const salt = await bcrypt.genSalt(10);
                    const hashedPassword = await bcrypt.hash(defaultPassword, salt);

                    const newUser = new User({ 
                        name: applicantName, 
                        email: applicantEmail, 
                        empId: finalEmpId,
                        password: hashedPassword, 
                        role: 'lecturer', 
                        department: department, 
                        departments: [department],
                        ati: campusName, 
                        isActive: true,
                        highestQualification: application.highestQualification,
                        experienceYears: application.experienceYears,
                        experienceMonths: application.experienceMonths || 0
                    });
                    await newUser.save();
                    console.log(`Auto-created lecturer account for ${applicantEmail}`);
                    
                    accountCreatedMsg = `\n\nYour lecturer account has been automatically created.\nLogin Email: ${applicantEmail}\nDefault Password: ${defaultPassword}\n(Please change your password after logging in.)\n`;
                } else {
                    // Update existing user with new department
                    if (!existingUser.departments.includes(department)) {
                        existingUser.departments.push(department);
                        // If department string is somehow missing, set it
                        if (!existingUser.department) {
                            existingUser.department = department;
                        }
                        await existingUser.save();
                        console.log(`Updated user account for ${applicantEmail} with new department: ${department}`);
                        accountCreatedMsg = `\n\nYour existing lecturer account has been granted access to the ${department} department. You can now switch between your departments in your Lecturer Dashboard.\n`;
                    } else {
                        console.log(`User account for ${applicantEmail} already has access to ${department}. Skipping creation.`);
                    }
                }
                
                const subject = "SLIATE VLMS - Congratulations! Interview Passed";
                const message = `Dear ${applicantName},\n\nCongratulations! We are pleased to inform you that you have successfully passed the interview for the ${department} department.\n\nYou have been selected as a Visiting Lecturer for ${department} at ${campusName}.${accountCreatedMsg}\n\nWe will be in touch with further details regarding your appointment.\n\nBest Regards,\nSLIATE Administration.`;

                if (applicantEmail) {
                    await sendEmail(applicantEmail, subject, message);
                }
            } catch (err) {
                console.error("❌ Error in user creation or email sending:", err);
            }
        }

        await Notification.create({
            role: 'admin',
            message: `Interview status for ${application.firstName} ${application.lastName} (${department}) was marked as ${status}.`,
            type: status === 'Passed' ? 'success' : 'error'
        });

        res.status(200).json(application);
    } catch (error) {
        console.error("Interview Status Update Error:", error);
        res.status(500).json({ message: "Failed to update interview status" });
    }
};