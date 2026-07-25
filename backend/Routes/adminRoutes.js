// backend/routes/adminRoutes.js
const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/AdminController');
const ApplicationController = require('../controllers/ApplicationController');
const ContactController = require('../controllers/ContactController');
const { authenticate, isAdmin } = require('../middleware/auth');

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(isAdmin);

// ============================================
// DASHBOARD
// ============================================
router.get('/dashboard', AdminController.getDashboardOverview);

// ============================================
// USER MANAGEMENT (Admin only)
// ============================================
router.get('/users', AdminController.getAllUsers);
router.get('/users/:id', AdminController.getUserById);
router.post('/users', AdminController.createUser);
router.put('/users/:id', AdminController.updateUser);
router.put('/users/:id/role', AdminController.updateUserRole);
router.delete('/users/:id', AdminController.deleteUser);

// ============================================
// APPLICATION MANAGEMENT (Admin only)
// ============================================
router.get('/applications', ApplicationController.getAll);
router.get('/applications/:id', ApplicationController.getApplicationDetailsAdmin);
router.get('/applications/:id/findings', ApplicationController.getStaffFindings);
router.put('/applications/:id/verify', ApplicationController.verifyDocuments);
router.put('/applications/:id/approve', ApplicationController.approve);
router.put('/applications/:id/reject', ApplicationController.reject);

// ============================================
// NOTES
// ============================================
router.put('/applications/:id/notes', ApplicationController.saveNotes);

// ============================================
// REQUEST MORE INFORMATION
// ============================================
router.post('/applications/:id/request-info', ApplicationController.requestMoreInfo);

// ============================================
// BLOCKCHAIN RECORDS (Admin only)
// ============================================
router.get('/blockchain', AdminController.getBlockchainRecords);

// ============================================
// NOTIFICATIONS (Admin only)
// ============================================
router.get('/notifications', AdminController.getNotifications);

// ============================================
// STAFF ACTIVITY (Admin only) - ADDED
// ============================================
router.get('/staff/activity', AdminController.getStaffActivity);

// ============================================
// FEEDBACK/CONTACT MANAGEMENT (Admin only)
// ============================================
router.get('/feedback', ContactController.getAll);
router.get('/feedback/:id', ContactController.getById);
router.put('/feedback/:id/reply', ContactController.reply);
router.put('/feedback/:id/status', ContactController.updateStatus);
router.get('/feedback/unread/count', ContactController.getUnreadCount);
router.delete('/feedback/:id', ContactController.delete);

module.exports = router;