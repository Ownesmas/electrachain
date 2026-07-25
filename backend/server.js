// backend/server.js
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);

// ============================================
// ENVIRONMENT & CORS - PRODUCTION READY
// ============================================
const isProduction = process.env.NODE_ENV === 'production';
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5500';

// Allowed origins for CORS
const allowedOrigins = [
    'http://localhost:5500',
    'http://localhost:3000',
    'http://localhost:5000',
    'https://electrachain.onrender.com',
    'https://electrachain.onrender.com',  // Keep both for HTTPS
];

// Socket.io CORS config
const io = socketIo(server, {
    cors: {
        origin: function (origin, callback) {
            // Allow requests with no origin (like mobile apps or curl requests)
            if (!origin) return callback(null, true);
            if (allowedOrigins.indexOf(origin) !== -1) {
                callback(null, true);
            } else {
                callback(new Error('Not allowed by CORS'));
            }
        },
        methods: ['GET', 'POST'],
        credentials: true
    }
});

const PORT = process.env.PORT || 5000;

// ============================================
// CREATE UPLOADS DIRECTORY
// ============================================
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
    console.log('📁 Uploads directory created');
}

// ============================================
// MIDDLEWARE - CORS
// ============================================
app.use(cors({
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================
// STATIC FILES - ✅ UPDATED
// ============================================
app.use('/uploads', express.static('uploads'));

// ✅ Serve from current directory (backend)
app.use(express.static(__dirname));

// ✅ Serve from pages folder (where your HTML files are)
app.use(express.static(path.join(__dirname, 'pages')));

// ✅ Also serve from parent directory (ElectraChain)
app.use(express.static(path.join(__dirname, '..')));

console.log(`📄 Static files served from: ${__dirname}`);
console.log(`📄 Pages folder: ${path.join(__dirname, 'pages')}`);
console.log(`📄 Parent folder: ${path.join(__dirname, '..')}`);

// ============================================
// ROUTES
// ============================================
const userRoutes = require('./routes/userRoutes');
const adminRoutes = require('./routes/adminRoutes');
const staffRoutes = require('./routes/staffRoutes');
const chatRoutes = require('./routes/chatRoutes');

app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/chat', chatRoutes);

// ============================================
// ROOT ENDPOINT
// ============================================
app.get('/', (req, res) => {
    res.json({
        name: 'ElectraChain API',
        version: '1.0.0',
        status: 'running',
        endpoints: {
            health: '/api/health',
            users: '/api/users',
            admin: '/api/admin',
            staff: '/api/staff',
            chat: '/api/chat',
            uploads: '/uploads'
        }
    });
});

// ============================================
// HEALTH CHECK
// ============================================
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        message: 'Blockchain Electric Cabling API is running',
        timestamp: new Date().toISOString(),
        uptime: process.uptime()
    });
});

// ============================================
// SOCKET.IO - REAL-TIME CHAT
// ============================================
const ChatModel = require('./models/ChatModel');
const jwt = require('jsonwebtoken');

io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
        return next(new Error('Authentication required'));
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
        socket.userId = decoded.id;
        socket.userRole = decoded.role;
        socket.userName = decoded.full_name || 'User';
        next();
    } catch (err) {
        next(new Error('Invalid token'));
    }
});

