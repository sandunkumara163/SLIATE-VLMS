// controllers/authController.js
const Lecturer = require('../models/Lecturer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Application = require('../models/Application'); // Meka udinma thiyenna oni

// 1. Login Function Eka
exports.login = async (req, res) => {
    try {
        const { email, psw } = req.body;
        if (!email || !psw) return res.status(400).json({ message: "Email and password required!" });

        const user = await Lecturer.findOne({ email: email });
        if (!user) return res.status(404).json({ message: "User not found!" });

        // =========================================================
        // ALUTH: Account eka suspend nam login wena eka nawaththanawa
        // =========================================================
        if (user.isActive === false) {
            return res.status(403).json({ 
                message: "Your account is temporarily suspended. Please contact the Admin." 
            });
        }

        const isMatch = await bcrypt.compare(psw, user.password);
        if (!isMatch) return res.status(401).json({ message: "Invalid password!" });

        // --- WENAS KARAPU KALLA: Token ekata 'department' saha 'ati' ekathu kara ---
        const token = jwt.sign(
            { 
                id: user._id, 
                role: user.role, 
                department: user.department,
                ati: user.ati // <-- ALUTH: ATI ekath token ekata gaththa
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
                ati: user.ati // Frontend ekata ATI ekath yawanawa
            } 
        });
    } catch (error) {
        res.status(500).json({ message: "Server error" });
    }
};

// 2. Test User hadana eka
exports.createTestUser = async (req, res) => {
    try {
        // --- WADAGATHMA KALLA: 'ati' ekath req.body eken gannawa ---
        const { name, email, password, role, department, ati } = req.body;

        const existingUser = await Lecturer.findOne({ email });
        if (existingUser) return res.status(400).json({ message: "User exists!" });

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // --- WADAGATHMA KALLA: 'ati' eka database ekata save karanawa ---
        const newUser = new Lecturer({ 
            name, 
            email, 
            password: hashedPassword, 
            role, 
            department, 
            ati, // Meka naththam DB ekata yanne naha!
            isActive: true // Aluthin hadana kenawa default active karanawa
        });
        
        await newUser.save();
        res.status(201).json({ message: "User created successfully!" });
    } catch (error) {
        res.status(500).json({ message: "Error creating user" });
    }
};

// =========================================================
// ALUTH: Application Status ekayi Reject Reason ekayi update karana eka
// =========================================================
exports.updateApplicationStatus = async (req, res) => {
    try {
        console.log("🚀 --- STATUS UPDATE REQUEST AWA ---");
        console.log("Target ID:", req.params.id);
        console.log("Frontend eken apu Data:", req.body); 

        const { status, reason } = req.body; 
        const updateData = { status };
        
        // Reject karala hethuwa deela thiyenawa nam, eka updateData ekata danawa
        if (status === 'Rejected' && reason) {
            updateData.rejectionReason = reason;
            console.log("⚠️ Reject reason eka set kala:", reason);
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

        console.log("✅ Database ekata giya Data:", application.rejectionReason);
        res.status(200).json(application);
    } catch (error) {
        console.error("Status Update Error:", error);
        res.status(500).json({ message: "Failed to update status" });
    }
};