// backend/routes/userRoutes.js
const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');
const ApplicationController = require('../controllers/ApplicationController');
const NotificationController = require('../controllers/NotificationController');
const ContactController = require('../controllers/ContactController');
const { authenticate } = require('../middleware/auth');
const upload = require('../middleware/upload');
const avatarUpload = require('../middleware/avatarUpload');

// ============================================
// PUBLIC ROUTES (No authentication required)
// ============================================

router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.post('/forgot-password', AuthController.forgotPassword);
router.get('/validate-reset-token', AuthController.validateResetToken);
router.post('/reset-password', AuthController.resetPassword);
router.post('/contact', ContactController.submit);

// ============================================
// PUBLIC STATS ROUTE
// ============================================
router.get('/public/stats', async (req, res) => {
    try {
        const ApplicationModel = require('../models/ApplicationModel');
        const UserModel = require('../models/UserModel');
        
        const totalApplications = await ApplicationModel.countAll();
        const approved = await ApplicationModel.countByStatus('Approved');
        const totalUsers = await UserModel.count();
        const pending = await ApplicationModel.countByStatus('Pending');
        const underReview = await ApplicationModel.countByStatus('Under Review');
        
        let avgProcessingTime = 48;
        if (approved > 0) {
            const approvalRate = totalApplications > 0 ? (approved / totalApplications) * 100 : 0;
            if (approvalRate > 80) avgProcessingTime = 24;
            else if (approvalRate > 60) avgProcessingTime = 36;
            else if (approvalRate > 40) avgProcessingTime = 48;
            else avgProcessingTime = 72;
        }
        
        res.json({
            success: true,
            totalApplications: totalApplications || 0,
            approvedApplications: approved || 0,
            pendingApplications: pending || 0,
            underReview: underReview || 0,
            totalUsers: totalUsers || 0,
            avgProcessingTime: avgProcessingTime,
            uptime: '99.9%'
        });
    } catch (error) {
        console.error('Public stats error:', error);
        res.status(500).json({ 
            error: 'Failed to fetch stats',
            success: false,
            totalApplications: 0,
            avgProcessingTime: 48,
            uptime: '99.9%'
        });
    }
});

// ============================================
// USER PROFILE ROUTES
// ============================================
router.get('/profile', authenticate, AuthController.profile);
router.put('/profile', authenticate, AuthController.updateProfile);
router.post('/avatar', authenticate, avatarUpload.single('avatar'), AuthController.uploadAvatar);
router.put('/change-password', authenticate, AuthController.changePassword);
router.delete('/profile', authenticate, AuthController.deleteAccount);
router.post('/logout', authenticate, AuthController.logout);

// ============================================
// APPLICATION ROUTES
// ============================================
router.post('/applications', 
    authenticate, 
    upload.fields([
        { name: 'nationalId', maxCount: 1 },
        { name: 'ownershipProof', maxCount: 1 },
        { name: 'buildingPlan', maxCount: 1 },
        { name: 'other', maxCount: 5 }
    ]), 
    ApplicationController.submit
);

router.get('/applications', authenticate, ApplicationController.getUserApplications);
router.get('/applications/:id', authenticate, ApplicationController.getApplicationDetails); // USER VERSION
router.get('/track/:reference', authenticate, ApplicationController.trackApplication);

// ============================================
// DOCUMENT ROUTES
// ============================================

// Verify document on blockchain
router.post('/documents/:id/verify', authenticate, async (req, res) => {
    try {
        const documentId = req.params.id;
        const userId = req.user.id;
        
        const DocumentModel = require('../models/DocumentModel');
        const ApplicationModel = require('../models/ApplicationModel');
        const BlockchainModel = require('../models/BlockchainModel');
        const { verifyDocumentOnBlockchain } = require('../blockchain');
        const fs = require('fs');
        
        const document = await DocumentModel.findById(documentId);
        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }
        
        const application = await ApplicationModel.findById(document.application_id);
        if (!application || application.user_id !== userId) {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        
        const filePath = document.file_path;
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'Document file not found on server' });
        }
        
        const result = await verifyDocumentOnBlockchain(filePath);
        
        if (result.verified) {
            await DocumentModel.updateVerification(
                document.id,
                true,
                result.txHash
            );
            
            await BlockchainModel.create({
                applicationId: document.application_id,
                documentId: document.id,
                txHash: result.txHash,
                transactionType: 'document_verification',
                status: 'verified',
                documentHash: result.documentHash
            });
            
            await ApplicationModel.addTimelineEntry(
                document.application_id,
                'Document Verified',
                `Document ${document.file_name} verified on blockchain`
            );
            
            res.json({
                success: true,
                message: 'Document verified successfully on blockchain',
                verification: result
            });
        } else {
            res.json({
                success: false,
                message: 'Document verification failed',
                verification: result
            });
        }
    } catch (error) {
        console.error('Verify document error:', error);
        res.status(500).json({ 
            error: 'Failed to verify document',
            message: error.message 
        });
    }
});

