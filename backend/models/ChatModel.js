// backend/models/ChatModel.js
const db = require('../database');

class ChatModel {
    // ============================================
    // SEND MESSAGE
    // ============================================
    static async sendMessage(senderId, senderRole, receiverId, receiverRole, message) {
        try {
            const query = `
                INSERT INTO chat_messages 
                (sender_id, sender_role, receiver_id, receiver_role, message, created_at)
                VALUES (?, ?, ?, ?, ?, NOW())
            `;
            const [result] = await db.query(query, [senderId, senderRole, receiverId, receiverRole, message]);
            
            // Update or create conversation
            await this.updateConversation(senderId, senderRole, receiverId, receiverRole, result.insertId);
            
            return { id: result.insertId, senderId, senderRole, receiverId, receiverRole, message };
        } catch (error) {
            console.error('Send message error:', error);
            throw error;
        }
    }

    // ============================================
    // UPDATE CONVERSATION
    // ============================================
    static async updateConversation(user1Id, user1Role, user2Id, user2Role, messageId) {
        try {
            // Try to find existing conversation
            const [existing] = await db.query(
                `SELECT id FROM chat_conversations 
                 WHERE (user1_id = ? AND user1_role = ? AND user2_id = ? AND user2_role = ?)
                 OR (user1_id = ? AND user1_role = ? AND user2_id = ? AND user2_role = ?)`,
                [user1Id, user1Role, user2Id, user2Role, user2Id, user2Role, user1Id, user1Role]
            );

            if (existing.length > 0) {
                // Update existing
                await db.query(
                    `UPDATE chat_conversations 
                     SET last_message_id = ?, last_message_at = NOW() 
                     WHERE id = ?`,
                    [messageId, existing[0].id]
                );
            } else {
                // Create new
                await db.query(
                    `INSERT INTO chat_conversations 
                    (user1_id, user1_role, user2_id, user2_role, last_message_id, last_message_at)
                    VALUES (?, ?, ?, ?, ?, NOW())`,
                    [user1Id, user1Role, user2Id, user2Role, messageId]
                );
            }
        } catch (error) {
            console.error('Update conversation error:', error);
        }
    }

    // ============================================
    // GET CONVERSATIONS FOR A USER
    // ============================================
    static async getConversations(userId, userRole) {
        try {
            const [conversations] = await db.query(
                `SELECT 
                    c.id as conversation_id,
                    CASE 
                        WHEN c.user1_id = ? AND c.user1_role = ? THEN c.user2_id
                        ELSE c.user1_id
                    END as other_user_id,
                    CASE 
                        WHEN c.user1_id = ? AND c.user1_role = ? THEN c.user2_role
                        ELSE c.user1_role
                    END as other_user_role,
                    u.full_name as other_user_name,
                    u.email as other_user_email,
                    u.avatar_url as other_user_avatar,
                    m.message as last_message,
                    m.created_at as last_message_at,
                    m.is_read as last_message_read
                FROM chat_conversations c
                LEFT JOIN users u ON (
                    CASE 
                        WHEN c.user1_id = ? AND c.user1_role = ? THEN c.user2_id = u.id
                        ELSE c.user1_id = u.id
                    END
                )
                LEFT JOIN chat_messages m ON c.last_message_id = m.id
                WHERE (c.user1_id = ? AND c.user1_role = ?) 
                   OR (c.user2_id = ? AND c.user2_role = ?)
                ORDER BY c.last_message_at DESC`,
                [userId, userRole, userId, userRole, userId, userRole, userId, userRole, userId, userRole, userId, userRole]
            );
            return conversations;
        } catch (error) {
            console.error('Get conversations error:', error);
            return [];
        }
    }

    // ============================================
    // GET MESSAGES BETWEEN TWO USERS
    // ============================================
    static async getMessages(userId, userRole, otherUserId, otherUserRole, limit = 50, offset = 0) {
        try {
            const [messages] = await db.query(
                `SELECT 
                    m.*,
                    u.full_name as sender_name,
                    u.avatar_url as sender_avatar
                FROM chat_messages m
                LEFT JOIN users u ON m.sender_id = u.id
                WHERE 
                    (m.sender_id = ? AND m.sender_role = ? AND m.receiver_id = ? AND m.receiver_role = ?)
                    OR (m.sender_id = ? AND m.sender_role = ? AND m.receiver_id = ? AND m.receiver_role = ?)
                ORDER BY m.created_at DESC
                LIMIT ? OFFSET ?`,
                [userId, userRole, otherUserId, otherUserRole, otherUserId, otherUserRole, userId, userRole, limit, offset]
            );
            return messages.reverse();
        } catch (error) {
            console.error('Get messages error:', error);
            return [];
        }
    }

    // ============================================
    // MARK MESSAGES AS READ
    // ============================================
    static async markAsRead(userId, userRole, otherUserId, otherUserRole) {
        try {
            const [result] = await db.query(
                `UPDATE chat_messages 
                 SET is_read = TRUE, read_at = NOW() 
                 WHERE receiver_id = ? AND receiver_role = ? 
                   AND sender_id = ? AND sender_role = ? 
                   AND is_read = FALSE`,
                [userId, userRole, otherUserId, otherUserRole]
            );
            return result.affectedRows;
        } catch (error) {
            console.error('Mark as read error:', error);
            return 0;
        }
    }

    // ============================================
    // GET UNREAD COUNT FOR A USER
    // ============================================
    static async getUnreadCount(userId, userRole) {
        try {
            const [result] = await db.query(
                `SELECT COUNT(*) as count FROM chat_messages 
                 WHERE receiver_id = ? AND receiver_role = ? AND is_read = FALSE`,
                [userId, userRole]
            );
            return result[0]?.count || 0;
        } catch (error) {
            console.error('Get unread count error:', error);
            return 0;
        }
    }

    // ============================================
    // DELETE MESSAGE
    // ============================================
    static async deleteMessage(messageId, userId, userRole) {
        try {
            const [result] = await db.query(
                `DELETE FROM chat_messages 
                 WHERE id = ? AND (sender_id = ? OR receiver_id = ?)`,
                [messageId, userId, userId]
            );
            return result.affectedRows > 0;
        } catch (error) {
            console.error('Delete message error:', error);
            return false;
        }
    }
}

module.exports = ChatModel;