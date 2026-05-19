// middleware/authMiddleware.js
const jwt = require('jsonwebtoken');

exports.verifyToken = (req, res, next) => {
    // Frontend eken ewana token eka gannawa
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: "Access Denied. No token provided." });
    }

    const token = authHeader.split(" ")[1];

    try {
        // Token eka hariyada balanawa
        const verifiedUser = jwt.verify(token, process.env.JWT_SECRET);
        req.user = verifiedUser; // Token eke thiyena data tika (id, role, department) req ekata danawa
        next(); // Guard kiyanawa "Hari oyaa athulata yanna" kiyala
    } catch (err) {
        res.status(403).json({ message: "Invalid or expired token." });
    }
};