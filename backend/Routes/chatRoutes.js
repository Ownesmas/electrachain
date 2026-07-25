// backend/routes/chatRoutes.js
const express = require('express');
const router = express.Router();
const ChatController = require('../controllers/ChatController');
const { authenticate } = require('../middleware/auth');

// All chat routes require authentication
router.use(authenticate);

// ============================================
// CHAT ROUTES
// ============================================
router.get('/conversations', ChatController.getConversations);
router.get('/users', ChatController.getChatUsers);
router.get('/unread-count', ChatController.getUnreadCount);
router.get('/messages/:userId', ChatController.getMessages);
router.delete('/messages/:id', ChatController.deleteMessage);

module.exports = router;