io.on('connection', (socket) => {
    console.log(`🔌 User connected: ${socket.userId} (${socket.userRole})`);
    
    // Join a room for this user
    socket.join(`user_${socket.userId}`);
    socket.join(`role_${socket.userRole}`);
    
    // ============================================
    // SEND MESSAGE
    // ============================================
    socket.on('send_message', async (data) => {
        try {
            const { receiverId, receiverRole, message } = data;
            
            // Save to database
            const saved = await ChatModel.sendMessage(
                socket.userId,
                socket.userRole,
                receiverId,
                receiverRole,
                message
            );
            
            // Emit to sender
            socket.emit('message_sent', {
                ...saved,
                sender_name: socket.userName,
                created_at: new Date()
            });
            
            // Emit to receiver
            io.to(`user_${receiverId}`).emit('new_message', {
                ...saved,
                sender_name: socket.userName,
                created_at: new Date()
            });
            
            // Also emit to receiver's role room
            io.to(`role_${receiverRole}`).emit('new_message_notification', {
                sender_id: socket.userId,
                sender_name: socket.userName,
                sender_role: socket.userRole,
                message: message,
                receiver_id: receiverId,
                receiver_role: receiverRole
            });
            
        } catch (error) {
            console.error('Send message error:', error);
            socket.emit('message_error', { error: 'Failed to send message' });
        }
    });
    
    // ============================================
    // TYPING INDICATOR
    // ============================================
    socket.on('typing', (data) => {
        const { receiverId, isTyping } = data;
        io.to(`user_${receiverId}`).emit('user_typing', {
            userId: socket.userId,
            userName: socket.userName,
            isTyping
        });
    });
    
    // ============================================
    // MARK AS READ
    // ============================================
    socket.on('mark_read', async (data) => {
        try {
            const { otherUserId, otherUserRole } = data;
            const count = await ChatModel.markAsRead(
                socket.userId,
                socket.userRole,
                otherUserId,
                otherUserRole
            );
            
            if (count > 0) {
                io.to(`user_${otherUserId}`).emit('messages_read', {
                    reader_id: socket.userId,
                    reader_role: socket.userRole,
                    count: count
                });
            }
        } catch (error) {
            console.error('Mark read error:', error);
        }
    });
    
    // ============================================
    // DISCONNECT
    // ============================================
    socket.on('disconnect', () => {
        console.log(`🔌 User disconnected: ${socket.userId}`);
    });
});

// ============================================
// 404 HANDLER
// ============================================
app.use((req, res) => {
    res.status(404).json({ 
        error: 'Route not found',
        path: req.originalUrl,
        method: req.method
    });
});

// ============================================
// ERROR HANDLING
// ============================================
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    
    if (err.name === 'MulterError') {
        if (err.code === 'FILE_TOO_LARGE') {
            return res.status(400).json({ error: 'File too large. Maximum size is 5MB' });
        }
        if (err.code === 'FILE_TYPE') {
            return res.status(400).json({ error: 'Invalid file type. Only JPEG, PNG, and PDF are allowed.' });
        }
        return res.status(400).json({ error: 'File upload error: ' + err.message });
    }
    
    if (err.message && err.message.includes('Invalid file type')) {
        return res.status(400).json({ error: err.message });
    }
    
    if (err.name === 'JsonWebTokenError') {
        return res.status(401).json({ error: 'Invalid authentication token' });
    }
    
    if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Authentication token expired' });
    }
    
    res.status(500).json({ error: err.message || 'Internal server error' });
});

// ============================================
// START SERVER
// ============================================
server.listen(PORT, () => {
    console.log('='.repeat(50));
    console.log('🚀 ElectraChain Server Started');
    console.log('='.repeat(50));
    console.log(`📡 Port: ${PORT}`);
    console.log(`📍 API: http://localhost:${PORT}/api`);
    console.log(`✅ Health: http://localhost:${PORT}/api/health`);
    console.log(`📁 Uploads: http://localhost:${PORT}/uploads`);
    console.log(`💬 Chat: Socket.io running on ws://localhost:${PORT}`);
    console.log(`🔄 Mode: ${process.env.NODE_ENV || 'development'}`);
    console.log(`📄 Static files served from: ${__dirname}`);
    console.log(`📄 Pages folder: ${path.join(__dirname, 'pages')}`);
    console.log('='.repeat(50));
});

// ============================================
// GRACEFUL SHUTDOWN
// ============================================
process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down gracefully...');
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});

process.on('SIGINT', () => {
    console.log('SIGINT received, shutting down gracefully...');
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});

process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

module.exports = app;