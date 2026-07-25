// backend/models/BlockchainModel.js
const db = require('../database');

class BlockchainModel {
    // Save blockchain transaction record - FIXED with null handling
    static async create(blockchainData) {
        const {
            applicationId,
            documentId,
            txHash,
            blockNumber,
            transactionType,
            status = 'pending',
            documentHash
        } = blockchainData;

        // Convert undefined values to null to prevent SQL errors
        const validatedData = {
            applicationId: applicationId || null,
            documentId: documentId || null,
            txHash: txHash || null,
            blockNumber: blockNumber || null,
            transactionType: transactionType || 'document_storage',
            status: status || 'pending',
            documentHash: documentHash || null
        };

        // Validate required fields
        if (!validatedData.txHash) {
            throw new Error('Transaction hash (txHash) is required');
        }

        const query = `
            INSERT INTO blockchain_records (
                application_id, document_id, tx_hash, block_number,
                transaction_type, status, document_hash, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
        `;

        const values = [
            validatedData.applicationId,
            validatedData.documentId,
            validatedData.txHash,
            validatedData.blockNumber,
            validatedData.transactionType,
            validatedData.status,
            validatedData.documentHash
        ];

        try {
            const [result] = await db.execute(query, values);
            return result.insertId;
        } catch (error) {
            console.error('BlockchainModel.create error:', error);
            console.error('Values:', values);
            throw error;
        }
    }

    // Update transaction status
    static async updateStatus(txHash, status, blockNumber = null) {
        const query = `
            UPDATE blockchain_records
            SET status = ?, block_number = COALESCE(?, block_number), updated_at = NOW()
            WHERE tx_hash = ?
        `;
        const [result] = await db.execute(query, [status, blockNumber, txHash]);
        return result.affectedRows > 0;
    }

    // Update transaction status by ID
    static async updateStatusById(id, status) {
        const query = `
            UPDATE blockchain_records
            SET status = ?, updated_at = NOW()
            WHERE id = ?
        `;
        const [result] = await db.execute(query, [status, id]);
        return result.affectedRows > 0;
    }

    // Get blockchain record by ID
    static async findById(id) {
        const query = 'SELECT * FROM blockchain_records WHERE id = ?';
        const [rows] = await db.execute(query, [id]);
        return rows[0];
    }

    // Get blockchain record by application ID
    static async findByApplicationId(applicationId) {
        const query = `
            SELECT * FROM blockchain_records
            WHERE application_id = ?
            ORDER BY created_at DESC
        `;
        const [rows] = await db.execute(query, [applicationId]);
        return rows;
    }

    // Get blockchain record by document ID
    static async findByDocumentId(documentId) {
        const query = `
            SELECT * FROM blockchain_records
            WHERE document_id = ?
            ORDER BY created_at DESC
        `;
        const [rows] = await db.execute(query, [documentId]);
        return rows;
    }

    // Get blockchain record by transaction hash
    static async findByTxHash(txHash) {
        const query = 'SELECT * FROM blockchain_records WHERE tx_hash = ?';
        const [rows] = await db.execute(query, [txHash]);
        return rows[0];
    }

    // Get all blockchain records with pagination
    static async getAll(limit = 100, offset = 0) {
        const query = `
            SELECT * FROM blockchain_records
            ORDER BY created_at DESC
            LIMIT ? OFFSET ?
        `;
        const [rows] = await db.execute(query, [limit, offset]);
        return rows;
    }

    // Get recent blockchain records
    static async getRecent(limit = 10) {
        const query = `
            SELECT * FROM blockchain_records
            ORDER BY created_at DESC
            LIMIT ?
        `;
        const [rows] = await db.execute(query, [limit]);
        return rows;
    }

    // Count transactions by status
    static async countByStatus(status) {
        const query = 'SELECT COUNT(*) as total FROM blockchain_records WHERE status = ?';
        const [rows] = await db.execute(query, [status]);
        return rows[0].total;
    }

    // Count all transactions
    static async countAll() {
        const query = 'SELECT COUNT(*) as total FROM blockchain_records';
        const [rows] = await db.execute(query);
        return rows[0].total;
    }

