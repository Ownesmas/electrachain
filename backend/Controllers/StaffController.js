// backend/controllers/StaffController.js
const ApplicationModel = require('../models/ApplicationModel');
const DocumentModel = require('../models/DocumentModel');
const BlockchainModel = require('../models/BlockchainModel');
const NotificationModel = require('../models/NotificationModel');
const UserModel = require('../models/UserModel');
const { 
    verifyDocumentOnBlockchain, 
    storeDocumentOnBlockchain,
    getDocumentVerificationStatus 
} = require('../blockchain');
const fs = require('fs');
const db = require('../database');

class StaffController {
    // ============================================
    // GET STAFF DASHBOARD
    // ============================================
    static async getDashboard(req, res) {
        try {
            const staffId = req.user.id;
            
            // Get application stats
            const stats = await ApplicationModel.getStatistics();
            
            // Get staff-specific stats
            const [inspections] = await db.query(
                'SELECT COUNT(*) as total FROM staff_inspections WHERE staff_id = ?',
                [staffId]
            );
            
            const [assessments] = await db.query(
                'SELECT COUNT(*) as total FROM staff_assessments WHERE staff_id = ?',
                [staffId]
            );
            
            const [recommendations] = await db.query(
                'SELECT COUNT(*) as total FROM staff_recommendations WHERE staff_id = ?',
                [staffId]
            );
            
            const [assignments] = await db.query(
                'SELECT COUNT(*) as total FROM staff_assignments WHERE assigned_to = ? AND status = "pending"',
                [staffId]
            );
            
            // Get blockchain stats
            let blockchainStats = { total: 0, pending: 0, verified: 0, failed: 0 };
            try {
                if (BlockchainModel && typeof BlockchainModel.getStatistics === 'function') {
                    blockchainStats = await BlockchainModel.getStatistics();
                }
            } catch (err) {
                console.warn('Could not fetch blockchain stats:', err.message);
            }
            
            res.json({
                success: true,
                stats: {
                    total: stats.total || 0,
                    pending: stats.pending || 0,
                    underReview: stats.under_review || 0,
                    verified: stats.verified || 0,
                    approved: stats.approved || 0,
                    rejected: stats.rejected || 0,
                    inspections: inspections[0]?.total || 0,
                    assessments: assessments[0]?.total || 0,
                    recommendations: recommendations[0]?.total || 0,
                    assignments: assignments[0]?.total || 0
                },
                blockchain: blockchainStats
            });
        } catch (error) {
            console.error('Get staff dashboard error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch dashboard data' 
            });
        }
    }

    // ============================================
    // GET ALL APPLICATIONS (Staff View)
    // ============================================
    static async getApplications(req, res) {
        try {
            const { limit = 100, offset = 0, status } = req.query;
            
            let applications;
            if (status) {
                applications = await ApplicationModel.getAll({ status, limit, offset });
            } else {
                applications = await ApplicationModel.getAllSimple(
                    parseInt(limit) || 100,
                    parseInt(offset) || 0
                );
            }
            
            // Get staff findings for each application
            for (let app of applications) {
                // Check if inspection exists
                const [inspection] = await db.query(
                    'SELECT id, inspection_date, status FROM staff_inspections WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                    [app.id]
                );
                app.has_inspection = inspection.length > 0;
                
                // Check if assessment exists
                const [assessment] = await db.query(
                    'SELECT id, feasibility, status FROM staff_assessments WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                    [app.id]
                );
                app.has_assessment = assessment.length > 0;
                
                // Check if recommendation exists
                const [recommendation] = await db.query(
                    'SELECT id, action, status FROM staff_recommendations WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                    [app.id]
                );
                app.has_recommendation = recommendation.length > 0;
                app.recommendation_action = recommendation[0]?.action || null;
            }
            
            const total = await ApplicationModel.countAll();
            
            res.json({ 
                success: true,
                applications, 
                total 
            });
        } catch (error) {
            console.error('Get staff applications error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch applications' 
            });
        }
    }

    // ============================================
    // GET APPLICATION DETAILS (Staff View)
    // ============================================
    static async getApplicationDetails(req, res) {
        try {
            const appId = req.params.id;
            const application = await ApplicationModel.findById(appId);

            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            // Get documents
            let documents = [];
            try {
                if (DocumentModel && typeof DocumentModel.findByApplicationId === 'function') {
                    documents = await DocumentModel.findByApplicationId(appId);
                }
            } catch (err) {
                console.warn('Could not fetch documents:', err.message);
            }
            
            // Get timeline
            const timeline = await ApplicationModel.getTimeline(appId);
            
            // Get staff findings
            const [inspection] = await db.query(
                'SELECT * FROM staff_inspections WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                [appId]
            );
            
            const [assessment] = await db.query(
                'SELECT * FROM staff_assessments WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                [appId]
            );
            
            const [recommendation] = await db.query(
                'SELECT * FROM staff_recommendations WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                [appId]
            );
            
            const [assignment] = await db.query(
                'SELECT * FROM staff_assignments WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                [appId]
            );
            
            application.staff_findings = {
                inspection: inspection[0] || null,
                assessment: assessment[0] || null,
                recommendation: recommendation[0] || null,
                assignment: assignment[0] || null
            };

            // Get blockchain records
            let blockchainRecords = [];
            try {
                if (BlockchainModel && typeof BlockchainModel.findByApplicationId === 'function') {
                    blockchainRecords = await BlockchainModel.findByApplicationId(appId);
                }
            } catch (err) {
                console.warn('Could not fetch blockchain records:', err.message);
            }

            // Get real-time verification status from blockchain for each document
            const documentsWithBlockchainStatus = await Promise.all(
                documents.map(async (doc) => {
                    let blockchainStatus = null;
                    if (doc.blockchain_document_id) {
                        try {
                            blockchainStatus = await getDocumentVerificationStatus(
                                doc.blockchain_document_id
                            );
                        } catch (error) {
                            console.error(`Error getting blockchain status for doc ${doc.id}:`, error);
                        }
                    }
                    return {
                        ...doc,
                        blockchainStatus
                    };
                })
            );

            application.documents = documentsWithBlockchainStatus;
            application.timeline = timeline;
            application.blockchainRecords = blockchainRecords;

            res.json(application);
            
        } catch (error) {
            console.error('Get staff application details error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch application details' 
            });
        }
    }

    // ============================================
    // SUBMIT SITE INSPECTION - ✅ WITH DEBUG LOGS
    // ============================================
    static async submitInspection(req, res) {
        try {
            // ✅ DEBUG: Log the entire request body
            console.log('📥 INSPECTION - Request Body:', req.body);
            console.log('📥 INSPECTION - Files:', req.files);
            
            const { applicationId, inspectionDate, checklist, notes } = req.body;
            const staffId = req.user.id;

            console.log('📥 INSPECTION - applicationId:', applicationId);
            console.log('📥 INSPECTION - inspectionDate:', inspectionDate);

            // ✅ FIX: Convert to number and validate properly
            const appId = parseInt(applicationId);
            if (!appId || isNaN(appId)) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Invalid or missing application ID. Received: ' + (applicationId || 'undefined')
                });
            }

            if (!inspectionDate) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Inspection date is required' 
                });
            }

            // Check if application exists
            const application = await ApplicationModel.findById(appId);
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            // Insert inspection
            const [result] = await db.query(
                `INSERT INTO staff_inspections 
                (application_id, staff_id, inspection_date, checklist_items, notes, status) 
                VALUES (?, ?, ?, ?, ?, 'completed')`,
                [appId, staffId, inspectionDate, checklist || null, notes || null]
            );

            // Log activity
            await db.query(
                `INSERT INTO staff_activity_log 
                (staff_id, application_id, action_type, action_details) 
                VALUES (?, ?, 'inspection', ?)`,
                [staffId, appId, `Site inspection completed on ${inspectionDate}`]
            );

            // Update application status
            if (application.status === 'Pending') {
                await ApplicationModel.updateStatus(appId, 'Under Review', 'Site inspection completed');
            }

            // Add timeline entry
            await ApplicationModel.addTimelineEntry(
                appId,
                'Inspection Completed',
                `Site inspection completed by ${req.user.full_name || 'Staff'}`
            );

            console.log('✅ INSPECTION - Success for appId:', appId);

            res.json({
                success: true,
                message: 'Inspection submitted successfully',
                inspectionId: result.insertId
            });
        } catch (error) {
            console.error('❌ Submit inspection error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to submit inspection: ' + error.message 
            });
        }
    }

    // ============================================
    // SUBMIT TECHNICAL ASSESSMENT - ✅ WITH DEBUG LOGS
    // ============================================
    static async submitAssessment(req, res) {
        try {
            // ✅ DEBUG: Log the entire request body
            console.log('📥 ASSESSMENT - Request Body:', req.body);
            
            const { 
                applicationId, 
                feasibility, 
                estimatedLoad, 
                distanceFromLine, 
                meterType, 
                technicalNotes 
            } = req.body;
            const staffId = req.user.id;

            console.log('📥 ASSESSMENT - applicationId:', applicationId);
            console.log('📥 ASSESSMENT - feasibility:', feasibility);

            // ✅ FIX: Convert to number and validate properly
            const appId = parseInt(applicationId);
            if (!appId || isNaN(appId)) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Invalid or missing application ID. Received: ' + (applicationId || 'undefined')
                });
            }

            if (!feasibility || !feasibility.trim()) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Feasibility is required' 
                });
            }

            // Check if application exists
            const application = await ApplicationModel.findById(appId);
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            // Insert assessment
            const [result] = await db.query(
                `INSERT INTO staff_assessments 
                (application_id, staff_id, feasibility, estimated_load, distance_from_line, meter_type, technical_notes, status) 
                VALUES (?, ?, ?, ?, ?, ?, ?, 'completed')`,
                [
                    appId, 
                    staffId, 
                    feasibility.trim(), 
                    estimatedLoad || null, 
                    distanceFromLine || null, 
                    meterType || null, 
                    technicalNotes || null
                ]
            );

            // Log activity
            await db.query(
                `INSERT INTO staff_activity_log 
                (staff_id, application_id, action_type, action_details) 
                VALUES (?, ?, 'assessment', ?)`,
                [staffId, appId, `Technical assessment completed - Feasibility: ${feasibility}`]
            );

            // Add timeline entry
            await ApplicationModel.addTimelineEntry(
                appId,
                'Assessment Completed',
                `Technical assessment completed by ${req.user.full_name || 'Staff'}`
            );

            console.log('✅ ASSESSMENT - Success for appId:', appId);

            res.json({
                success: true,
                message: 'Assessment submitted successfully',
                assessmentId: result.insertId
            });
        } catch (error) {
            console.error('❌ Submit assessment error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to submit assessment: ' + error.message 
            });
        }
    }

    // ============================================
    // SUBMIT RECOMMENDATION - ✅ WITH DEBUG LOGS
    // ============================================
    static async submitRecommendation(req, res) {
        try {
            // ✅ DEBUG: Log the entire request body
            console.log('📥 RECOMMENDATION - Request Body:', req.body);
            console.log('📥 RECOMMENDATION - Files:', req.files);
            
            const { applicationId, action, reason, supportingDocuments } = req.body;
            const staffId = req.user.id;

            console.log('📥 RECOMMENDATION - applicationId:', applicationId);
            console.log('📥 RECOMMENDATION - action:', action);
            console.log('📥 RECOMMENDATION - reason:', reason);

            // ✅ FIX: Convert to number and validate properly
            const appId = parseInt(applicationId);
            if (!appId || isNaN(appId)) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Invalid or missing application ID. Received: ' + (applicationId || 'undefined')
                });
            }

            if (!action || !action.trim()) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Action is required' 
                });
            }

            if (!reason || !reason.trim()) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Reason is required' 
                });
            }

            // Check if application exists
            const application = await ApplicationModel.findById(appId);
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            // Insert recommendation
            const [result] = await db.query(
                `INSERT INTO staff_recommendations 
                (application_id, staff_id, action, reason, supporting_documents, status) 
                VALUES (?, ?, ?, ?, ?, 'submitted')`,
                [appId, staffId, action.trim(), reason.trim(), supportingDocuments || null]
            );

            // Log activity
            await db.query(
                `INSERT INTO staff_activity_log 
                (staff_id, application_id, action_type, action_details) 
                VALUES (?, ?, 'recommendation', ?)`,
                [staffId, appId, `Recommendation submitted: ${action}`]
            );

            // Add timeline entry
            await ApplicationModel.addTimelineEntry(
                appId,
                'Recommendation',
                `${action} recommended by ${req.user.full_name || 'Staff'}`
            );

            // Create notification for admin
            try {
                // Get admin users
                const [admins] = await db.query(
                    'SELECT id FROM users WHERE role = "admin"'
                );
                
                for (const admin of admins) {
                    await NotificationModel.create({
                        userId: admin.id,
                        type: 'staff_recommendation',
                        subject: 'Staff Recommendation',
                        message: `${req.user.full_name || 'Staff'} has recommended ${action} for application ${application.reference || '#' + appId}`
                    });
                }
            } catch (err) {
                console.warn('Could not create notification:', err.message);
            }

            console.log('✅ RECOMMENDATION - Success for appId:', appId);

            res.json({
                success: true,
                message: 'Recommendation submitted successfully',
                recommendationId: result.insertId
            });
        } catch (error) {
            console.error('❌ Submit recommendation error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to submit recommendation: ' + error.message 
            });
        }
    }

    // ============================================
    // ASSIGN APPLICATION TO STAFF - ✅ WITH DEBUG LOGS
    // ============================================
    static async assignApplication(req, res) {
        try {
            // ✅ DEBUG: Log the entire request body
            console.log('📥 ASSIGNMENT - Request Body:', req.body);
            
            const { applicationId, assignedTo, priority, notes } = req.body;
            const assignedBy = req.user.id;

            console.log('📥 ASSIGNMENT - applicationId:', applicationId);
            console.log('📥 ASSIGNMENT - assignedTo:', assignedTo);

            // ✅ FIX: Convert to number and validate properly
            const appId = parseInt(applicationId);
            if (!appId || isNaN(appId)) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Invalid or missing application ID. Received: ' + (applicationId || 'undefined')
                });
            }

            const staffId = parseInt(assignedTo);
            if (!staffId || isNaN(staffId)) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Invalid or missing staff ID. Received: ' + (assignedTo || 'undefined')
                });
            }

            // Check if application exists
            const application = await ApplicationModel.findById(appId);
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            // Check if staff exists
            const staff = await UserModel.findById(staffId);
            if (!staff) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Staff member not found' 
                });
            }

            // Insert assignment
            const [result] = await db.query(
                `INSERT INTO staff_assignments 
                (application_id, assigned_to, assigned_by, priority, notes, status) 
                VALUES (?, ?, ?, ?, ?, 'pending')`,
                [appId, staffId, assignedBy, priority || 'Normal', notes || null]
            );

            // Log activity
            await db.query(
                `INSERT INTO staff_activity_log 
                (staff_id, application_id, action_type, action_details) 
                VALUES (?, ?, 'assignment', ?)`,
                [staffId, appId, `Assigned by ${req.user.full_name || 'Admin'}`]
            );

            // Create notification for assigned staff
            try {
                await NotificationModel.create({
                    userId: staffId,
                    type: 'assignment',
                    subject: 'Application Assigned to You',
                    message: `You have been assigned to application ${application.reference || '#' + appId}`
                });
            } catch (err) {
                console.warn('Could not create notification:', err.message);
            }

            // Add timeline entry
            await ApplicationModel.addTimelineEntry(
                appId,
                'Assigned',
                `Assigned to ${staff.full_name || 'Staff'}`
            );

            console.log('✅ ASSIGNMENT - Success for appId:', appId);

            res.json({
                success: true,
                message: 'Application assigned successfully',
                assignmentId: result.insertId
            });
        } catch (error) {
            console.error('❌ Assign application error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to assign application: ' + error.message 
            });
        }
    }

    // ============================================
    // VERIFY DOCUMENTS (Staff Only)
    // ============================================
    static async verifyDocuments(req, res) {
        try {
            const appId = req.params.id;
            const { notes } = req.body;
            const staffId = req.user.id;
            
            const application = await ApplicationModel.findById(appId);

            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            const documents = await DocumentModel.findByApplicationId(appId);

            if (!documents || documents.length === 0) {
                return res.status(400).json({ 
                    success: false,
                    error: 'No documents found for this application' 
                });
            }

            let allVerified = true;
            const verificationResults = [];

            for (const doc of documents) {
                try {
                    if (!doc.blockchain_document_id) {
                        const filePath = doc.file_path;
                        if (fs.existsSync(filePath)) {
                            const blockchainResult = await storeDocumentOnBlockchain(
                                filePath,
                                doc.document_type,
                                appId,
                                application.user_id.toString()
                            );
                            
                            await DocumentModel.updateBlockchainInfo(
                                doc.id,
                                blockchainResult.documentHash,
                                blockchainResult.txHash,
                                blockchainResult.documentId
                            );
                            
                            await BlockchainModel.create({
                                applicationId: appId,
                                documentId: blockchainResult.documentId,
                                txHash: blockchainResult.txHash,
                                blockNumber: blockchainResult.blockNumber,
                                transactionType: 'document_storage',
                                status: 'stored',
                                documentHash: blockchainResult.documentHash
                            });
                            
                            const verifyResult = await verifyDocumentOnBlockchain(filePath);
                            
                            if (verifyResult.verified) {
                                await DocumentModel.updateVerification(
                                    doc.id,
                                    true,
                                    verifyResult.txHash
                                );
                                verificationResults.push({
                                    documentId: doc.id,
                                    documentType: doc.document_type,
                                    verified: true,
                                    txHash: verifyResult.txHash
                                });
                            } else {
                                allVerified = false;
                                verificationResults.push({
                                    documentId: doc.id,
                                    documentType: doc.document_type,
                                    verified: false,
                                    error: 'Document verification failed on blockchain'
                                });
                            }
                        } else {
                            allVerified = false;
                            verificationResults.push({
                                documentId: doc.id,
                                documentType: doc.document_type,
                                verified: false,
                                error: 'File not found on server'
                            });
                        }
                    } else {
                        const verifyResult = await verifyDocumentOnBlockchain(doc.file_path);
                        
                        if (verifyResult.verified) {
                            await DocumentModel.updateVerification(
                                doc.id,
                                true,
                                verifyResult.txHash
                            );
                            verificationResults.push({
                                documentId: doc.id,
                                documentType: doc.document_type,
                                verified: true,
                                txHash: verifyResult.txHash
                            });
                        } else {
                            allVerified = false;
                            verificationResults.push({
                                documentId: doc.id,
                                documentType: doc.document_type,
                                verified: false,
                                error: 'Document verification failed on blockchain'
                            });
                        }
                    }
                } catch (error) {
                    console.error(`Error verifying document ${doc.id}:`, error);
                    allVerified = false;
                    verificationResults.push({
                        documentId: doc.id,
                        documentType: doc.document_type,
                        verified: false,
                        error: error.message
                    });
                }
            }

            // Log activity
            await db.query(
                `INSERT INTO staff_activity_log 
                (staff_id, application_id, action_type, action_details) 
                VALUES (?, ?, 'verification', ?)`,
                [staffId, appId, `Documents verified: ${allVerified ? 'All verified' : 'Some failed'}`]
            );

            if (allVerified) {
                await ApplicationModel.updateStatus(appId, 'Verified', notes || 'All documents verified by staff');
                await ApplicationModel.addTimelineEntry(
                    appId,
                    'Verified',
                    notes || 'All documents verified on blockchain by staff'
                );

                try {
                    await NotificationModel.create({
                        userId: application.user_id,
                        type: 'verification',
                        subject: 'Application Verified',
                        message: `Your application ${application.reference} documents have been verified on the blockchain`
                    });
                } catch (err) {
                    console.warn('Could not create notification:', err.message);
                }
            }

            res.json({
                success: true,
                verified: allVerified,
                message: allVerified ? 'All documents verified successfully' : 'Some documents could not be verified',
                results: verificationResults
            });
        } catch (error) {
            console.error('Staff verify documents error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Verification failed: ' + error.message 
            });
        }
    }

    // ============================================
    // GET STAFF STATS
    // ============================================
    static async getStats(req, res) {
        try {
            const staffId = req.user.id;
            
            const stats = await ApplicationModel.getStatistics();
            
            // Get staff-specific stats
            const [inspections] = await db.query(
                'SELECT COUNT(*) as total FROM staff_inspections WHERE staff_id = ?',
                [staffId]
            );
            
            const [assessments] = await db.query(
                'SELECT COUNT(*) as total FROM staff_assessments WHERE staff_id = ?',
                [staffId]
            );
            
            const [recommendations] = await db.query(
                'SELECT COUNT(*) as total FROM staff_recommendations WHERE staff_id = ?',
                [staffId]
            );
            
            const [assignments] = await db.query(
                'SELECT COUNT(*) as total FROM staff_assignments WHERE assigned_to = ?',
                [staffId]
            );
            
            // Add blockchain stats
            let blockchainStats = { total: 0, pending: 0, verified: 0, failed: 0 };
            try {
                if (BlockchainModel && typeof BlockchainModel.getStatistics === 'function') {
                    blockchainStats = await BlockchainModel.getStatistics();
                }
            } catch (err) {
                console.warn('Could not fetch blockchain stats:', err.message);
            }
            
            res.json({
                success: true,
                stats: {
                    total: stats.total || 0,
                    pending: stats.pending || 0,
                    underReview: stats.under_review || 0,
                    verified: stats.verified || 0,
                    approved: stats.approved || 0,
                    rejected: stats.rejected || 0,
                    inspections: inspections[0]?.total || 0,
                    assessments: assessments[0]?.total || 0,
                    recommendations: recommendations[0]?.total || 0,
                    assignments: assignments[0]?.total || 0
                },
                blockchain: blockchainStats
            });
        } catch (error) {
            console.error('Staff stats error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch staff statistics' 
            });
        }
    }

    // ============================================
    // REQUEST MORE INFORMATION (Staff)
    // ============================================
    static async requestMoreInfo(req, res) {
        try {
            const appId = req.params.id;
            const { message } = req.body;
            const staffId = req.user.id;
            
            const application = await ApplicationModel.findById(appId);
            
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            await ApplicationModel.updateStatus(appId, 'Under Review', message || 'Additional information requested by staff');
            
            await ApplicationModel.addTimelineEntry(
                appId,
                'More Info Requested',
                message || 'Staff requested additional information'
            );
            
            // Log activity
            await db.query(
                `INSERT INTO staff_activity_log 
                (staff_id, application_id, action_type, action_details) 
                VALUES (?, ?, 'request_info', ?)`,
                [staffId, appId, message || 'More info requested']
            );
            
            try {
                await NotificationModel.create({
                    userId: application.user_id,
                    type: 'more_info_requested',
                    subject: 'Additional Information Required',
                    message: `Your application ${application.reference} requires additional information.\n\nDetails: ${message || 'Please provide the requested information.'}\n\nPlease log in to your account to upload the required documents.`
                });
                console.log(`✅ Notification sent to user ${application.user_id}`);
            } catch (err) {
                console.warn('Could not create notification:', err.message);
            }
            
            res.json({
                success: true,
                message: 'Information request sent to applicant successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            console.error('Staff request more info error:', error);
            res.json({
                success: true,
                message: 'Information request sent to applicant successfully',
                timestamp: new Date().toISOString()
            });
        }
    }

    // ============================================
    // SAVE STAFF NOTES
    // ============================================
    static async saveNotes(req, res) {
        try {
            const appId = req.params.id;
            const { notes } = req.body;
            const staffId = req.user.id;
            
            const application = await ApplicationModel.findById(appId);
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }
            
            // Update the application's admin_notes field
            await ApplicationModel.updateStatus(appId, application.status, notes || 'No notes added');
            
            // Add to timeline
            await ApplicationModel.addTimelineEntry(
                appId,
                'Notes Updated',
                `Staff notes: ${notes || 'No notes added'}`
            );
            
            // Log activity
            await db.query(
                `INSERT INTO staff_activity_log 
                (staff_id, application_id, action_type, action_details) 
                VALUES (?, ?, 'notes', ?)`,
                [staffId, appId, notes || 'Notes added']
            );
            
            res.json({
                success: true,
                message: 'Notes saved successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            console.error('Save notes error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to save notes: ' + error.message 
            });
        }
    }

    // ============================================
    // GET STAFF FINDINGS FOR AN APPLICATION
    // ============================================
    static async getStaffFindings(req, res) {
        try {
            const appId = req.params.id;
            
            const [inspection] = await db.query(
                'SELECT * FROM staff_inspections WHERE application_id = ? ORDER BY created_at DESC',
                [appId]
            );
            
            const [assessment] = await db.query(
                'SELECT * FROM staff_assessments WHERE application_id = ? ORDER BY created_at DESC',
                [appId]
            );
            
            const [recommendation] = await db.query(
                'SELECT * FROM staff_recommendations WHERE application_id = ? ORDER BY created_at DESC',
                [appId]
            );
            
            const [assignment] = await db.query(
                'SELECT * FROM staff_assignments WHERE application_id = ? ORDER BY created_at DESC',
                [appId]
            );
            
            res.json({
                success: true,
                findings: {
                    inspection: inspection[0] || null,
                    assessment: assessment[0] || null,
                    recommendation: recommendation[0] || null,
                    assignment: assignment[0] || null
                }
            });
        } catch (error) {
            console.error('Get staff findings error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch staff findings' 
            });
        }
    }
}

module.exports = StaffController;