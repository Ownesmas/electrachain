// backend/controllers/AdminController.js
const UserModel = require('../models/UserModel');
const ApplicationModel = require('../models/ApplicationModel');
const DocumentModel = require('../models/DocumentModel');
const BlockchainModel = require('../models/BlockchainModel');
const NotificationModel = require('../models/NotificationModel');
const ContactModel = require('../models/ContactModel');
const bcrypt = require('bcryptjs');

class AdminController {
    // ============================================
    // DASHBOARD OVERVIEW
    // ============================================
    static async getDashboardOverview(req, res) {
        try {
            const stats = await ApplicationModel.getStatistics() || {};
            const usersCount = await UserModel.count() || 0;
            
            let blockchainStats = {
                pending: 0,
                verified: 0,
                failed: 0
            };
            
            try {
                if (BlockchainModel && typeof BlockchainModel.countByStatus === 'function') {
                    blockchainStats = {
                        pending: await BlockchainModel.countByStatus('pending') || 0,
                        verified: await BlockchainModel.countByStatus('verified') || 0,
                        failed: await BlockchainModel.countByStatus('failed') || 0
                    };
                }
            } catch (err) {
                console.warn('Blockchain stats not available:', err.message);
            }

            // Get staff findings stats
            let staffStats = {
                inspections: 0,
                assessments: 0,
                recommendations: 0
            };

            try {
                // Get all applications to check for staff findings
                const applications = await ApplicationModel.getAll({ limit: 1000 });
                if (applications && applications.length > 0) {
                    applications.forEach(app => {
                        if (app.has_inspection) staffStats.inspections++;
                        if (app.has_assessment) staffStats.assessments++;
                        if (app.has_recommendation) staffStats.recommendations++;
                    });
                }
            } catch (err) {
                console.warn('Staff stats not available:', err.message);
            }

            res.json({
                success: true,
                applications: {
                    total: stats.total || 0,
                    pending: stats.pending || 0,
                    under_review: stats.under_review || 0,
                    approved: stats.approved || 0,
                    rejected: stats.rejected || 0,
                    verified: stats.verified || 0,
                    inspections: staffStats.inspections,
                    assessments: staffStats.assessments,
                    recommendations: staffStats.recommendations
                },
                users: { total: usersCount },
                blockchain: blockchainStats
            });
        } catch (error) {
            console.error('Get dashboard overview error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch dashboard data',
                message: error.message 
            });
        }
    }

    // ============================================
    // GET ALL USERS - ✅ COMPLETELY FIXED
    // ============================================
    static async getAllUsers(req, res) {
        try {
            const { limit, offset, role, search } = req.query;
            
            // ✅ Ensure valid numbers with defaults
            const safeLimit = Math.max(1, parseInt(limit) || 100);
            const safeOffset = Math.max(0, parseInt(offset) || 0);
            
            let users = [];
            let total = 0;
            
            try {
                if (search && search.trim()) {
                    users = await UserModel.search(search.trim(), safeLimit, safeOffset);
                    total = users.length || 0;
                } else if (role && role.trim()) {
                    users = await UserModel.findByRole(role.trim(), safeLimit, safeOffset);
                    total = await UserModel.countByRole(role.trim()) || 0;
                } else {
                    users = await UserModel.getAll(safeLimit, safeOffset);
                    total = await UserModel.count() || 0;
                }
            } catch (dbError) {
                console.error('Database error in getAllUsers:', dbError);
                users = [];
                total = 0;
            }
            
            res.json({ 
                success: true,
                users, 
                total 
            });
        } catch (error) {
            console.error('Get all users error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch users',
                message: error.message 
            });
        }
    }

    // ============================================
    // GET USER BY ID
    // ============================================
    static async getUserById(req, res) {
        try {
            const userId = req.params.id;
            const user = await UserModel.findById(userId);

            if (!user) {
                return res.status(404).json({ 
                    success: false,
                    error: 'User not found' 
                });
            }

            const applications = await ApplicationModel.findByUserId(userId);

            res.json({ 
                success: true,
                user, 
                applications 
            });
        } catch (error) {
            console.error('Get user by ID error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch user' 
            });
        }
    }

    // ============================================
    // CREATE USER
    // ============================================
    static async createUser(req, res) {
        try {
            const { fullName, email, phone, password, address, nationalId, role } = req.body;
            
            if (!fullName || !email || !phone || !password) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: fullName, email, phone, password'
                });
            }
            
            const existingUser = await UserModel.findByEmail(email);
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    error: 'Email already registered'
                });
            }
            
            const existingPhone = await UserModel.findByPhone(phone);
            if (existingPhone) {
                return res.status(400).json({
                    success: false,
                    error: 'Phone number already registered'
                });
            }
            
            const hashedPassword = await bcrypt.hash(password, 10);
            
            const userId = await UserModel.create({
                fullName,
                email,
                phone,
                password: hashedPassword,
                address: address || null,
                nationalId: nationalId || null,
                role: role || 'homeowner'
            });
            
            if (userId) {
                res.status(201).json({
                    success: true,
                    message: 'User created successfully',
                    userId
                });
            } else {
                res.status(500).json({
                    success: false,
                    error: 'Failed to create user'
                });
            }
        } catch (error) {
            console.error('Create user error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to create user: ' + error.message
            });
        }
    }

    // ============================================
    // UPDATE USER
    // ============================================
    static async updateUser(req, res) {
        try {
            const userId = req.params.id;
            const { fullName, email, phone, address, nationalId, role, password } = req.body;
            
            if (!fullName || !email || !phone) {
                return res.status(400).json({
                    success: false,
                    error: 'Missing required fields: fullName, email, phone'
                });
            }
            
            const user = await UserModel.findById(userId);
            if (!user) {
                return res.status(404).json({
                    success: false,
                    error: 'User not found'
                });
            }
            
            const existingUser = await UserModel.findByEmail(email);
            if (existingUser && existingUser.id !== parseInt(userId)) {
                return res.status(400).json({
                    success: false,
                    error: 'Email already registered by another user'
                });
            }
            
            const existingPhone = await UserModel.findByPhone(phone);
            if (existingPhone && existingPhone.id !== parseInt(userId)) {
                return res.status(400).json({
                    success: false,
                    error: 'Phone number already registered by another user'
                });
            }
            
            const updateData = {
                fullName,
                email,
                phone,
                address: address || null,
                nationalId: nationalId || null,
                role: role || 'homeowner'
            };
            
            if (password && password.length > 0) {
                if (password.length < 6) {
                    return res.status(400).json({
                        success: false,
                        error: 'Password must be at least 6 characters'
                    });
                }
                updateData.password = await bcrypt.hash(password, 10);
            }
            
            const updated = await UserModel.update(userId, updateData);
            
            if (updated) {
                res.json({
                    success: true,
                    message: 'User updated successfully'
                });
            } else {
                res.status(500).json({
                    success: false,
                    error: 'Failed to update user'
                });
            }
        } catch (error) {
            console.error('Update user error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to update user: ' + error.message
            });
        }
    }

    // ============================================
    // UPDATE USER ROLE
    // ============================================
    static async updateUserRole(req, res) {
        try {
            const userId = req.params.id;
            const { role } = req.body;

            const allowedRoles = ['homeowner', 'staff', 'admin'];
            if (!allowedRoles.includes(role)) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Invalid role' 
                });
            }

            const updated = await UserModel.updateRole(userId, role);

            if (updated) {
                res.json({ 
                    success: true, 
                    message: 'User role updated' 
                });
            } else {
                res.status(404).json({ 
                    success: false,
                    error: 'User not found' 
                });
            }
        } catch (error) {
            console.error('Update user role error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to update user role' 
            });
        }
    }

    // ============================================
    // DELETE USER
    // ============================================
    static async deleteUser(req, res) {
        try {
            const userId = req.params.id;

            if (userId == req.user.id) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Cannot delete your own account' 
                });
            }

            const deleted = await UserModel.delete(userId);

            if (deleted) {
                res.json({ 
                    success: true, 
                    message: 'User deleted successfully' 
                });
            } else {
                res.status(404).json({ 
                    success: false,
                    error: 'User not found' 
                });
            }
        } catch (error) {
            console.error('Delete user error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to delete user' 
            });
        }
    }

    // ============================================
    // GET APPLICATION DETAILS (ADMIN VERSION)
    // ============================================
    static async getApplicationDetailsAdmin(req, res) {
        try {
            const appId = req.params.id;
            const application = await ApplicationModel.findById(appId);

            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            const documents = await DocumentModel.findByApplicationId(appId);
            const timeline = await ApplicationModel.getTimeline(appId);
            const blockchainRecords = await BlockchainModel.findByApplicationId(appId);
            
            const user = await UserModel.findById(application.user_id);

            let staffFindings = null;
            try {
                const findings = await ApplicationModel.getStaffFindings(appId);
                if (findings) {
                    staffFindings = findings;
                }
            } catch (err) {
                console.warn('Staff findings not available:', err.message);
            }

            res.json({
                success: true,
                application: {
                    ...application,
                    user: user || null,
                    documents: documents || [],
                    timeline: timeline || [],
                    blockchainRecords: blockchainRecords || [],
                    staffFindings: staffFindings,
                    has_inspection: staffFindings?.inspection ? true : false,
                    has_assessment: staffFindings?.assessment ? true : false,
                    has_recommendation: staffFindings?.recommendation ? true : false,
                    recommendation_action: staffFindings?.recommendation?.action || null
                }
            });
        } catch (error) {
            console.error('Get application details admin error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch application details',
                message: error.message 
            });
        }
    }

    // ============================================
    // GET STAFF FINDINGS FOR APPLICATION
    // ============================================
    static async getStaffFindings(req, res) {
        try {
            const appId = req.params.id;
            
            const application = await ApplicationModel.findById(appId);
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            let findings = null;
            try {
                findings = await ApplicationModel.getStaffFindings(appId);
            } catch (err) {
                console.warn('Staff findings not available:', err.message);
            }

            res.json({
                success: true,
                findings: findings || {
                    inspection: null,
                    assessment: null,
                    recommendation: null,
                    assignment: null
                }
            });
        } catch (error) {
            console.error('Get staff findings error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch staff findings',
                message: error.message 
            });
        }
    }

    // ============================================
    // GET STAFF ACTIVITY
    // ============================================
    static async getStaffActivity(req, res) {
        try {
            const { limit = 10 } = req.query;
            
            const activities = [];
            
            try {
                const applications = await ApplicationModel.getAll({ 
                    limit: parseInt(limit) * 2 || 20,
                    status: 'Under Review'
                });
                
                if (applications && applications.length > 0) {
                    for (const app of applications) {
                        try {
                            const findings = await ApplicationModel.getStaffFindings(app.id);
                            if (findings && (findings.inspection || findings.assessment || findings.recommendation)) {
                                let actionDetails = [];
                                if (findings.inspection) actionDetails.push('Inspection completed');
                                if (findings.assessment) actionDetails.push('Assessment completed');
                                if (findings.recommendation) actionDetails.push(`Recommendation: ${findings.recommendation.action || 'Submitted'}`);
                                
                                if (actionDetails.length > 0) {
                                    activities.push({
                                        staff_name: 'Staff',
                                        action_details: actionDetails.join(' • '),
                                        application_id: app.id,
                                        application_reference: app.reference || '#' + app.id,
                                        created_at: findings.created_at || app.updated_at || app.created_at || new Date()
                                    });
                                }
                            }
                        } catch (err) {
                            // Skip if no findings
                        }
                    }
                }
            } catch (err) {
                console.warn('Could not fetch staff activity:', err.message);
            }

            activities.sort((a, b) => {
                return new Date(b.created_at) - new Date(a.created_at);
            });

            const safeLimit = Math.max(1, parseInt(limit) || 10);
            res.json({
                success: true,
                activities: activities.slice(0, safeLimit)
            });
        } catch (error) {
            console.error('Get staff activity error:', error);
            res.json({
                success: true,
                activities: []
            });
        }
    }

    // ============================================
    // GET BLOCKCHAIN RECORDS
    // ============================================
    static async getBlockchainRecords(req, res) {
        try {
            const { limit } = req.query;
            let records = [];
            
            if (BlockchainModel && typeof BlockchainModel.getAll === 'function') {
                const safeLimit = Math.max(1, parseInt(limit) || 100);
                records = await BlockchainModel.getAll(safeLimit);
            }
            
            res.json({ 
                success: true,
                records 
            });
        } catch (error) {
            console.error('Get blockchain records error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch blockchain records' 
            });
        }
    }

    // ============================================
    // GET NOTIFICATIONS
    // ============================================
    static async getNotifications(req, res) {
        try {
            const userId = req.user.id;
            let notifications = [];
            let unread = 0;
            
            if (NotificationModel && typeof NotificationModel.findByUserId === 'function') {
                notifications = await NotificationModel.findByUserId(userId);
            }
            if (NotificationModel && typeof NotificationModel.getUnreadCount === 'function') {
                unread = await NotificationModel.getUnreadCount(userId);
            }

            res.json({ 
                success: true,
                notifications, 
                unread 
            });
        } catch (error) {
            console.error('Get notifications error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch notifications' 
            });
        }
    }

    // ============================================
    // GET ALL APPLICATIONS (Admin)
    // ============================================
    static async getAllApplications(req, res) {
        try {
            const { status, limit, offset, search } = req.query;
            
            const filters = {};
            if (status) filters.status = status;
            if (search) filters.search = search;
            if (limit) filters.limit = Math.max(1, parseInt(limit) || 100);
            if (offset) filters.offset = Math.max(0, parseInt(offset) || 0);
            
            const applications = await ApplicationModel.getAll(filters);
            const total = await ApplicationModel.countAll();
            
            const appsWithFindings = await Promise.all(applications.map(async (app) => {
                try {
                    const findings = await ApplicationModel.getStaffFindings(app.id);
                    return {
                        ...app,
                        has_inspection: findings?.inspection ? true : false,
                        has_assessment: findings?.assessment ? true : false,
                        has_recommendation: findings?.recommendation ? true : false,
                        recommendation_action: findings?.recommendation?.action || null
                    };
                } catch (err) {
                    return { ...app, has_inspection: false, has_assessment: false, has_recommendation: false };
                }
            }));

            res.json({
                success: true,
                applications: appsWithFindings,
                total: total
            });
        } catch (error) {
            console.error('Get all applications error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to fetch applications',
                message: error.message
            });
        }
    }
}

module.exports = AdminController;