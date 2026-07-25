// backend/controllers/NotificationController.js
const NotificationModel = require('../models/NotificationModel');

class NotificationController {
    // Get user notifications with pagination
    static async getNotifications(req, res) {
        try {
            const userId = req.user.id;
            const limit = req.query.limit ? parseInt(req.query.limit) : 50;
            const page = req.query.page ? parseInt(req.query.page) : 1;
            
            const result = await NotificationModel.findByUserIdPaginated(userId, page, limit);
            const unread = await NotificationModel.getUnreadCount(userId);

            res.json({
                success: true,
                notifications: result.notifications,
                unread: unread,
                pagination: {
                    total: result.total,
                    page: result.page,
                    limit: result.limit,
                    totalPages: result.totalPages
                }
            });
        } catch (error) {
            console.error('Get notifications error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch notifications',
                message: error.message 
            });
        }
    }

    // Get unread notifications only
    static async getUnreadNotifications(req, res) {
        try {
            const userId = req.user.id;
            const limit = req.query.limit ? parseInt(req.query.limit) : 20;
            
            const notifications = await NotificationModel.findUnread(userId, limit);
            const unread = await NotificationModel.getUnreadCount(userId);

            res.json({
                success: true,
                notifications: notifications,
                unread: unread
            });
        } catch (error) {
            console.error('Get unread notifications error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch unread notifications' 
            });
        }
    }

    // Get unread count only
    static async getUnreadCount(req, res) {
        try {
            const userId = req.user.id;
            const unread = await NotificationModel.getUnreadCount(userId);
            res.json({ 
                success: true,
                unread: unread 
            });
        } catch (error) {
            console.error('Get unread count error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to get unread count' 
            });
        }
    }

    // Get notifications by type
    static async getByType(req, res) {
        try {
            const userId = req.user.id;
            const { type } = req.params;
            const limit = req.query.limit ? parseInt(req.query.limit) : 20;
            
            const notifications = await NotificationModel.findByType(userId, type, limit);
            
            res.json({
                success: true,
                notifications: notifications
            });
        } catch (error) {
            console.error('Get notifications by type error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to fetch notifications by type' 
            });
        }
    }

    // Mark notification as read
    static async markAsRead(req, res) {
        try {
            const notificationId = req.params.id;
            
            const notification = await NotificationModel.findById(notificationId);
            if (!notification) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Notification not found' 
                });
            }

            if (notification.user_id !== req.user.id && req.user.role !== 'admin') {
                return res.status(403).json({ 
                    success: false,
                    error: 'Unauthorized - You do not own this notification' 
                });
            }

            const updated = await NotificationModel.markAsRead(notificationId);

            if (updated) {
                res.json({ 
                    success: true, 
                    message: 'Notification marked as read' 
                });
            } else {
                res.status(500).json({ 
                    success: false,
                    error: 'Failed to mark notification as read' 
                });
            }
        } catch (error) {
            console.error('Mark as read error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to mark notification as read' 
            });
        }
    }

    // Mark all as read
    static async markAllAsRead(req, res) {
        try {
            const userId = req.user.id;
            const result = await NotificationModel.markAllAsRead(userId);
            
            res.json({ 
                success: true, 
                message: `Marked ${result} notifications as read`,
                count: result
            });
        } catch (error) {
            console.error('Mark all as read error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to mark all as read' 
            });
        }
    }

    // Delete notification
    static async delete(req, res) {
        try {
            const notificationId = req.params.id;
            
            const notification = await NotificationModel.findById(notificationId);
            if (!notification) {
                return res.status(404).json({ 
                    success: false,
                    error: 'Notification not found' 
                });
            }

            if (notification.user_id !== req.user.id && req.user.role !== 'admin') {
                return res.status(403).json({ 
                    success: false,
                    error: 'Unauthorized - You do not own this notification' 
                });
            }

            const deleted = await NotificationModel.delete(notificationId);

            if (deleted) {
                res.json({ 
                    success: true, 
                    message: 'Notification deleted successfully' 
                });
            } else {
                res.status(500).json({ 
                    success: false,
                    error: 'Failed to delete notification' 
                });
            }
        } catch (error) {
            console.error('Delete notification error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to delete notification' 
            });
        }
    }

    // Delete all notifications for user
    static async deleteAll(req, res) {
        try {
            const userId = req.user.id;
            const result = await NotificationModel.deleteAllForUser(userId);
            
            res.json({ 
                success: true, 
                message: `Deleted ${result} notifications`,
                count: result
            });
        } catch (error) {
            console.error('Delete all notifications error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to delete notifications' 
            });
        }
    }

    // Create notification (admin only)
    static async create(req, res) {
        try {
            const { userId, type, subject, message } = req.body;
            
            if (!userId || !type || !subject || !message) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Missing required fields: userId, type, subject, message' 
                });
            }

            const notificationId = await NotificationModel.create({
                userId,
                type,
                subject,
                message,
                isRead: false
            });

            res.status(201).json({
                success: true,
                message: 'Notification created successfully',
                notificationId: notificationId
            });
        } catch (error) {
            console.error('Create notification error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to create notification' 
            });
        }
    }
}

module.exports = NotificationController;