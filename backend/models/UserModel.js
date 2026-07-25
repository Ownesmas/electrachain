// backend/models/UserModel.js
const db = require('../database');

class UserModel {
    // ============================================
    // CREATE USER
    // ============================================
    static async create(userData) {
        const { fullName, email, phone, password, address, nationalId, role } = userData;
        const query = `
            INSERT INTO users (full_name, email, phone, password, address, national_id, role, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, NOW())
        `;
        const [result] = await db.query(query, [fullName, email, phone, password, address, nationalId, role || 'homeowner']);
        return result.insertId;
    }

    // ============================================
    // FIND USER BY EMAIL
    // ============================================
    static async findByEmail(email) {
        const query = 'SELECT * FROM users WHERE email = ?';
        const [rows] = await db.query(query, [email]);
        return rows[0];
    }

    // ============================================
    // FIND USER BY PHONE
    // ============================================
    static async findByPhone(phone) {
        const query = 'SELECT * FROM users WHERE phone = ?';
        const [rows] = await db.query(query, [phone]);
        return rows[0];
    }

    // ============================================
    // FIND USER BY NATIONAL ID
    // ============================================
    static async findByNationalId(nationalId) {
        const query = 'SELECT * FROM users WHERE national_id = ?';
        const [rows] = await db.query(query, [nationalId]);
        return rows[0];
    }

    // ============================================
    // FIND USER BY ID
    // ============================================
    static async findById(userId) {
        const query = 'SELECT id, full_name, email, phone, address, avatar_url, national_id, role, created_at FROM users WHERE id = ?';
        const [rows] = await db.query(query, [userId]);
        return rows[0];
    }

    // ============================================
    // FIND USER BY ID WITH PASSWORD
    // ============================================
    static async findByIdWithPassword(userId) {
        const query = 'SELECT * FROM users WHERE id = ?';
        const [rows] = await db.query(query, [userId]);
        return rows[0];
    }

    // ============================================
    // UPDATE USER PROFILE
    // ============================================
    static async update(userId, userData) {
        const { fullName, email, phone, address, nationalId, role, password } = userData;
        
        let query = 'UPDATE users SET ';
        const values = [];
        const updates = [];
        
        if (fullName) { updates.push('full_name = ?'); values.push(fullName); }
        if (email) { updates.push('email = ?'); values.push(email); }
        if (phone) { updates.push('phone = ?'); values.push(phone); }
        if (address !== undefined) { updates.push('address = ?'); values.push(address); }
        if (nationalId !== undefined) { updates.push('national_id = ?'); values.push(nationalId); }
        if (role) { updates.push('role = ?'); values.push(role); }
        if (password) { updates.push('password = ?'); values.push(password); }
        
        if (updates.length === 0) {
            return false;
        }
        
        query += updates.join(', ');
        query += ' WHERE id = ?';
        values.push(userId);
        
        const [result] = await db.query(query, values);
        return result.affectedRows > 0;
    }

    // ============================================
    // UPDATE USER AVATAR
    // ============================================
    static async updateAvatar(userId, avatarUrl) {
        const query = 'UPDATE users SET avatar_url = ? WHERE id = ?';
        const [result] = await db.query(query, [avatarUrl, userId]);
        return result.affectedRows > 0;
    }

    // ============================================
    // UPDATE PASSWORD
    // ============================================
    static async updatePassword(userId, hashedPassword) {
        const query = 'UPDATE users SET password = ? WHERE id = ?';
        const [result] = await db.query(query, [hashedPassword, userId]);
        return result.affectedRows > 0;
    }

    // ============================================
    // UPDATE EMAIL
    // ============================================
    static async updateEmail(userId, email) {
        const query = 'UPDATE users SET email = ? WHERE id = ?';
        const [result] = await db.query(query, [email, userId]);
        return result.affectedRows > 0;
    }

    // ============================================
    // STORE RESET TOKEN
    // ============================================
    static async storeResetToken(userId, token) {
        const query = `
            INSERT INTO password_resets (user_id, token, created_at, expires_at)
            VALUES (?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 15 MINUTE))
            ON DUPLICATE KEY UPDATE
            token = VALUES(token),
            created_at = NOW(),
            expires_at = DATE_ADD(NOW(), INTERVAL 15 MINUTE)
        `;
        const [result] = await db.query(query, [userId, token]);
        return result.affectedRows > 0;
    }

