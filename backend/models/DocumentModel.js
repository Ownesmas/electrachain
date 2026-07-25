// backend/models/DocumentModel.js
const db = require('../database');

class DocumentModel {
    // Save document record
    static async create(documentData) {
        const {
            applicationId,
            documentType,
            fileName,
            filePath,
            fileHash,
            blockchainTxHash,
            blockchainDocumentId,
            isVerified = false,
            isOnBlockchain = false
        } = documentData;

        const query = `
            INSERT INTO documents (
                application_id, document_type, file_name, file_path,
                file_hash, blockchain_tx_hash, blockchain_document_id,
                is_verified, is_on_blockchain, uploaded_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `;

        const [result] = await db.execute(query, [
            applicationId, 
            documentType, 
            fileName, 
            filePath,
            fileHash, 
            blockchainTxHash, 
            blockchainDocumentId || null,
            isVerified, 
            isOnBlockchain
        ]);

        return result.insertId;
    }

    // Get documents for an application
    static async findByApplicationId(applicationId) {
        const query = `
            SELECT id, document_type, file_name, file_path, file_hash,
                   blockchain_tx_hash, blockchain_document_id,
                   is_verified, is_on_blockchain, uploaded_at
            FROM documents
            WHERE application_id = ?
            ORDER BY uploaded_at DESC
        `;
        const [rows] = await db.execute(query, [applicationId]);
        return rows;
    }

    // Get all documents for a user (across all applications)
    static async findByUserId(userId) {
        const query = `
            SELECT d.*, a.reference as application_reference, a.status as application_status
            FROM documents d
            JOIN applications a ON d.application_id = a.id
            WHERE a.user_id = ?
            ORDER BY d.uploaded_at DESC
        `;
        const [rows] = await db.execute(query, [userId]);
        return rows;
    }

    // Update verification status
    static async updateVerification(docId, isVerified, blockchainTxHash = null) {
        const query = `
            UPDATE documents
            SET is_verified = ?, 
                blockchain_tx_hash = COALESCE(?, blockchain_tx_hash),
                is_on_blockchain = ?,
                verified_at = NOW()
            WHERE id = ?
        `;
        const [result] = await db.execute(query, [isVerified, blockchainTxHash, isVerified, docId]);
        return result.affectedRows > 0;
    }

    // Update blockchain info
    static async updateBlockchainInfo(docId, fileHash, txHash, blockchainDocumentId) {
        const query = `
            UPDATE documents
            SET file_hash = ?, 
                blockchain_tx_hash = ?, 
                blockchain_document_id = ?,
                is_on_blockchain = TRUE
            WHERE id = ?
        `;
        const [result] = await db.execute(query, [fileHash, txHash, blockchainDocumentId, docId]);
        return result.affectedRows > 0;
    }

    // Get document by ID
    static async findById(docId) {
        const query = `
            SELECT d.*, a.user_id, a.reference as application_reference
            FROM documents d
            JOIN applications a ON d.application_id = a.id
            WHERE d.id = ?
        `;
        const [rows] = await db.execute(query, [docId]);
        return rows[0];
    }

    // Get document by ID without join (simpler version)
    static async findByIdSimple(docId) {
        const query = 'SELECT * FROM documents WHERE id = ?';
        const [rows] = await db.execute(query, [docId]);
        return rows[0];
    }

    // Get documents by document type
    static async findByType(applicationId, documentType) {
        const query = `
            SELECT * FROM documents
            WHERE application_id = ? AND document_type = ?
        `;
        const [rows] = await db.execute(query, [applicationId, documentType]);
        return rows;
    }

    // Get verified documents for an application
    static async findVerifiedByApplicationId(applicationId) {
        const query = `
            SELECT * FROM documents
            WHERE application_id = ? AND is_verified = TRUE
        `;
        const [rows] = await db.execute(query, [applicationId]);
        return rows;
    }

    // Get documents on blockchain
    static async findOnBlockchain(applicationId) {
        const query = `
            SELECT * FROM documents
            WHERE application_id = ? AND is_on_blockchain = TRUE
        `;
        const [rows] = await db.execute(query, [applicationId]);
        return rows;
    }

    // Count documents by application
    static async countByApplicationId(applicationId) {
        const query = 'SELECT COUNT(*) as total FROM documents WHERE application_id = ?';
        const [rows] = await db.execute(query, [applicationId]);
        return rows[0].total;
    }

    // Count verified documents by application
    static async countVerifiedByApplicationId(applicationId) {
        const query = 'SELECT COUNT(*) as total FROM documents WHERE application_id = ? AND is_verified = TRUE';
        const [rows] = await db.execute(query, [applicationId]);
        return rows[0].total;
    }

    // Get document statistics for a user
    static async getStats(userId) {
        const query = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN is_verified = TRUE THEN 1 ELSE 0 END) as verified,
                SUM(CASE WHEN is_on_blockchain = TRUE AND is_verified = FALSE THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN is_on_blockchain = FALSE AND is_verified = FALSE THEN 1 ELSE 0 END) as not_uploaded
            FROM documents d
            JOIN applications a ON d.application_id = a.id
            WHERE a.user_id = ?
        `;
        const [rows] = await db.execute(query, [userId]);
        return rows[0];
    }

    // Delete document
    static async delete(docId) {
        const query = 'DELETE FROM documents WHERE id = ?';
        const [result] = await db.execute(query, [docId]);
        return result.affectedRows > 0;
    }

    // Delete documents by application
    static async deleteByApplicationId(applicationId) {
        const query = 'DELETE FROM documents WHERE application_id = ?';
        const [result] = await db.execute(query, [applicationId]);
        return result.affectedRows > 0;
    }

    // Get recent documents for a user
    static async getRecent(userId, limit = 10) {
        const query = `
            SELECT d.*, a.reference as application_reference
            FROM documents d
            JOIN applications a ON d.application_id = a.id
            WHERE a.user_id = ?
            ORDER BY d.uploaded_at DESC
            LIMIT ?
        `;
        const [rows] = await db.execute(query, [userId, limit]);
        return rows;
    }

    // Search documents
    static async search(userId, searchTerm) {
        const query = `
            SELECT d.*, a.reference as application_reference
            FROM documents d
            JOIN applications a ON d.application_id = a.id
            WHERE a.user_id = ? 
            AND (d.file_name LIKE ? OR d.document_type LIKE ?)
            ORDER BY d.uploaded_at DESC
        `;
        const searchPattern = `%${searchTerm}%`;
        const [rows] = await db.execute(query, [userId, searchPattern, searchPattern]);
        return rows;
    }

    // Update file hash
    static async updateFileHash(docId, fileHash) {
        const query = 'UPDATE documents SET file_hash = ? WHERE id = ?';
        const [result] = await db.execute(query, [fileHash, docId]);
        return result.affectedRows > 0;
    }
}

module.exports = DocumentModel;