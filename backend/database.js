// backend/database.js
const mysql = require('mysql2/promise');
require('dotenv').config();

// Create connection pool
let pool;

// ✅ Check if we're on Railway (using DATABASE_URL)
const databaseUrl = process.env.DATABASE_URL;

if (databaseUrl) {
    // Use DATABASE_URL from Railway (production)
    pool = mysql.createPool(databaseUrl);
    console.log('✅ Connected to Railway MySQL database');
} else {
    // Use local .env settings (development)
    pool = mysql.createPool({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        database: process.env.DB_NAME || 'electrachain',
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0,
        charset: 'utf8mb4'
    });
    console.log('✅ Connected to local MySQL database');
}

// ============================================
// DB WRAPPER - Supports both execute() and query()
// ============================================
const db = {
    // Execute prepared statement (parameterized query)
    execute: async (sql, params) => {
        const connection = await pool.getConnection();
        try {
            const [rows] = await connection.execute(sql, params || []);
            return [rows];
        } finally {
            connection.release();
        }
    },
    
    // Regular query (also supports parameters)
    query: async (sql, params) => {
        const connection = await pool.getConnection();
        try {
            const [rows] = await connection.query(sql, params || []);
            return [rows];
        } finally {
            connection.release();
        }
    },
    
    // Get a direct connection (for transactions)
    getConnection: async () => {
        return pool.getConnection();
    },
    
    // Test database connection
    testConnection: async () => {
        try {
            const connection = await pool.getConnection();
            console.log('✅ Database connected successfully');
            console.log(`📊 Database: ${process.env.DB_NAME || 'electrachain'}`);
            console.log(`🔗 Host: ${process.env.DB_HOST || 'localhost'}`);
            connection.release();
            return true;
        } catch (error) {
            console.error('❌ Database connection failed:', error.message);
            console.error('Please check your database credentials in .env file');
            return false;
        }
    },
    
    // Initialize database (check if tables exist)
    initializeDatabase: async () => {
        try {
            const connection = await pool.getConnection();
            
            // Check if users table exists
            const [rows] = await connection.query(
                "SELECT COUNT(*) as count FROM information_schema.tables WHERE table_schema = ? AND table_name = 'users'",
                [process.env.DB_NAME || 'electrachain']
            );
            
            if (rows[0].count === 0) {
                console.log('📦 Tables not found. Please run the SQL schema first.');
                console.log('📝 Run: mysql -u root -p electrachain < database_schema.sql');
            } else {
                console.log('✅ Database tables verified');
            }
            
            connection.release();
            return true;
        } catch (error) {
            console.error('❌ Database initialization failed:', error.message);
            return false;
        }
    }
};

// ============================================
// EXPORT
// ============================================
module.exports = db;