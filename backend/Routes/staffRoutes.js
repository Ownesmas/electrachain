// backend/routes/staffRoutes.js
const express = require('express');
const router = express.Router();
const StaffController = require('../controllers/StaffController');
const NotificationController = require('../controllers/NotificationController');
const { authenticate, isStaff } = require('../middleware/auth');
const upload = require('../middleware/upload'); // ✅ ADD THIS

// All staff routes require authentication and staff role
router.use(authenticate);
router.use(isStaff);

// ============================================
// STAFF DASHBOARD
// ============================================
router.get('/dashboard', StaffController.getDashboard);
router.get('/stats', StaffController.getStats);

// ============================================
// STAFF NOTIFICATIONS
// ============================================
router.get('/notifications', NotificationController.getNotifications);
router.get('/notifications/unread', NotificationController.getUnreadNotifications);
router.get('/notifications/unread-count', NotificationController.getUnreadCount);
router.get('/notifications/type/:type', NotificationController.getByType);
router.put('/notifications/:id/read', NotificationController.markAsRead);
router.put('/notifications/read-all', NotificationController.markAllAsRead);
router.delete('/notifications/:id', NotificationController.delete);
router.delete('/notifications/all', NotificationController.deleteAll);

// ============================================
// STAFF APPLICATION MANAGEMENT
// ============================================
router.get('/applications', StaffController.getApplications);
router.get('/applications/:id', StaffController.getApplicationDetails);
router.get('/applications/:id/findings', StaffController.getStaffFindings);
router.put('/applications/:id/verify', StaffController.verifyDocuments);
router.post('/applications/:id/request-info', StaffController.requestMoreInfo);
router.put('/applications/:id/notes', StaffController.saveNotes);

// ============================================
// STAFF ACTIONS - ✅ WITH FILE UPLOAD MIDDLEWARE
// ============================================

// ✅ Inspection - supports multiple photos
router.post('/inspection', upload.array('photos', 10), StaffController.submitInspection);

// ✅ Assessment - no files (JSON only)
router.post('/assessment', StaffController.submitAssessment);

// ✅ Recommendation - supports multiple documents
router.post('/recommendation', upload.array('documents', 10), StaffController.submitRecommendation);

// ✅ Assign - no files (JSON only)
router.post('/assign', StaffController.assignApplication);

module.exports = router;