// Get document details
router.get('/documents/:id', authenticate, async (req, res) => {
    try {
        const documentId = req.params.id;
        const userId = req.user.id;
        
        const DocumentModel = require('../models/DocumentModel');
        const ApplicationModel = require('../models/ApplicationModel');
        
        const document = await DocumentModel.findById(documentId);
        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }
        
        const application = await ApplicationModel.findById(document.application_id);
        if (!application || application.user_id !== userId) {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        
        res.json({
            success: true,
            document: document
        });
    } catch (error) {
        console.error('Get document error:', error);
        res.status(500).json({ error: 'Failed to get document' });
    }
});

// Download document
router.get('/documents/:id/download', authenticate, async (req, res) => {
    try {
        const documentId = req.params.id;
        const userId = req.user.id;
        
        const DocumentModel = require('../models/DocumentModel');
        const ApplicationModel = require('../models/ApplicationModel');
        const fs = require('fs');
        const path = require('path');
        
        const document = await DocumentModel.findById(documentId);
        if (!document) {
            return res.status(404).json({ error: 'Document not found' });
        }
        
        const application = await ApplicationModel.findById(document.application_id);
        if (!application || application.user_id !== userId) {
            return res.status(403).json({ error: 'Unauthorized' });
        }
        
        const filePath = document.file_path;
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ error: 'File not found on server' });
        }
        
        res.download(filePath, document.file_name);
    } catch (error) {
        console.error('Download error:', error);
        res.status(500).json({ error: 'Failed to download document' });
    }
});

// ============================================
// NOTIFICATION ROUTES
// ============================================
router.get('/notifications', authenticate, NotificationController.getNotifications);
router.get('/notifications/unread', authenticate, NotificationController.getUnreadNotifications);
router.get('/notifications/unread-count', authenticate, NotificationController.getUnreadCount);
router.get('/notifications/type/:type', authenticate, NotificationController.getByType);
router.put('/notifications/:id/read', authenticate, NotificationController.markAsRead);
router.put('/notifications/read-all', authenticate, NotificationController.markAllAsRead);
router.delete('/notifications/:id', authenticate, NotificationController.delete);
router.delete('/notifications/all', authenticate, NotificationController.deleteAll);

// ============================================
// ADMIN ONLY ROUTES
// ============================================
router.post('/notifications', 
    authenticate, 
    (req, res, next) => {
        if (req.user.role !== 'admin') {
            return res.status(403).json({ 
                success: false,
                error: 'Admin access required' 
            });
        }
        next();
    }, 
    NotificationController.create
);

// ============================================
// USER STATS ROUTE
// ============================================
router.get('/stats', authenticate, async (req, res) => {
    try {
        const ApplicationModel = require('../models/ApplicationModel');
        const UserModel = require('../models/UserModel');
        const userId = req.user.id;
        
        const applications = await ApplicationModel.findByUserId(userId);
        const total = applications.length;
        const pending = applications.filter(a => 
            a.status === 'Pending' || a.status === 'Under Review'
        ).length;
        const approved = applications.filter(a => 
            a.status === 'Approved' || a.status === 'Verified'
        ).length;
        const rejected = applications.filter(a => a.status === 'Rejected').length;
        
        res.json({
            success: true,
            stats: {
                total,
                pending,
                approved,
                rejected
            }
        });
    } catch (error) {
        console.error('User stats error:', error);
        res.status(500).json({ 
            success: false,
            error: 'Failed to fetch user statistics' 
        });
    }
});

module.exports = router;