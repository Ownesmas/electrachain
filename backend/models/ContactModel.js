// backend/models/ContactModel.js
const db = require('../database');

class ContactModel {
    // Create new contact message
    static async create(contactData) {
        const {
            fullName,
            email,
            phone,
            subject,
            category,
            message,
            userId = null,
            ipAddress = null,
            userAgent = null
        } = contactData;

        const query = `
            INSERT INTO feedback (
                full_name, email, phone, subject, category, message, 
                user_id, ip_address, user_agent, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', NOW())
        `;

        const [result] = await db.execute(query, [
            fullName, 
            email, 
            phone || null, 
            subject, 
            category || 'general', 
            message,
            userId,
            ipAddress,
            userAgent
        ]);

        return result.insertId;
    }

    // Get all feedback (admin only)
    static async getAll(filters = {}) {
        let query = `
            SELECT f.*, u.full_name as user_name, u.email as user_email
            FROM feedback f
            LEFT JOIN users u ON f.user_id = u.id
            WHERE 1=1
        `;
        const params = [];

        if (filters.status) {
            query += ' AND f.status = ?';
            params.push(filters.status);
        }

        if (filters.category) {
            query += ' AND f.category = ?';
            params.push(filters.category);
        }

        if (filters.email) {
            query += ' AND f.email = ?';
            params.push(filters.email);
        }

        if (filters.dateFrom) {
            query += ' AND f.created_at >= ?';
            params.push(filters.dateFrom);
        }

        if (filters.dateTo) {
            query += ' AND f.created_at <= ?';
            params.push(filters.dateTo);
        }

        query += ' ORDER BY f.created_at DESC';

        if (filters.limit) {
            query += ' LIMIT ?';
            params.push(filters.limit);
        }

        if (filters.offset) {
            query += ' OFFSET ?';
            params.push(filters.offset);
        }

        const [rows] = await db.execute(query, params);
        return rows;
    }

    // Get feedback by ID
    static async findById(id) {
        const query = `
            SELECT f.*, u.full_name as user_name, u.email as user_email,
                   r.full_name as replied_by_name
            FROM feedback f
            LEFT JOIN users u ON f.user_id = u.id
            LEFT JOIN users r ON f.replied_by = r.id
            WHERE f.id = ?
        `;
        const [rows] = await db.execute(query, [id]);
        return rows[0];
    }

    // Update status
    static async updateStatus(id, status) {
        const query = 'UPDATE feedback SET status = ? WHERE id = ?';
        const [result] = await db.execute(query, [status, id]);
        return result.affectedRows > 0;
    }

    // Add reply
    static async addReply(id, reply, repliedBy) {
        const query = `
            UPDATE feedback 
            SET reply = ?, replied_by = ?, replied_at = NOW(), status = 'replied' 
            WHERE id = ?
        `;
        const [result] = await db.execute(query, [reply, repliedBy, id]);
        return result.affectedRows > 0;
    }

    // Get unread count
    static async getUnreadCount() {
        const query = 'SELECT COUNT(*) as unread FROM feedback WHERE status = "new"';
        const [rows] = await db.execute(query);
        return rows[0].unread;
    }

    // Get stats
    static async getStats() {
        const query = `
            SELECT 
                COUNT(*) as total,
                SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) as new,
                SUM(CASE WHEN status = 'read' THEN 1 ELSE 0 END) as read,
                SUM(CASE WHEN status = 'replied' THEN 1 ELSE 0 END) as replied,
                SUM(CASE WHEN status = 'resolved' THEN 1 ELSE 0 END) as resolved
            FROM feedback
        `;
        const [rows] = await db.execute(query);
        return rows[0];
    }

    // Delete feedback
    static async delete(id) {
        const query = 'DELETE FROM feedback WHERE id = ?';
        const [result] = await db.execute(query, [id]);
        return result.affectedRows > 0;
    }
}

module.exports = ContactModel;