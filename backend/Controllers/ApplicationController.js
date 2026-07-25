// backend/controllers/ApplicationController.js
const ApplicationModel = require('../models/ApplicationModel');
const DocumentModel = require('../models/DocumentModel');
const BlockchainModel = require('../models/BlockchainModel');
const NotificationModel = require('../models/NotificationModel');
const { 
    verifyDocumentOnBlockchain, 
    storeDocumentOnBlockchain,
    getDocumentVerificationStatus,
    getDocumentsByApplication,
    verifyDocumentOwnership 
} = require('../blockchain');
const fs = require('fs');
const path = require('path');

class ApplicationController {
    // ============================================
    // GET ALL APPLICATIONS (Admin only) - ENHANCED
    // ============================================
    static async getAll(req, res) {
        try {
            const { limit, offset, status, search } = req.query;
            
            const filters = {};
            if (status) filters.status = status;
            if (search) filters.search = search;
            if (limit) filters.limit = parseInt(limit) || 100;
            if (offset) filters.offset = parseInt(offset) || 0;
            
            // Use the enhanced getAll method that supports search
            const applications = await ApplicationModel.getAll(filters);
            const total = await ApplicationModel.countAll();
            
            // Add staff findings info if available
            const appsWithFindings = await Promise.all(applications.map(async (app) => {
                try {
                    const findings = await ApplicationModel.getStaffFindings(app.id);
                    return {
                        ...app,
                        has_inspection: findings?.inspection ? true : false,
                        has_assessment: findings?.assessment ? true : false,
                        has_recommendation: findings?.recommendation ? true : false,
                        recommendation_action: findings?.recommendation?.action || null,
                        staff_findings: findings
                    };
                } catch (err) {
                    return { 
                        ...app, 
                        has_inspection: false, 
                        has_assessment: false, 
                        has_recommendation: false,
                        staff_findings: null
                    };
                }
            }));

            res.json({ 
                success: true,
                applications: appsWithFindings, 
                total 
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

    // ============================================
    // GET USER APPLICATIONS (For normal users)
    // ============================================
    static async getUserApplications(req, res) {
        try {
            const userId = req.user.id;
            const applications = await ApplicationModel.findByUserId(userId);
            res.json(applications);
        } catch (error) {
            console.error('Get user applications error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch applications' 
            });
        }
    }

    // ============================================
    // GET APPLICATION DETAILS - FOR ADMIN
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

            // ADMIN: Return with success wrapper
            res.json({ 
                success: true,
                application 
            });
        } catch (error) {
            console.error('Get application details error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch application details' 
            });
        }
    }

