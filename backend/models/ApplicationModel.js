// backend/models/ApplicationModel.js
const db = require('../database');

class ApplicationModel {
    // Create new application
    static async create(applicationData) {
        const {
            userId,
            propertyAddress,
            propertyType,
            connectionType,
            estimatedUsage,
            preferredDate,
            specialRequirements,
            nationalIdFile,
            ownershipProofFile,
            buildingPlanFile,
            otherDocuments,
            status = 'Pending'
        } = applicationData;

        const reference = 'APP-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substring(2, 6).toUpperCase();

        const query = `
            INSERT INTO applications (
                user_id, reference, property_address, property_type, connection_type,
                estimated_usage, preferred_date, special_requirements,
                national_id_file, ownership_proof_file, building_plan_file, 
                other_documents, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `;

        const values = [
            userId,
            reference,
            propertyAddress || null,
            propertyType || null,
            connectionType || null,
            estimatedUsage || 0,
            preferredDate || null,
            specialRequirements || null,
            nationalIdFile || null,
            ownershipProofFile || null,
            buildingPlanFile || null,
            otherDocuments || null,
            status || 'Pending'
        ];

        try {
            const [result] = await db.query(query, values);
            return result.insertId;
        } catch (error) {
            console.error('Create application error:', error);
            return null;
        }
    }

    // GET APPLICATION BY ID
    static async findById(appId) {
        try {
            const query = `
                SELECT a.*, u.full_name, u.email, u.phone, u.address as user_address, u.national_id
                FROM applications a
                JOIN users u ON a.user_id = u.id
                WHERE a.id = ?
            `;
            const [rows] = await db.query(query, [appId]);
            return rows[0];
        } catch (error) {
            console.error('findById error:', error);
            return null;
        }
    }

    // Get application by reference
    static async findByReference(reference) {
        try {
            const query = `
                SELECT a.*, u.full_name, u.email, u.phone, u.national_id
                FROM applications a
                JOIN users u ON a.user_id = u.id
                WHERE a.reference = ?
            `;
            const [rows] = await db.query(query, [reference]);
            return rows[0];
        } catch (error) {
            console.error('findByReference error:', error);
            return null;
        }
    }

    // Get all applications for a user
    static async findByUserId(userId) {
        try {
            const query = `
                SELECT id, reference, property_address, property_type, connection_type,
                       status, blockchain_hash, created_at, updated_at
                FROM applications
                WHERE user_id = ?
                ORDER BY created_at DESC
            `;
            const [rows] = await db.query(query, [userId]);
            return rows;
        } catch (error) {
            console.error('findByUserId error:', error);
            return [];
        }
    }