    // ============================================
    // GET BLOCKCHAIN STATISTICS - FIXED WITH BACKTICKS
    // ============================================
    static async getStatistics() {
        try {
            // First check if the table exists
            const [tables] = await db.execute(
                "SHOW TABLES LIKE 'blockchain_records'"
            );
            
            if (tables.length === 0) {
                console.log('📊 blockchain_records table does not exist yet');
                return { total: 0, pending: 0, stored: 0, verified: 0, failed: 0 };
            }

            // Check if the status column exists
            const [columns] = await db.execute(
                "SHOW COLUMNS FROM blockchain_records LIKE 'status'"
            );
            
            if (columns.length === 0) {
                console.log('📊 status column does not exist in blockchain_records table');
                const [result] = await db.execute(
                    'SELECT COUNT(*) as total FROM blockchain_records'
                );
                return { 
                    total: result[0]?.total || 0, 
                    pending: 0, 
                    stored: 0,
                    verified: 0, 
                    failed: 0 
                };
            }

            // Use backticks around column aliases to avoid reserved keywords
            // 'stored' is a MySQL reserved keyword, so we need backticks
            const query = `
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as \`pending\`,
                    SUM(CASE WHEN status = 'stored' THEN 1 ELSE 0 END) as \`stored\`,
                    SUM(CASE WHEN status = 'verified' THEN 1 ELSE 0 END) as \`verified\`,
                    SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as \`failed\`
                FROM blockchain_records
            `;
            const [rows] = await db.execute(query);
            const result = rows[0] || { total: 0, pending: 0, stored: 0, verified: 0, failed: 0 };
            
            return {
                total: result.total || 0,
                pending: result.pending || 0,
                stored: result.stored || 0,
                verified: result.verified || 0,
                failed: result.failed || 0
            };
        } catch (error) {
            console.error('Get blockchain statistics error:', error);
            return { total: 0, pending: 0, stored: 0, verified: 0, failed: 0 };
        }
    }

    // Get transactions by date range
    static async getByDateRange(startDate, endDate) {
        const query = `
            SELECT * FROM blockchain_records
            WHERE created_at BETWEEN ? AND ?
            ORDER BY created_at DESC
        `;
        const [rows] = await db.execute(query, [startDate, endDate]);
        return rows;
    }

    // Delete blockchain record by ID
    static async delete(id) {
        const query = 'DELETE FROM blockchain_records WHERE id = ?';
        const [result] = await db.execute(query, [id]);
        return result.affectedRows > 0;
    }

    // Delete records by application ID
    static async deleteByApplicationId(applicationId) {
        const query = 'DELETE FROM blockchain_records WHERE application_id = ?';
        const [result] = await db.execute(query, [applicationId]);
        return result.affectedRows > 0;
    }

    // Update blockchain record with verification info
    static async markAsVerified(id, blockNumber = null) {
        const query = `
            UPDATE blockchain_records
            SET status = 'verified', 
                block_number = COALESCE(?, block_number),
                updated_at = NOW()
            WHERE id = ?
        `;
        const [result] = await db.execute(query, [blockNumber, id]);
        return result.affectedRows > 0;
    }

    // Mark transaction as failed
    static async markAsFailed(id) {
        const query = `
            UPDATE blockchain_records
            SET status = 'failed', updated_at = NOW()
            WHERE id = ?
        `;
        const [result] = await db.execute(query, [id]);
        return result.affectedRows > 0;
    }

    // Get statistics by application
    static async getStatisticsByApplication(applicationId) {
        try {
            const query = `
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
                    SUM(CASE WHEN status = 'stored' THEN 1 ELSE 0 END) as stored,
                    SUM(CASE WHEN status = 'verified' THEN 1 ELSE 0 END) as verified,
                    SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
                FROM blockchain_records
                WHERE application_id = ?
            `;
            const [rows] = await db.execute(query, [applicationId]);
            const result = rows[0] || { total: 0, pending: 0, stored: 0, verified: 0, failed: 0 };
            
            return {
                total: result.total || 0,
                pending: result.pending || 0,
                stored: result.stored || 0,
                verified: result.verified || 0,
                failed: result.failed || 0
            };
        } catch (error) {
            console.error('Get blockchain statistics by application error:', error);
            return { total: 0, pending: 0, stored: 0, verified: 0, failed: 0 };
        }
    }

    // Get latest blockchain transaction
    static async getLatest() {
        const query = `
            SELECT * FROM blockchain_records
            ORDER BY created_at DESC
            LIMIT 1
        `;
        const [rows] = await db.execute(query);
        return rows[0] || null;
    }

    // Get blockchain records by transaction type
    static async findByTransactionType(transactionType, limit = 100) {
        const query = `
            SELECT * FROM blockchain_records
            WHERE transaction_type = ?
            ORDER BY created_at DESC
            LIMIT ?
        `;
        const [rows] = await db.execute(query, [transactionType, limit]);
        return rows;
    }

    // Update document hash
    static async updateDocumentHash(id, documentHash) {
        const query = `
            UPDATE blockchain_records
            SET document_hash = ?, updated_at = NOW()
            WHERE id = ?
        `;
        const [result] = await db.execute(query, [documentHash, id]);
        return result.affectedRows > 0;
    }
}

module.exports = BlockchainModel;