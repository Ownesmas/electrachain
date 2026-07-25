// backend/controllers/AuthController.js
const UserModel = require('../models/UserModel');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

class AuthController {
    // ============================================
    // USER REGISTRATION
    // ============================================
    static async register(req, res) {
        try {
            const { fullName, email, phone, password, address, nationalId, role } = req.body;

            // Validate required fields
            if (!fullName || !email || !phone || !password || !address || !nationalId) {
                return res.status(400).json({ 
                    error: 'All fields are required',
                    missingFields: {
                        fullName: !fullName,
                        email: !email,
                        phone: !phone,
                        password: !password,
                        address: !address,
                        nationalId: !nationalId
                    }
                });
            }

            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({ error: 'Invalid email format' });
            }

            // Validate phone number (Zambian format)
            const phoneRegex = /^\+?260[0-9]{9}$/;
            if (!phoneRegex.test(phone)) {
                return res.status(400).json({ error: 'Invalid phone number format. Use +260XXXXXXXXX' });
            }

            // Validate NRC format (Zambian)
            const nrcRegex = /^[0-9]{5,10}\/[0-9]{1,2}\/[0-9]{1,2}$/;
            if (!nrcRegex.test(nationalId)) {
                return res.status(400).json({ error: 'Invalid NRC format. Use format: XXXXX/XX/XX' });
            }

            // Validate password length
            if (password.length < 8) {
                return res.status(400).json({ error: 'Password must be at least 8 characters long' });
            }

            // Check if user exists
            const existingUser = await UserModel.findByEmail(email);
            if (existingUser) {
                return res.status(400).json({ error: 'Email already registered' });
            }

            // Check if phone already exists
            const existingPhone = await UserModel.findByPhone(phone);
            if (existingPhone) {
                return res.status(400).json({ error: 'Phone number already registered' });
            }

            // Check if National ID already exists
            const existingNid = await UserModel.findByNationalId(nationalId);
            if (existingNid) {
                return res.status(400).json({ error: 'National ID already registered' });
            }

            // Hash password
            const salt = await bcrypt.genSalt(12);
            const hashedPassword = await bcrypt.hash(password, salt);

            // Create user
            const userId = await UserModel.create({
                fullName,
                email,
                phone,
                password: hashedPassword,
                address,
                nationalId,
                role: role || 'homeowner'
            });

            res.status(201).json({
                success: true,
                message: 'User registered successfully',
                userId: userId,
                user: {
                    fullName,
                    email,
                    phone,
                    role: role || 'homeowner'
                }
            });
        } catch (error) {
            console.error('Registration error:', error);
            
            if (error.code === 'ER_DUP_ENTRY') {
                if (error.message.includes('email')) {
                    return res.status(400).json({ error: 'Email already registered' });
                } else if (error.message.includes('phone')) {
                    return res.status(400).json({ error: 'Phone number already registered' });
                } else if (error.message.includes('national_id')) {
                    return res.status(400).json({ error: 'National ID already registered' });
                }
            }
            
            res.status(500).json({ 
                error: 'Registration failed. Please try again later.',
                details: process.env.NODE_ENV === 'development' ? error.message : undefined
            });
        }
    }

    // ============================================
    // USER LOGIN
    // ============================================
    static async login(req, res) {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                return res.status(400).json({ error: 'Email and password are required' });
            }

            const user = await UserModel.findByEmail(email);
            if (!user) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            const isValid = await bcrypt.compare(password, user.password);
            if (!isValid) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            const token = jwt.sign(
                { id: user.id, email: user.email, role: user.role },
                process.env.JWT_SECRET || 'electrachain_secret_key_2024',
                { expiresIn: '7d' }
            );

            res.json({
                success: true,
                token,
                user: {
                    id: user.id,
                    fullName: user.full_name,
                    email: user.email,
                    phone: user.phone,
                    address: user.address,
                    avatarUrl: user.avatar_url || null,
                    role: user.role
                }
            });
        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ error: 'Login failed. Please try again.' });
        }
    }

    // ============================================
    // GET PROFILE
    // ============================================
    static async profile(req, res) {
        try {
            const userId = req.user.id;
            const user = await UserModel.findById(userId);
            
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }
            
            res.json({
                success: true,
                user: user
            });
        } catch (error) {
            console.error('Profile error:', error);
            res.status(500).json({ error: 'Failed to fetch profile' });
        }
    }

    // ============================================
    // UPDATE PROFILE
    // ============================================
    static async updateProfile(req, res) {
        try {
            const userId = req.user.id;
            const { fullName, phone, address } = req.body;

            if (!fullName && !phone && !address) {
                return res.status(400).json({ error: 'At least one field is required to update' });
            }

            const updated = await UserModel.update(userId, { fullName, phone, address });

            if (updated) {
                res.json({ success: true, message: 'Profile updated successfully' });
            } else {
                res.status(400).json({ error: 'Profile update failed' });
            }
        } catch (error) {
            console.error('Update profile error:', error);
            res.status(500).json({ error: 'Failed to update profile' });
        }
    }

    // ============================================
    // CHANGE PASSWORD
    // ============================================
    static async changePassword(req, res) {
        try {
            const userId = req.user.id;
            const { currentPassword, newPassword } = req.body;

            if (!currentPassword || !newPassword) {
                return res.status(400).json({ error: 'Current password and new password are required' });
            }

            if (newPassword.length < 8) {
                return res.status(400).json({ error: 'New password must be at least 8 characters long' });
            }

            const user = await UserModel.findByIdWithPassword(userId);
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            const isValid = await bcrypt.compare(currentPassword, user.password);
            if (!isValid) {
                return res.status(401).json({ error: 'Current password is incorrect' });
            }

            const salt = await bcrypt.genSalt(12);
            const hashedPassword = await bcrypt.hash(newPassword, salt);

            await UserModel.updatePassword(userId, hashedPassword);

            res.json({ success: true, message: 'Password changed successfully' });
        } catch (error) {
            console.error('Change password error:', error);
            res.status(500).json({ error: 'Failed to change password' });
        }
    }

    // ============================================
    // LOGOUT
    // ============================================
    static async logout(req, res) {
        res.json({ success: true, message: 'Logged out successfully' });
    }

    // ============================================
    // UPLOAD AVATAR
    // ============================================
    static async uploadAvatar(req, res) {
        try {
            const userId = req.user.id;
            
            if (!req.file) {
                return res.status(400).json({ error: 'No file uploaded' });
            }

            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
            if (!allowedTypes.includes(req.file.mimetype)) {
                fs.unlinkSync(req.file.path);
                return res.status(400).json({ error: 'Invalid file type. Please upload JPEG, PNG, GIF, or WEBP' });
            }

            if (req.file.size > 5 * 1024 * 1024) {
                fs.unlinkSync(req.file.path);
                return res.status(400).json({ error: 'File too large. Maximum size is 5MB' });
            }

            const avatarUrl = `/uploads/avatars/${req.file.filename}`;
            
            const user = await UserModel.findById(userId);
            if (user && user.avatar_url) {
                const oldAvatarPath = path.join(__dirname, '..', user.avatar_url);
                if (fs.existsSync(oldAvatarPath)) {
                    fs.unlinkSync(oldAvatarPath);
                }
            }
            
            const updated = await UserModel.updateAvatar(userId, avatarUrl);
            
            if (!updated) {
                return res.status(500).json({ error: 'Failed to update avatar' });
            }

            const updatedUser = await UserModel.findById(userId);

            res.json({
                success: true,
                message: 'Avatar uploaded successfully',
                avatarUrl: avatarUrl,
                user: updatedUser
            });
        } catch (error) {
            console.error('Upload avatar error:', error);
            if (req.file && req.file.path) {
                try {
                    fs.unlinkSync(req.file.path);
                } catch (err) {
                    console.error('Error deleting file:', err);
                }
            }
            res.status(500).json({ error: 'Failed to upload avatar' });
        }
    }

    // ============================================
    // DELETE ACCOUNT
    // ============================================
    static async deleteAccount(req, res) {
        try {
            const userId = req.user.id;

            const user = await UserModel.findById(userId);
            
            if (user && user.avatar_url) {
                const avatarPath = path.join(__dirname, '..', user.avatar_url);
                if (fs.existsSync(avatarPath)) {
                    fs.unlinkSync(avatarPath);
                }
            }

            const deleted = await UserModel.delete(userId);

            if (!deleted) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json({
                success: true,
                message: 'Account deleted successfully'
            });
        } catch (error) {
            console.error('Delete account error:', error);
            res.status(500).json({ error: 'Failed to delete account' });
        }
    }

    // ============================================
    // FORGOT PASSWORD - ✅ UPDATED WITH CORRECT PATH
    // ============================================
    static async forgotPassword(req, res) {
        try {
            const { email } = req.body;

            if (!email) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Email is required' 
                });
            }

            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Invalid email format' 
                });
            }

            const user = await UserModel.findByEmail(email);
            if (!user) {
                return res.status(404).json({ 
                    success: false,
                    error: 'No account found with this email address' 
                });
            }

            const resetToken = jwt.sign(
                { 
                    id: user.id, 
                    email: user.email, 
                    purpose: 'password-reset' 
                },
                process.env.JWT_SECRET || 'electrachain_secret_key_2024',
                { expiresIn: '15m' }
            );

            await UserModel.storeResetToken(user.id, resetToken);

            // ✅ CORRECT PATH - file is in pages/ folder
            const resetLink = `http://localhost:5000/pages/password-reset.html?token=${resetToken}&email=${encodeURIComponent(email)}`;

            // ✅ Log for testing (without phone)
            console.log('='.repeat(60));
            console.log('🔐 PASSWORD RESET LINK:');
            console.log(resetLink);
            console.log('='.repeat(60));
            console.log(`📧 Email: ${email}`);
            console.log(`🔑 Token: ${resetToken}`);
            console.log('='.repeat(60));

            // ✅ Return all required fields for frontend
            res.json({
                success: true,
                message: 'Password reset link sent successfully. Check your email.',
                resetToken: resetToken,
                resetLink: resetLink,
                email: email,
                token: resetToken
            });

        } catch (error) {
            console.error('Forgot password error:', error);
            res.status(500).json({ 
                success: false,
                error: 'Failed to send reset link. Please try again later.' 
            });
        }
    }

    // ============================================
    // VALIDATE RESET TOKEN - ✅ UPDATED
    // ============================================
    static async validateResetToken(req, res) {
        try {
            const token = req.headers.authorization?.split(' ')[1] || req.query.token;

            if (!token) {
                return res.status(400).json({ 
                    success: false,
                    valid: false,
                    error: 'Reset token is required' 
                });
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'electrachain_secret_key_2024');

            if (decoded.purpose !== 'password-reset') {
                return res.status(400).json({ 
                    success: false,
                    valid: false,
                    error: 'Invalid token purpose' 
                });
            }

            const isValid = await UserModel.validateResetToken(decoded.id, token);
            if (!isValid) {
                return res.status(400).json({ 
                    success: false,
                    valid: false,
                    error: 'Invalid or expired token' 
                });
            }

            const user = await UserModel.findById(decoded.id);
            if (!user) {
                return res.status(404).json({ 
                    success: false,
                    valid: false,
                    error: 'User not found' 
                });
            }

            // ✅ Return valid: true for frontend
            res.json({
                success: true,
                valid: true,
                userId: decoded.id,
                email: decoded.email,
                userName: user.full_name
            });

        } catch (error) {
            console.error('Validate token error:', error);
            
            if (error.name === 'TokenExpiredError') {
                return res.status(400).json({ 
                    success: false,
                    valid: false,
                    error: 'Reset token has expired. Please request a new one.' 
                });
            }
            if (error.name === 'JsonWebTokenError') {
                return res.status(400).json({ 
                    success: false,
                    valid: false,
                    error: 'Invalid reset token' 
                });
            }
            
            res.status(500).json({ 
                success: false,
                valid: false,
                error: 'Failed to validate token' 
            });
        }
    }

    // ============================================
    // RESET PASSWORD - ✅ UPDATED
    // ============================================
    static async resetPassword(req, res) {
        try {
            // ✅ Accept both 'password' and 'newPassword' for compatibility
            const { token, newPassword, password } = req.body;
            const finalPassword = newPassword || password;

            if (!token || !finalPassword) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Token and new password are required' 
                });
            }

            if (finalPassword.length < 8) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Password must be at least 8 characters long' 
                });
            }

            const commonPasswords = ['password', '12345678', 'qwerty123', 'admin123'];
            if (commonPasswords.includes(finalPassword.toLowerCase())) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Password is too common. Please choose a stronger password.' 
                });
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'electrachain_secret_key_2024');

            if (decoded.purpose !== 'password-reset') {
                return res.status(400).json({ 
                    success: false,
                    error: 'Invalid token purpose' 
                });
            }

            const isValid = await UserModel.validateResetToken(decoded.id, token);
            if (!isValid) {
                return res.status(400).json({ 
                    success: false,
                    error: 'Invalid or expired token' 
                });
            }

            const salt = await bcrypt.genSalt(12);
            const hashedPassword = await bcrypt.hash(finalPassword, salt);

            await UserModel.updatePassword(decoded.id, hashedPassword);
            await UserModel.invalidateResetToken(decoded.id);

            console.log(`🔒 Password reset for user ${decoded.email} at ${new Date().toISOString()}`);
            console.log(`📍 IP: ${req.ip}, User-Agent: ${req.headers['user-agent']}`);

            // ✅ Return success: true for frontend
            res.json({
                success: true,
                message: 'Password updated successfully. You can now login with your new password.'
            });

        } catch (error) {
            console.error('Reset password error:', error);
            
            if (error.name === 'TokenExpiredError') {
                return res.status(400).json({ 
                    success: false,
                    error: 'Reset token has expired. Please request a new one.' 
                });
            }
            if (error.name === 'JsonWebTokenError') {
                return res.status(400).json({ 
                    success: false,
                    error: 'Invalid reset token' 
                });
            }
            
            res.status(500).json({ 
                success: false,
                error: 'Failed to reset password. Please try again later.' 
            });
        }
    }
}

module.exports = AuthController;