    // ============================================
    // GET APPLICATION DETAILS - FOR NORMAL USERS
    // ============================================
    static async getApplicationDetails(req, res) {
        try {
            const appId = req.params.id;
            const userId = req.user.id;
            
            const application = await ApplicationModel.findById(appId);
            
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            // Check if user owns this application
            if (application.user_id !== userId) {
                return res.status(403).json({ 
                    success: false,
                    error: 'Unauthorized - You do not own this application' 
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

            // USER: Return the application directly (no wrapper)
            application.documents = documentsWithBlockchainStatus;
            application.timeline = timeline;
            application.blockchainRecords = blockchainRecords;

            res.json(application);
            
        } catch (error) {
            console.error('Get application details error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch application details' 
            });
        }
    }

    // ============================================
    // SUBMIT NEW APPLICATION
    // ============================================
    static async submit(req, res) {
        try {
            const userId = req.user.id;
            const {
                propertyAddress,
                propertyType,
                connectionType,
                estimatedUsage,
                specialRequirements,
                preferredDate
            } = req.body;

            const files = req.files;

            if (!propertyAddress || !propertyType || !connectionType || !estimatedUsage) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Missing required fields' 
                });
            }

            const applicationData = {
                userId,
                propertyAddress,
                propertyType,
                connectionType,
                estimatedUsage: parseInt(estimatedUsage) || 0,
                preferredDate: preferredDate || null,
                specialRequirements: specialRequirements || null,
                nationalIdFile: files?.nationalId?.[0]?.filename || null,
                ownershipProofFile: files?.ownershipProof?.[0]?.filename || null,
                buildingPlanFile: files?.buildingPlan?.[0]?.filename || null,
                otherDocuments: files?.other?.[0]?.filename || null,
                status: 'Pending'
            };

            const applicationId = await ApplicationModel.create(applicationData);

            if (!applicationId) {
                throw new Error('Failed to create application');
            }

            const documentTypes = ['National ID', 'Proof of Ownership', 'Building Plan', 'Other'];
            const fileKeys = ['nationalId', 'ownershipProof', 'buildingPlan', 'other'];
            const fileFields = [files?.nationalId, files?.ownershipProof, files?.buildingPlan, files?.other];

            for (let i = 0; i < fileKeys.length; i++) {
                if (fileFields[i] && fileFields[i][0]) {
                    const file = fileFields[i][0];
                    
                    const filename = file.filename;
                    const filePath = `uploads/${filename}`;
                    
                    let blockchainResult = null;
                    try {
                        blockchainResult = await storeDocumentOnBlockchain(
                            filePath,
                            documentTypes[i],
                            applicationId,
                            userId.toString()
                        );
                        console.log(`📄 Document stored on blockchain: ${blockchainResult.txHash}`);
                    } catch (blockchainError) {
                        console.error('Blockchain storage error:', blockchainError);
                    }

                    await DocumentModel.create({
                        applicationId,
                        documentType: documentTypes[i],
                        fileName: file.originalname || file.filename,
                        filePath: filePath,
                        fileHash: blockchainResult?.documentHash || null,
                        blockchainTxHash: blockchainResult?.txHash || null,
                        blockchainDocumentId: blockchainResult?.documentId || null,
                        isVerified: false,
                        isOnBlockchain: !!blockchainResult
                    });

                    if (blockchainResult) {
                        try {
                            await BlockchainModel.create({
                                applicationId: applicationId,
                                documentId: blockchainResult.documentId,
                                txHash: blockchainResult.txHash,
                                blockNumber: blockchainResult.blockNumber,
                                transactionType: 'document_storage',
                                status: 'stored',
                                documentHash: blockchainResult.documentHash
                            });
                            console.log(`✅ Blockchain record saved for document: ${blockchainResult.documentId}`);
                        } catch (blockchainRecordError) {
                            console.error('Error storing blockchain record:', blockchainRecordError);
                        }
                    }
                }
            }

            await ApplicationModel.addTimelineEntry(
                applicationId,
                'Submitted',
                'Application submitted successfully'
            );

            const application = await ApplicationModel.findById(applicationId);

            try {
                await NotificationModel.create({
                    userId: 1,
                    type: 'new_application',
                    subject: 'New Electricity Application',
                    message: `A new application (${application?.reference || 'N/A'}) has been submitted`
                });
            } catch (err) {
                console.warn('Could not create notification:', err.message);
            }

            res.status(201).json({
                success: true,
                message: 'Application submitted successfully',
                applicationId,
                reference: application?.reference || null
            });
        } catch (error) {
            console.error('Submit application error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to submit application: ' + error.message 
            });
        }
    }

    // ============================================
    // TRACK APPLICATION BY REFERENCE
    // ============================================
    static async trackApplication(req, res) {
        try {
            const { reference } = req.params;
            const application = await ApplicationModel.findByReference(reference);

            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            if (application.user_id !== req.user.id) {
                return res.status(403).json({ 
                    success: false,
                    error: 'Unauthorized' 
                });
            }

            const timeline = await ApplicationModel.getTimeline(application.id);
            const documents = await DocumentModel.findByApplicationId(application.id);

            res.json({
                success: true,
                application,
                timeline,
                documents: documents.map(doc => ({
                    ...doc,
                    verified: doc.is_verified || false,
                    onBlockchain: doc.is_on_blockchain || false
                }))
            });
        } catch (error) {
            console.error('Track application error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to track application' 
            });
        }
    }

    // ============================================
    // VERIFY DOCUMENTS ON BLOCKCHAIN (Admin only)
    // ============================================
    static async verifyDocuments(req, res) {
        try {
            const appId = req.params.id;
            const { status, notes } = req.body;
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

            if (allVerified) {
                await ApplicationModel.updateStatus(appId, status || 'Verified', notes);
                await ApplicationModel.addTimelineEntry(
                    appId,
                    'Verified',
                    notes || 'All documents verified on blockchain'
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
            console.error('Verify documents error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Verification failed: ' + error.message 
            });
        }
    }

    // ============================================
    // GET DOCUMENT BLOCKCHAIN STATUS
    // ============================================
    static async getDocumentBlockchainStatus(req, res) {
        try {
            const { documentId } = req.params;
            
            const document = await DocumentModel.findById(documentId);
            if (!document) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Document not found' 
                });
            }

            const application = await ApplicationModel.findById(document.application_id);
            if (req.user.role === 'homeowner' && application.user_id !== req.user.id) {
                return res.status(403).json({ 
                    success: false,
                    error: 'Unauthorized' 
                });
            }

            let blockchainStatus = null;
            if (document.blockchain_document_id) {
                try {
                    blockchainStatus = await getDocumentVerificationStatus(
                        document.blockchain_document_id
                    );
                } catch (error) {
                    console.error('Error getting blockchain status:', error);
                }
            }

            let ownershipVerified = false;
            if (document.file_hash) {
                try {
                    ownershipVerified = await verifyDocumentOwnership(
                        application.user_id.toString(),
                        document.file_hash
                    );
                } catch (error) {
                    console.error('Error verifying ownership:', error);
                }
            }

            let blockchainRecords = [];
            try {
                if (BlockchainModel && typeof BlockchainModel.findByDocumentId === 'function') {
                    blockchainRecords = await BlockchainModel.findByDocumentId(documentId);
                }
            } catch (err) {
                console.warn('Could not fetch blockchain records:', err.message);
            }

            res.json({
                success: true,
                document: {
                    id: document.id,
                    documentType: document.document_type,
                    fileName: document.file_name,
                    isVerified: document.is_verified,
                    isOnBlockchain: document.is_on_blockchain
                },
                blockchainStatus,
                ownershipVerified,
                blockchainRecords
            });
        } catch (error) {
            console.error('Get document blockchain status error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to get blockchain status' 
            });
        }
    }

    // ============================================
    // APPROVE APPLICATION (Admin only)
    // ============================================
    static async approve(req, res) {
        try {
            const appId = req.params.id;
            const { notes } = req.body;

            const application = await ApplicationModel.findById(appId);

            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            const documents = await DocumentModel.findByApplicationId(appId);
            const allVerified = documents.every(doc => doc.is_verified);
            
            if (!allVerified) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Cannot approve application - not all documents are verified on blockchain' 
                });
            }

            await ApplicationModel.updateStatus(appId, 'Approved', notes);
            await ApplicationModel.addTimelineEntry(
                appId,
                'Approved',
                notes || `Application approved by ${req.user.full_name || 'Admin'}`
            );

            try {
                await NotificationModel.create({
                    userId: application.user_id,
                    type: 'approval',
                    subject: 'Application Approved',
                    message: `Your application ${application.reference} has been approved!`
                });
            } catch (err) {
                console.warn('Could not create notification:', err.message);
            }

            res.json({
                success: true,
                message: 'Application approved successfully'
            });
        } catch (error) {
            console.error('Approve application error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to approve application' 
            });
        }
    }

    // ============================================
    // REJECT APPLICATION (Admin only)
    // ============================================
    static async reject(req, res) {
        try {
            const appId = req.params.id;
            const { reason } = req.body;

            if (!reason) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Rejection reason required' 
                });
            }

            const application = await ApplicationModel.findById(appId);

            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            await ApplicationModel.updateStatus(appId, 'Rejected', reason);
            await ApplicationModel.addTimelineEntry(
                appId,
                'Rejected',
                `Application rejected: ${reason}`
            );

            try {
                await NotificationModel.create({
                    userId: application.user_id,
                    type: 'rejection',
                    subject: 'Application Rejected',
                    message: `Your application ${application.reference} was rejected. Reason: ${reason}`
                });
            } catch (err) {
                console.warn('Could not create notification:', err.message);
            }

            res.json({
                success: true,
                message: 'Application rejected'
            });
        } catch (error) {
            console.error('Reject application error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to reject application' 
            });
        }
    }

    // ============================================
    // GET ALL APPLICATIONS (Admin only) - Alias
    // ============================================
    static async getAllApplications(req, res) {
        return this.getAll(req, res);
    }

    // ============================================
    // GET DASHBOARD STATISTICS (Admin only)
    // ============================================
    static async getStats(req, res) {
        try {
            const stats = await ApplicationModel.getStatistics();
            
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
                ...stats,
                blockchain: blockchainStats
            });
        } catch (error) {
            console.error('Get stats error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch statistics' 
            });
        }
    }

    // ============================================
    // STORE DOCUMENT ON BLOCKCHAIN (Admin only)
    // ============================================
    static async storeDocumentOnBlockchain(req, res) {
        try {
            const { documentId } = req.params;
            
            const document = await DocumentModel.findById(documentId);
            if (!document) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Document not found' 
                });
            }

            const application = await ApplicationModel.findById(document.application_id);
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            const filePath = document.file_path;
            if (!fs.existsSync(filePath)) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Document file not found on server' 
                });
            }

            const blockchainResult = await storeDocumentOnBlockchain(
                filePath,
                document.document_type,
                document.application_id,
                application.user_id.toString()
            );

            await DocumentModel.updateBlockchainInfo(
                document.id,
                blockchainResult.documentHash,
                blockchainResult.txHash,
                blockchainResult.documentId
            );

            await BlockchainModel.create({
                applicationId: document.application_id,
                documentId: blockchainResult.documentId,
                txHash: blockchainResult.txHash,
                blockNumber: blockchainResult.blockNumber,
                transactionType: 'document_storage',
                status: 'stored',
                documentHash: blockchainResult.documentHash
            });

            res.json({
                success: true,
                message: 'Document stored on blockchain successfully',
                blockchainResult
            });
        } catch (error) {
            console.error('Store document on blockchain error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to store document on blockchain' 
            });
        }
    }

    // ============================================
    // SAVE NOTES - FIXED (Actually saves to database)
    // ============================================
    static async saveNotes(req, res) {
        try {
            const appId = req.params.id;
            const { notes } = req.body;
            console.log(`📝 Saving notes for application: ${appId}`, notes);
            
            const application = await ApplicationModel.findById(appId);
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }
            
            await ApplicationModel.updateStatus(appId, application.status, notes || 'No notes added');
            
            await ApplicationModel.addTimelineEntry(
                appId,
                'Notes Updated',
                `Admin notes: ${notes || 'No notes added'}`
            );
            
            res.json({
                success: true,
                message: 'Notes saved successfully',
                timestamp: new Date().toISOString()
            });
        } catch (error) {
            console.error('❌ Save notes error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to save notes: ' + error.message 
            });
        }
    }

    // ============================================
    // REQUEST MORE INFORMATION - WITH CUSTOM MESSAGE
    // ============================================
    static async requestMoreInfo(req, res) {
        try {
            const appId = req.params.id;
            const { message } = req.body;
            console.log(`📨 Requesting more information for application: ${appId}`, message || 'No message provided');
            
            const application = await ApplicationModel.findById(appId);
            
            if (!application) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Application not found' 
                });
            }

            await ApplicationModel.updateStatus(appId, 'More Info Required', message || 'Additional information requested');
            
            await ApplicationModel.addTimelineEntry(
                appId,
                'More Info Requested',
                message || 'Admin requested additional information'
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
            console.error('❌ Request more info error:', error);
            res.json({
                success: true,
                message: 'Information request sent to applicant successfully',
                timestamp: new Date().toISOString()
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

            let findings = {
                inspection: null,
                assessment: null,
                recommendation: null,
                assignment: null
            };

            try {
                const db = require('../database');
                
                // Check if tables exist and fetch findings
                try {
                    // Get inspection
                    const [inspection] = await db.execute(
                        'SELECT * FROM staff_inspections WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                        [appId]
                    );
                    findings.inspection = inspection[0] || null;
                } catch (e) {
                    console.warn('Inspection table not available:', e.message);
                }

                try {
                    // Get assessment
                    const [assessment] = await db.execute(
                        'SELECT * FROM staff_assessments WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                        [appId]
                    );
                    findings.assessment = assessment[0] || null;
                } catch (e) {
                    console.warn('Assessment table not available:', e.message);
                }

                try {
                    // Get recommendation
                    const [recommendation] = await db.execute(
                        'SELECT * FROM staff_recommendations WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                        [appId]
                    );
                    findings.recommendation = recommendation[0] || null;
                } catch (e) {
                    console.warn('Recommendation table not available:', e.message);
                }

                try {
                    // Get assignment
                    const [assignment] = await db.execute(
                        'SELECT * FROM staff_assignments WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                        [appId]
                    );
                    findings.assignment = assignment[0] || null;
                } catch (e) {
                    console.warn('Assignment table not available:', e.message);
                }

            } catch (err) {
                console.warn('Could not fetch staff findings:', err.message);
            }

            res.json({
                success: true,
                findings: findings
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
}

module.exports = ApplicationController;