    // Update application status
    static async updateStatus(appId, status, adminNotes = null) {
        try {
            const query = `
                UPDATE applications
                SET status = ?, admin_notes = ?, updated_at = NOW()
                WHERE id = ?
            `;
            const [result] = await db.query(query, [status, adminNotes, appId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('updateStatus error:', error);
            return false;
        }
    }

    // Update blockchain hash
    static async updateBlockchainHash(appId, blockchainHash) {
        try {
            const query = 'UPDATE applications SET blockchain_hash = ? WHERE id = ?';
            const [result] = await db.query(query, [blockchainHash, appId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('updateBlockchainHash error:', error);
            return false;
        }
    }

    // ============================================
    // ✅ FIXED: Use db.query() not db.execute()
    // ============================================
    static async getAll(filters = {}) {
        try {
            // Start building the query
            let query = `
                SELECT a.*, u.full_name, u.email, u.phone, u.national_id
                FROM applications a
                JOIN users u ON a.user_id = u.id
                WHERE 1=1
            `;
            const params = [];

            // Add filters
            if (filters.status) {
                query += ' AND a.status = ?';
                params.push(filters.status);
            }

            if (filters.userId) {
                query += ' AND a.user_id = ?';
                params.push(filters.userId);
            }

            if (filters.dateFrom) {
                query += ' AND a.created_at >= ?';
                params.push(filters.dateFrom);
            }

            if (filters.dateTo) {
                query += ' AND a.created_at <= ?';
                params.push(filters.dateTo);
            }

            if (filters.search) {
                query += ' AND (a.reference LIKE ? OR u.full_name LIKE ? OR a.property_address LIKE ?)';
                const searchTerm = `%${filters.search}%`;
                params.push(searchTerm, searchTerm, searchTerm);
            }

            query += ' ORDER BY a.created_at DESC';

            // ✅ FIX: Hardcode LIMIT and OFFSET (not parameterized)
            const limit = parseInt(filters.limit) || 100;
            const offset = parseInt(filters.offset) || 0;
            
            query += ` LIMIT ${limit} OFFSET ${offset}`;

            console.log('📊 SQL Query:', query);
            console.log('📊 Parameters:', params);

            const [rows] = await db.query(query, params);
            return rows;

        } catch (error) {
            console.error('❌ getAll SQL error:', error);
            console.error('❌ SQL:', error.sql);
            return [];
        }
    }

    // ============================================
    // SIMPLE getAll - No parameters at all
    // ============================================
    static async getAllSimple(limit = 100, offset = 0) {
        try {
            const safeLimit = Math.max(1, parseInt(limit) || 100);
            const safeOffset = Math.max(0, parseInt(offset) || 0);
            
            const query = `
                SELECT a.*, u.full_name, u.email, u.phone, u.national_id
                FROM applications a
                JOIN users u ON a.user_id = u.id
                ORDER BY a.created_at DESC
                LIMIT ${safeLimit} OFFSET ${safeOffset}
            `;
            
            const [rows] = await db.query(query);
            return rows;
        } catch (error) {
            console.error('getAllSimple error:', error);
            return [];
        }
    }

    // COUNT BY STATUS
    static async countByStatus(status) {
        try {
            const query = 'SELECT COUNT(*) as total FROM applications WHERE status = ?';
            const [rows] = await db.query(query, [status]);
            return rows[0].total || 0;
        } catch (error) {
            console.error('countByStatus error:', error);
            return 0;
        }
    }

    // COUNT ALL
    static async countAll() {
        try {
            const query = 'SELECT COUNT(*) as total FROM applications';
            const [rows] = await db.query(query);
            return rows[0].total || 0;
        } catch (error) {
            console.error('countAll error:', error);
            return 0;
        }
    }

    // Get application timeline
    static async getTimeline(appId) {
        try {
            const query = `
                SELECT action, description, created_at
                FROM application_timeline
                WHERE application_id = ?
                ORDER BY created_at ASC
            `;
            const [rows] = await db.query(query, [appId]);
            return rows;
        } catch (error) {
            console.error('getTimeline error:', error);
            return [];
        }
    }

    // Add timeline entry
    static async addTimelineEntry(appId, action, description) {
        try {
            const query = `
                INSERT INTO application_timeline (application_id, action, description, created_at)
                VALUES (?, ?, ?, NOW())
            `;
            const [result] = await db.query(query, [appId, action, description]);
            return result.insertId;
        } catch (error) {
            console.error('addTimelineEntry error:', error);
            return null;
        }
    }

    // GET STATISTICS
    static async getStatistics() {
        try {
            const query = `
                SELECT
                    COUNT(*) as total,
                    SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
                    SUM(CASE WHEN status = 'Under Review' THEN 1 ELSE 0 END) as under_review,
                    SUM(CASE WHEN status = 'Verified' THEN 1 ELSE 0 END) as verified,
                    SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved,
                    SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected
                FROM applications
            `;
            const [rows] = await db.query(query);
            return rows[0] || { total: 0, pending: 0, under_review: 0, verified: 0, approved: 0, rejected: 0 };
        } catch (error) {
            console.error('getStatistics error:', error);
            return { total: 0, pending: 0, under_review: 0, verified: 0, approved: 0, rejected: 0 };
        }
    }

    // Delete application
    static async delete(appId) {
        try {
            const query = 'DELETE FROM applications WHERE id = ?';
            const [result] = await db.query(query, [appId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('delete error:', error);
            return false;
        }
    }

    // Get applications by date range
    static async getByDateRange(startDate, endDate) {
        try {
            const query = `
                SELECT a.*, u.full_name, u.email, u.national_id
                FROM applications a
                JOIN users u ON a.user_id = u.id
                WHERE a.created_at BETWEEN ? AND ?
                ORDER BY a.created_at DESC
            `;
            const [rows] = await db.query(query, [startDate, endDate]);
            return rows;
        } catch (error) {
            console.error('getByDateRange error:', error);
            return [];
        }
    }

    // Get monthly application statistics
    static async getMonthlyStats(year, month) {
        try {
            const query = `
                SELECT 
                    DATE(created_at) as date,
                    COUNT(*) as count,
                    SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
                    SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved,
                    SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected
                FROM applications
                WHERE YEAR(created_at) = ? AND MONTH(created_at) = ?
                GROUP BY DATE(created_at)
                ORDER BY date ASC
            `;
            const [rows] = await db.query(query, [year, month]);
            return rows;
        } catch (error) {
            console.error('getMonthlyStats error:', error);
            return [];
        }
    }

    // Get application count by status for a specific user
    static async getUserStats(userId) {
        try {
            const query = `
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN status = 'Pending' THEN 1 ELSE 0 END) as pending,
                    SUM(CASE WHEN status = 'Under Review' THEN 1 ELSE 0 END) as under_review,
                    SUM(CASE WHEN status = 'Verified' THEN 1 ELSE 0 END) as verified,
                    SUM(CASE WHEN status = 'Approved' THEN 1 ELSE 0 END) as approved,
                    SUM(CASE WHEN status = 'Rejected' THEN 1 ELSE 0 END) as rejected
                FROM applications
                WHERE user_id = ?
            `;
            const [rows] = await db.query(query, [userId]);
            return rows[0];
        } catch (error) {
            console.error('getUserStats error:', error);
            return null;
        }
    }

    // Search applications by keyword
    static async search(keyword) {
        try {
            const query = `
                SELECT a.*, u.full_name, u.email, u.national_id
                FROM applications a
                JOIN users u ON a.user_id = u.id
                WHERE a.reference LIKE ? 
                   OR a.property_address LIKE ?
                   OR u.full_name LIKE ?
                   OR u.email LIKE ?
                ORDER BY a.created_at DESC
            `;
            const searchTerm = `%${keyword}%`;
            const [rows] = await db.query(query, [searchTerm, searchTerm, searchTerm, searchTerm]);
            return rows;
        } catch (error) {
            console.error('search error:', error);
            return [];
        }
    }

    // Update application documents
    static async updateDocuments(appId, documentData) {
        try {
            const {
                nationalIdFile,
                ownershipProofFile,
                buildingPlanFile,
                otherDocuments
            } = documentData;

            const query = `
                UPDATE applications
                SET 
                    national_id_file = COALESCE(?, national_id_file),
                    ownership_proof_file = COALESCE(?, ownership_proof_file),
                    building_plan_file = COALESCE(?, building_plan_file),
                    other_documents = COALESCE(?, other_documents),
                    updated_at = NOW()
                WHERE id = ?
            `;
            const [result] = await db.query(query, [
                nationalIdFile || null,
                ownershipProofFile || null,
                buildingPlanFile || null,
                otherDocuments || null,
                appId
            ]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('updateDocuments error:', error);
            return false;
        }
    }

    // GET STAFF FINDINGS FOR APPLICATION
    static async getStaffFindings(applicationId) {
        try {
            const findings = {
                inspection: null,
                assessment: null,
                recommendation: null,
                assignment: null
            };

            try {
                const [inspection] = await db.query(
                    'SELECT * FROM staff_inspections WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                    [applicationId]
                );
                findings.inspection = inspection[0] || null;
            } catch (e) {}

            try {
                const [assessment] = await db.query(
                    'SELECT * FROM staff_assessments WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                    [applicationId]
                );
                findings.assessment = assessment[0] || null;
            } catch (e) {}

            try {
                const [recommendation] = await db.query(
                    'SELECT * FROM staff_recommendations WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                    [applicationId]
                );
                findings.recommendation = recommendation[0] || null;
            } catch (e) {}

            try {
                const [assignment] = await db.query(
                    'SELECT * FROM staff_assignments WHERE application_id = ? ORDER BY created_at DESC LIMIT 1',
                    [applicationId]
                );
                findings.assignment = assignment[0] || null;
            } catch (e) {}

            return findings;
        } catch (error) {
            return null;
        }
    }

    // UPDATE NOTES
    static async updateNotes(applicationId, notes) {
        try {
            const query = `
                UPDATE applications 
                SET admin_notes = ?, updated_at = NOW() 
                WHERE id = ?
            `;
            const [result] = await db.query(query, [notes, applicationId]);
            return result.affectedRows > 0;
        } catch (error) {
            console.error('updateNotes error:', error);
            return false;
        }
    }
}

module.exports = ApplicationModel;