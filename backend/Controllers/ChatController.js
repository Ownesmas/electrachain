// backend/controllers/ChatController.js
const ChatModel = require('../models/ChatModel');
const UserModel = require('../models/UserModel');
const db = require('../database'); // ✅ ADD THIS LINE

class ChatController {
    // ============================================
    // GET CONVERSATIONS
    // ============================================
    static async getConversations(req, res) {
        try {
            const userId = req.user.id;
            const userRole = req.user.role;
            
            const conversations = await ChatModel.getConversations(userId, userRole);
            
            res.json({
                success: true,
                conversations
            });
        } catch (error) {
            console.error('Get conversations error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to get conversations'
            });
        }
    }

    // ============================================
    // GET MESSAGES WITH A USER
    // ============================================
    static async getMessages(req, res) {
        try {
            const userId = req.user.id;
            const userRole = req.user.role;
            const otherUserId = req.params.userId;
            const { limit = 50, offset = 0 } = req.query;
            
            const otherUser = await UserModel.findById(otherUserId);
            if (!otherUser) {
                return res.status(404).json({
                    success: false,
                    error: 'User not found'
                });
            }
            
            const messages = await ChatModel.getMessages(
                userId, userRole,
                parseInt(otherUserId), otherUser.role,
                parseInt(limit), parseInt(offset)
            );
            
            await ChatModel.markAsRead(userId, userRole, parseInt(otherUserId), otherUser.role);
            
            res.json({
                success: true,
                messages,
                other_user: {
                    id: otherUser.id,
                    full_name: otherUser.full_name,
                    email: otherUser.email,
                    avatar_url: otherUser.avatar_url,
                    role: otherUser.role
                }
            });
        } catch (error) {
            console.error('Get messages error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to get messages'
            });
        }
    }

    // ============================================
    // GET UNREAD COUNT
    // ============================================
    static async getUnreadCount(req, res) {
        try {
            const userId = req.user.id;
            const userRole = req.user.role;
            
            const count = await ChatModel.getUnreadCount(userId, userRole);
            
            res.json({
                success: true,
                count
            });
        } catch (error) {
            console.error('Get unread count error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to get unread count'
            });
        }
    }

    // ============================================
    // GET USERS FOR CHAT (Search/Select) - ✅ FIXED
    // ============================================
    static async getChatUsers(req, res) {
        try {
            const userId = req.user.id;
            const userRole = req.user.role;
            const { search = '' } = req.query;
            
            // Determine which roles the user can chat with
            let roles = ['homeowner', 'staff', 'admin'];
            if (userRole === 'homeowner') {
                roles = ['staff', 'admin'];
            }
            // Staff and Admin can chat with everyone
            
            const placeholders = roles.map(() => '?').join(',');
            const searchPattern = `%${search}%`;
            
            // ✅ FIX: Use db.query() instead of direct query
            const [users] = await db.query(
                `SELECT id, full_name, email, role, avatar_url 
                 FROM users 
                 WHERE role IN (${placeholders}) 
                   AND id != ? 
                   AND (full_name LIKE ? OR email LIKE ?)
                 ORDER BY full_name ASC
                 LIMIT 20`,
                [...roles, userId, searchPattern, searchPattern]
            );
            
            res.json({
                success: true,
                users
            });
        } catch (error) {
            console.error('Get chat users error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to get users'
            });
        }
    }

    // ============================================
    // DELETE MESSAGE
    // ============================================
    static async deleteMessage(req, res) {
        try {
            const userId = req.user.id;
            const userRole = req.user.role;
            const messageId = req.params.id;
            
            const deleted = await ChatModel.deleteMessage(messageId, userId, userRole);
            
            if (deleted) {
                res.json({
                    success: true,
                    message: 'Message deleted'
                });
            } else {
                res.status(404).json({
                    success: false,
                    error: 'Message not found or unauthorized'
                });
            }
        } catch (error) {
            console.error('Delete message error:', error);
            res.status(500).json({
                success: false,
                error: 'Failed to delete message'
            });
        }
    }
}

module.exports = ChatController;