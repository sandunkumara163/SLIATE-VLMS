const GlobalSettings = require('../models/GlobalSettings');

// 1. GET SETTINGS (Meka thama missing wela thibbe)
exports.getSettings = async (req, res) => {
    try {
        let settings = await GlobalSettings.findOne();
        if (!settings) {
            settings = await GlobalSettings.create({}); // Mulinma natham ekak hadanawa
        }
        res.status(200).json(settings);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server error" });
    }
};

// 2. UPDATE SETTINGS (Oyaa ewapu 100% hari code eka)
exports.updateSettings = async (req, res) => {
    try {
        const { year, semester, closingDate, paymentRates, penalty15Min, penalty30Min, enableAutomatedEmails, approvalEmailTemplate, rejectionEmailTemplate, isMaintenanceMode } = req.body;
        let updateData = { year, semester, closingDate, penalty15Min, penalty30Min, enableAutomatedEmails, approvalEmailTemplate, rejectionEmailTemplate, isMaintenanceMode };

        // Frontend eken form data eddi array eka JSON string ekak widihata enne
        if (paymentRates) {
            updateData.paymentRates = JSON.parse(paymentRates);
        }

        if (req.file) {
            updateData.pdfUrl = `http://localhost:5000/uploads/${req.file.filename}`;
        }

        const settings = await GlobalSettings.findOneAndUpdate({}, updateData, { returnDocument: 'after', upsert: true });
        res.status(200).json(settings);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Update failed" });
    }
};