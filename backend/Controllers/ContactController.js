// backend/controllers/ContactController.js
const ContactModel = require('../models/ContactModel');

class ContactController {
    // Submit contact form (public)
    static async submit(req, res) {
        try {
            const { fullName, email, phone, subject, message, category } = req.body;

            // Validate required fields
            if (!fullName || !email || !subject || !message) {
                return res.status(400).json({ error: 'All fields are required' });
            }

            // Validate email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({ error: 'Invalid email format' });
            }

            // Get user ID if logged in
            const userId = req.user ? req.user.id : null;

            // Save to database
            const contactId = await ContactModel.create({
                fullName,
                email,
                phone,
                subject,
                category: category || 'general',
                message,
                userId,
                ipAddress: req.ip || req.connection.remoteAddress,
                userAgent: req.headers['user-agent']
            });

            // Optional: Send email notification to admin
            // await sendAdminNotification({ fullName, email, subject, message });

            res.status(201).json({
                success: true,
                message: 'Message sent successfully! We\'ll get back to you within 24 hours.',
                contactId
            });

        } catch (error) {
            console.error('Contact submit error:', error);
            res.status(500).json({ error: 'Failed to send message. Please try again later.' });
        }
    }

    // Get all feedback (admin only)
    static async getAll(req, res) {
        try {
            const { status, category, limit, offset } = req.query;
            const filters = {};

            if (status) filters.status = status;
            if (category) filters.category = category;
            if (limit) filters.limit = parseInt(limit);
            if (offset) filters.offset = parseInt(offset);

            const feedback = await ContactModel.getAll(filters);
            const stats = await ContactModel.getStats();

            res.json({
                success: true,
                feedback,
                stats
            });

        } catch (error) {
            console.error('Get feedback error:', error);
            res.status(500).json({ error: 'Failed to fetch feedback' });
        }
    }

    // Get feedback by ID (admin only)
    static async getById(req, res) {
        try {
            const id = req.params.id;
            const feedback = await ContactModel.findById(id);

            if (!feedback) {
                return res.status(404).json({ error: 'Feedback not found' });
            }

            // Mark as read if it was new
            if (feedback.status === 'new') {
                await ContactModel.updateStatus(id, 'read');
                feedback.status = 'read';
            }

            res.json({
                success: true,
                feedback
            });

        } catch (error) {
            console.error('Get feedback error:', error);
            res.status(500).json({ error: 'Failed to fetch feedback' });
        }
    }

    // Reply to feedback (admin only)
    static async reply(req, res) {
        try {
            const id = req.params.id;
            const { reply } = req.body;
            const adminId = req.user.id;

            if (!reply) {
                return res.status(400).json({ error: 'Reply message is required' });
            }

            const feedback = await ContactModel.findById(id);
            if (!feedback) {
                return res.status(404).json({ error: 'Feedback not found' });
            }

            await ContactModel.addReply(id, reply, adminId);

            // Optional: Send email reply to user
            // await sendUserReply(feedback.email, feedback.full_name, reply);

            res.json({
                success: true,
                message: 'Reply sent successfully'
            });

        } catch (error) {
            console.error('Reply error:', error);
            res.status(500).json({ error: 'Failed to send reply' });
        }
    }

    // Update status (admin only)
    static async updateStatus(req, res) {
        try {
            const id = req.params.id;
            const { status } = req.body;

            const validStatuses = ['new', 'read', 'replied', 'resolved'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({ error: 'Invalid status' });
            }

            const updated = await ContactModel.updateStatus(id, status);

            if (updated) {
                res.json({
                    success: true,
                    message: 'Status updated successfully'
                });
            } else {
                res.status(404).json({ error: 'Feedback not found' });
            }

        } catch (error) {
            console.error('Update status error:', error);
            res.status(500).json({ error: 'Failed to update status' });
        }
    }

    // Get unread count (admin only)
    static async getUnreadCount(req, res) {
        try {
            const unread = await ContactModel.getUnreadCount();
            res.json({ unread });
        } catch (error) {
            console.error('Get unread count error:', error);
            res.status(500).json({ error: 'Failed to get unread count' });
        }
    }

    // Delete feedback (admin only)
    static async delete(req, res) {
        try {
            const id = req.params.id;
            const deleted = await ContactModel.delete(id);

            if (deleted) {
                res.json({
                    success: true,
                    message: 'Feedback deleted successfully'
                });
            } else {
                res.status(404).json({ error: 'Feedback not found' });
            }

        } catch (error) {
            console.error('Delete feedback error:', error);
            res.status(500).json({ error: 'Failed to delete feedback' });
        }
    }
}

module.exports = ContactController;