    // ============================================
    // VALIDATE RESET TOKEN
    // ============================================
    static async validateResetToken(userId, token) {
        const query = `
            SELECT * FROM password_resets 
            WHERE user_id = ? AND token = ? AND expires_at > NOW()
            ORDER BY created_at DESC LIMIT 1
        `;
        const [rows] = await db.query(query, [userId, token]);
        return rows.length > 0;
    }

    // ============================================
    // INVALIDATE RESET TOKEN
    // ============================================
    static async invalidateResetToken(userId) {
        const query = 'DELETE FROM password_resets WHERE user_id = ?';
        const [result] = await db.query(query, [userId]);
        return result.affectedRows > 0;
    }

    // ============================================
    // GET ALL USERS - ✅ FIXED
    // ============================================
    static async getAll(limit = 100, offset = 0) {
        try {
            const safeLimit = Math.max(1, parseInt(limit) || 100);
            const safeOffset = Math.max(0, parseInt(offset) || 0);
            
            const query = `
                SELECT id, full_name, email, phone, address, avatar_url, 
                       national_id, role, created_at 
                FROM users 
                ORDER BY created_at DESC
                LIMIT ? OFFSET ?
            `;
            const [rows] = await db.query(query, [safeLimit, safeOffset]);
            return rows;
        } catch (error) {
            console.error('getAll error:', error);
            return [];
        }
    }

    // ============================================
    // GET USERS BY ROLE - ✅ FIXED
    // ============================================
    static async findByRole(role, limit = 100, offset = 0) {
        try {
            // ✅ CHECK IF ROLE IS VALID
            if (!role || !role.trim()) {
                console.warn('findByRole called with empty role');
                return [];
            }
            
            const safeLimit = Math.max(1, parseInt(limit) || 100);
            const safeOffset = Math.max(0, parseInt(offset) || 0);
            
            const query = `
                SELECT id, full_name, email, phone, address, avatar_url, 
                       national_id, role, created_at 
                FROM users 
                WHERE role = ? 
                ORDER BY created_at DESC
                LIMIT ? OFFSET ?
            `;
            const [rows] = await db.query(query, [role.trim(), safeLimit, safeOffset]);
            return rows;
        } catch (error) {
            console.error('findByRole error:', error);
            return [];
        }
    }

    // ============================================
    // SEARCH USERS - ✅ FIXED
    // ============================================
    static async search(searchTerm, limit = 100, offset = 0) {
        try {
            if (!searchTerm || !searchTerm.trim()) {
                return [];
            }
            
            const safeLimit = Math.max(1, parseInt(limit) || 100);
            const safeOffset = Math.max(0, parseInt(offset) || 0);
            const searchPattern = `%${searchTerm.trim()}%`;
            
            const query = `
                SELECT id, full_name, email, phone, address, avatar_url, 
                       national_id, role, created_at 
                FROM users 
                WHERE full_name LIKE ? OR email LIKE ? OR phone LIKE ? OR national_id LIKE ?
                ORDER BY created_at DESC
                LIMIT ? OFFSET ?
            `;
            const [rows] = await db.query(query, [searchPattern, searchPattern, searchPattern, searchPattern, safeLimit, safeOffset]);
            return rows;
        } catch (error) {
            console.error('search error:', error);
            return [];
        }
    }

    // ============================================
    // DELETE USER
    // ============================================
    static async delete(userId) {
        const query = 'DELETE FROM users WHERE id = ?';
        const [result] = await db.query(query, [userId]);
        return result.affectedRows > 0;
    }

    // ============================================
    // SOFT DELETE USER
    // ============================================
    static async softDelete(userId) {
        const query = 'UPDATE users SET is_active = FALSE, deleted_at = NOW() WHERE id = ?';
        const [result] = await db.query(query, [userId]);
        return result.affectedRows > 0;
    }

    // ============================================
    // RESTORE SOFT DELETED USER
    // ============================================
    static async restore(userId) {
        const query = 'UPDATE users SET is_active = TRUE, deleted_at = NULL WHERE id = ?';
        const [result] = await db.query(query, [userId]);
        return result.affectedRows > 0;
    }

