// backend/middleware/auth.js
const jwt = require('jsonwebtoken');
const UserModel = require('../models/UserModel');

// Authenticate JWT token
async function authenticate(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'electrachain_secret_key_2024');

        const user = await UserModel.findById(decoded.id);
        if (!user) {
            return res.status(401).json({ error: 'User not found' });
        }

        req.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            full_name: user.full_name
        };

        next();
    } catch (error) {
        console.error('Authentication error:', error);
        
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ error: 'Invalid token' });
        }
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ error: 'Token expired. Please login again' });
        }
        
        res.status(401).json({ error: 'Invalid or expired token' });
    }
}

// Check if user is admin (admin or staff)
function isAdmin(req, res, next) {
    if (req.user.role !== 'admin' && req.user.role !== 'staff') {
        return res.status(403).json({ error: 'Admin access required' });
    }
    next();
}

// Check if user is staff only (not admin)
function isStaff(req, res, next) {
    if (req.user.role !== 'staff' && req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Staff access required' });
    }
    next();
}

// Check if user is admin only (not staff)
function isSuperAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Super admin access required' });
    }
    next();
}

module.exports = { authenticate, isAdmin, isStaff, isSuperAdmin };