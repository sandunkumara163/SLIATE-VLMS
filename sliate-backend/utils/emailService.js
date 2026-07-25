// utils/emailService.js
const nodemailer = require('nodemailer');
const GlobalSettings = require('../models/GlobalSettings');

const sendEmail = async (toEmail, subject, textContent) => {
    try {
        const settings = await GlobalSettings.findOne();
        if (settings && settings.enableAutomatedEmails === false) {
            console.log(`⚠️ Automated emails are disabled in settings. Skipping email to ${toEmail}`);
            return;
        }

        // 1. Transporter එක හදමු (කවුද යවන්නේ කියලා)
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER, // .env එකෙන් ගන්නවා
                pass: process.env.EMAIL_PASS  // .env එකෙන් ගන්නවා
            }
        });

        // 2. ඊමේල් එකේ විස්තර
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: toEmail,
            subject: subject,
            text: textContent
        };

        // 3. ඊමේල් එක යවනවා
        await transporter.sendMail(mailOptions);
        console.log(`✅ Email sent successfully to ${toEmail}`);
    } catch (error) {
        console.error("❌ Error sending email:", error);
    }
};

module.exports = sendEmail;