    // ============================================
    // COUNT TOTAL USERS - ✅ FIXED
    // ============================================
    static async count() {
        try {
            const query = 'SELECT COUNT(*) as total FROM users';
            const [rows] = await db.query(query);
            return rows[0].total || 0;
        } catch (error) {
            console.error('count error:', error);
            return 0;
        }
    }

    // ============================================
    // COUNT USERS BY ROLE - ✅ FIXED
    // ============================================
    static async countByRole(role) {
        try {
            if (!role || !role.trim()) {
                return 0;
            }
            const query = 'SELECT COUNT(*) as total FROM users WHERE role = ?';
            const [rows] = await db.query(query, [role.trim()]);
            return rows[0].total || 0;
        } catch (error) {
            console.error('countByRole error:', error);
            return 0;
        }
    }

    // ============================================
    // GET RECENT USERS
    // ============================================
    static async getRecent(limit = 10) {
        try {
            const safeLimit = Math.max(1, parseInt(limit) || 10);
            const query = `
                SELECT id, full_name, email, phone, address, avatar_url, 
                       national_id, role, created_at 
                FROM users 
                ORDER BY created_at DESC 
                LIMIT ?
            `;
            const [rows] = await db.query(query, [safeLimit]);
            return rows;
        } catch (error) {
            console.error('getRecent error:', error);
            return [];
        }
    }

    // ============================================
    // UPDATE USER ROLE
    // ============================================
    static async updateRole(userId, role) {
        const query = 'UPDATE users SET role = ? WHERE id = ?';
        const [result] = await db.query(query, [role, userId]);
        return result.affectedRows > 0;
    }

    // ============================================
    // GET USER STATISTICS
    // ============================================
    static async getStatistics() {
        try {
            const query = `
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN role = 'homeowner' THEN 1 ELSE 0 END) as homeowners,
                    SUM(CASE WHEN role = 'admin' THEN 1 ELSE 0 END) as admins,
                    SUM(CASE WHEN role = 'staff' THEN 1 ELSE 0 END) as staff,
                    SUM(CASE WHEN is_verified = 1 THEN 1 ELSE 0 END) as verified,
                    SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active
                FROM users
            `;
            const [rows] = await db.query(query);
            return rows[0];
        } catch (error) {
            console.error('getStatistics error:', error);
            return { total: 0, homeowners: 0, admins: 0, staff: 0, verified: 0, active: 0 };
        }
    }

    // ============================================
    // GET USERS REGISTERED IN DATE RANGE
    // ============================================
    static async getByDateRange(startDate, endDate) {
        try {
            const query = `
                SELECT id, full_name, email, phone, address, avatar_url, 
                       national_id, role, created_at 
                FROM users 
                WHERE created_at BETWEEN ? AND ?
                ORDER BY created_at DESC
            `;
            const [rows] = await db.query(query, [startDate, endDate]);
            return rows;
        } catch (error) {
            console.error('getByDateRange error:', error);
            return [];
        }
    }

    // ============================================
    // GET USERS WITH APPLICATIONS COUNT
    // ============================================
    static async getUsersWithApplicationCount() {
        try {
            const query = `
                SELECT 
                    u.id, u.full_name, u.email, u.phone, u.address, u.avatar_url,
                    u.role, u.created_at,
                    COUNT(a.id) as application_count
                FROM users u
                LEFT JOIN applications a ON u.id = a.user_id
                GROUP BY u.id
                ORDER BY application_count DESC
            `;
            const [rows] = await db.query(query);
            return rows;
        } catch (error) {
            console.error('getUsersWithApplicationCount error:', error);
            return [];
        }
    }

    // ============================================
    // BULK DELETE USERS
    // ============================================
    static async bulkDelete(userIds) {
        if (!userIds || userIds.length === 0) return 0;
        const placeholders = userIds.map(() => '?').join(',');
        const query = `DELETE FROM users WHERE id IN (${placeholders})`;
        const [result] = await db.query(query, userIds);
        return result.affectedRows;
    }
}

module.exports = UserModel;