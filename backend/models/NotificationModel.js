// backend/models/NotificationModel.js
const db = require('../database');

class NotificationModel {
    // Create notification
    static async create(notificationData) {
        const { userId, type, subject, message, isRead = false } = notificationData;

        const query = `
            INSERT INTO notifications (user_id, type, subject, message, is_read, created_at)
            VALUES (?, ?, ?, ?, ?, NOW())
        `;

        const [result] = await db.execute(query, [userId, type, subject, message, isRead]);
        return result.insertId;
    }

    // Get notifications for user - FIXED with query building
    static async findByUserId(userId, limit = 50) {
        // Ensure limit is a valid number
        const validLimit = Math.max(1, Math.min(1000, parseInt(limit) || 50));
        
        const query = `
            SELECT id, type, subject, message, is_read, created_at
            FROM notifications
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ${validLimit}
        `;
        
        const [rows] = await db.execute(query, [userId]);
        return rows;
    }

    // Get notifications with pagination
    static async findByUserIdPaginated(userId, page = 1, limit = 50) {
        const validPage = Math.max(1, parseInt(page) || 1);
        const validLimit = Math.max(1, Math.min(1000, parseInt(limit) || 50));
        const offset = (validPage - 1) * validLimit;
        
        const query = `
            SELECT id, type, subject, message, is_read, created_at
            FROM notifications
            WHERE user_id = ?
            ORDER BY created_at DESC
            LIMIT ${validLimit} OFFSET ${offset}
        `;
        const [rows] = await db.execute(query, [userId]);
        
        // Get total count for pagination
        const countQuery = 'SELECT COUNT(*) as total FROM notifications WHERE user_id = ?';
        const [countResult] = await db.execute(countQuery, [userId]);
        
        return {
            notifications: rows,
            total: countResult[0].total,
            page: validPage,
            limit: validLimit,
            totalPages: Math.ceil(countResult[0].total / validLimit)
        };
    }

    // Get all notifications without limit
    static async findAllByUserId(userId) {
        const query = `
            SELECT id, type, subject, message, is_read, created_at
            FROM notifications
            WHERE user_id = ?
            ORDER BY created_at DESC
        `;
        const [rows] = await db.execute(query, [userId]);
        return rows;
    }

    // Get unread count
    static async getUnreadCount(userId) {
        const query = 'SELECT COUNT(*) as unread FROM notifications WHERE user_id = ? AND is_read = 0';
        const [rows] = await db.execute(query, [userId]);
        return rows[0].unread;
    }

    // Get notification by ID
    static async findById(notificationId) {
        const query = 'SELECT * FROM notifications WHERE id = ?';
        const [rows] = await db.execute(query, [notificationId]);
        return rows[0];
    }

    // Mark as read
    static async markAsRead(notificationId) {
        const query = 'UPDATE notifications SET is_read = 1, read_at = NOW() WHERE id = ?';
        const [result] = await db.execute(query, [notificationId]);
        return result.affectedRows > 0;
    }

    // Mark all as read for user
    static async markAllAsRead(userId) {
        const query = 'UPDATE notifications SET is_read = 1, read_at = NOW() WHERE user_id = ? AND is_read = 0';
        const [result] = await db.execute(query, [userId]);
        return result.affectedRows > 0;
    }

    // Delete notification
    static async delete(notificationId) {
        const query = 'DELETE FROM notifications WHERE id = ?';
        const [result] = await db.execute(query, [notificationId]);
        return result.affectedRows > 0;
    }

    // Delete all notifications for a user
    static async deleteAllForUser(userId) {
        const query = 'DELETE FROM notifications WHERE user_id = ?';
        const [result] = await db.execute(query, [userId]);
        return result.affectedRows > 0;
    }

    // Delete old notifications (older than days)
    static async deleteOld(days = 30) {
        const query = `DELETE FROM notifications WHERE created_at < DATE_SUB(NOW(), INTERVAL ${parseInt(days) || 30} DAY)`;
        const [result] = await db.execute(query);
        return result.affectedRows > 0;
    }

    // Get all notifications (admin)
    static async getAll(limit = 100, offset = 0) {
        const validLimit = Math.max(1, Math.min(1000, parseInt(limit) || 100));
        const validOffset = Math.max(0, parseInt(offset) || 0);
        
        const query = `
            SELECT n.*, u.full_name as user_name, u.email as user_email
            FROM notifications n
            LEFT JOIN users u ON n.user_id = u.id
            ORDER BY n.created_at DESC
            LIMIT ${validLimit} OFFSET ${validOffset}
        `;
        const [rows] = await db.execute(query);
        return rows;
    }

    // Count total notifications for user
    static async countAll(userId) {
        const query = 'SELECT COUNT(*) as total FROM notifications WHERE user_id = ?';
        const [rows] = await db.execute(query, [userId]);
        return rows[0].total;
    }

    // Get notifications by type
    static async findByType(userId, type, limit = 20) {
        const validLimit = Math.max(1, Math.min(1000, parseInt(limit) || 20));
        
        const query = `
            SELECT id, type, subject, message, is_read, created_at
            FROM notifications
            WHERE user_id = ? AND type = ?
            ORDER BY created_at DESC
            LIMIT ${validLimit}
        `;
        const [rows] = await db.execute(query, [userId, type]);
        return rows;
    }

    // Get unread notifications only
    static async findUnread(userId, limit = 20) {
        const validLimit = Math.max(1, Math.min(1000, parseInt(limit) || 20));
        
        const query = `
            SELECT id, type, subject, message, is_read, created_at
            FROM notifications
            WHERE user_id = ? AND is_read = 0
            ORDER BY created_at DESC
            LIMIT ${validLimit}
        `;
        const [rows] = await db.execute(query, [userId]);
        return rows;
    }
}

module.exports = NotificationModel;