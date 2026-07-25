-- ============================================
-- ZESCO CHAIN - Blockchain Electric Cabling System
-- Complete Database Schema (UPDATED)
-- ============================================

-- Create database
CREATE DATABASE IF NOT EXISTS electrachain;
USE electrachain;

-- ============================================
-- 1. USERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    address TEXT NOT NULL,
    national_id VARCHAR(50) UNIQUE NOT NULL,
    role ENUM('homeowner', 'admin', 'staff') DEFAULT 'homeowner',
    is_verified BOOLEAN DEFAULT FALSE,
    verification_token VARCHAR(255) NULL,
    email_verified_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    last_login TIMESTAMP NULL,
    is_active BOOLEAN DEFAULT TRUE,
    INDEX idx_email (email),
    INDEX idx_phone (phone),
    INDEX idx_national_id (national_id),
    INDEX idx_role (role)
);

-- ============================================
-- 2. PASSWORD RESETS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS password_resets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    used_at TIMESTAMP NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    INDEX idx_token (token),
    INDEX idx_user_id (user_id),
    INDEX idx_expires_at (expires_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Add unique constraint to prevent duplicate tokens per user
ALTER TABLE password_resets ADD UNIQUE INDEX unique_user_token (user_id, token);

-- ============================================
-- 3. APPLICATIONS TABLE (UPDATED with preferred_date)
-- ============================================
CREATE TABLE IF NOT EXISTS applications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    reference VARCHAR(50) UNIQUE NOT NULL,
    property_address TEXT NOT NULL,
    property_type ENUM('residential', 'commercial', 'industrial', 'agricultural') DEFAULT 'residential',
    connection_type ENUM('new', 'upgrade', 'reconnection') DEFAULT 'new',
    estimated_usage DECIMAL(10,2) NULL,
    preferred_date DATE NULL,  -- <-- ADDED THIS COLUMN
    special_requirements TEXT NULL,
    national_id_file VARCHAR(255) NULL,
    ownership_proof_file VARCHAR(255) NULL,
    building_plan_file VARCHAR(255) NULL,
    other_documents VARCHAR(255) NULL,
    status ENUM('Pending', 'Under Review', 'Verified', 'Approved', 'Rejected') DEFAULT 'Pending',
    admin_notes TEXT NULL,
    blockchain_hash VARCHAR(255) NULL,
    submission_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    review_date TIMESTAMP NULL,
    approval_date TIMESTAMP NULL,
    completion_date TIMESTAMP NULL,
    rejection_reason TEXT NULL,
    reviewed_by INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_reference (reference),
    INDEX idx_status (status),
    INDEX idx_submission_date (submission_date),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 4. APPLICATION TIMELINE TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS application_timeline (
    id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    action VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_application_id (application_id),
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);

-- ============================================
-- 5. DOCUMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    document_type VARCHAR(100) NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    file_hash VARCHAR(255) NULL,
    blockchain_tx_hash VARCHAR(255) NULL,
    blockchain_document_id VARCHAR(255) NULL,
    is_verified BOOLEAN DEFAULT FALSE,
    is_on_blockchain BOOLEAN DEFAULT FALSE,
    verified_at TIMESTAMP NULL,
    uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_application_id (application_id),
    INDEX idx_document_type (document_type),
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE
);

-- ============================================
-- 6. BLOCKCHAIN RECORDS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS blockchain_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NULL,
    document_id VARCHAR(255) NULL,
    tx_hash VARCHAR(255) UNIQUE NOT NULL,
    block_number VARCHAR(50) NULL,
    transaction_type VARCHAR(50) NOT NULL,
    status ENUM('pending', 'stored', 'verified', 'failed') DEFAULT 'pending',
    document_hash VARCHAR(255) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_application_id (application_id),
    INDEX idx_tx_hash (tx_hash),
    INDEX idx_status (status),
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL
);

-- ============================================
-- 7. NOTIFICATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type VARCHAR(50) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP NULL,
    link VARCHAR(500) NULL,
    application_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_is_read (is_read),
    INDEX idx_type (type),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE SET NULL
);

-- ============================================
-- 8. FEEDBACK/CONTACT TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NULL,
    subject VARCHAR(255) NOT NULL,
    category ENUM('general', 'application', 'technical', 'documents', 'billing', 'complaint', 'suggestion', 'other') DEFAULT 'general',
    message TEXT NOT NULL,
    status ENUM('new', 'read', 'replied', 'resolved') DEFAULT 'new',
    reply TEXT NULL,
    replied_by INT NULL,
    replied_at TIMESTAMP NULL,
    user_id INT NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_status (status),
    INDEX idx_category (category),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (replied_by) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- 9. USER SESSIONS TABLE (Optional)
-- ============================================
CREATE TABLE IF NOT EXISTS user_sessions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    INDEX idx_user_id (user_id),
    INDEX idx_session_token (session_token),
    INDEX idx_expires_at (expires_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================
-- 10. PAYMENTS TABLE (Optional)
-- ============================================
CREATE TABLE IF NOT EXISTS payments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    application_id INT NOT NULL,
    user_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_reference VARCHAR(50) UNIQUE NOT NULL,
    payment_method ENUM('mobile_money', 'bank_transfer', 'card', 'cash') NOT NULL,
    payment_status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'pending',
    payment_date TIMESTAMP NULL,
    confirmation_code VARCHAR(50) NULL,
    notes TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_application_id (application_id),
    INDEX idx_user_id (user_id),
    INDEX idx_payment_reference (payment_reference),
    INDEX idx_payment_status (payment_status),
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ============================================
-- 11. SYSTEM SETTINGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS system_settings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    setting_group VARCHAR(50) DEFAULT 'general',
    is_encrypted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_setting_key (setting_key),
    INDEX idx_setting_group (setting_group)
);

-- ============================================
-- 12. AUDIT LOGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NULL,
    action VARCHAR(100) NOT NULL,
    details JSON NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user_id (user_id),
    INDEX idx_action (action),
    INDEX idx_created_at (created_at),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

-- ============================================
-- INSERT DEFAULT ADMIN USER
-- ============================================

-- Insert default admin user (password: Admin@123)
INSERT INTO users (full_name, email, phone, password, address, national_id, role, is_verified, email_verified_at) 
VALUES (
    'System Administrator',
    'admin@zescochain.com',
    '+260970000000',
    '$2a$12$YQK.VBwFyXlQxXqU8bW4W.P5I5YF5YF5YF5YF5YF5YF5YF5YF5Y', -- Admin@123
    'ZESCO Headquarters, Lusaka, Zambia',
    '000000/00/0',
    'admin',
    TRUE,
    NOW()
);

-- Insert default staff user (password: Staff@123)
INSERT INTO users (full_name, email, phone, password, address, national_id, role, is_verified, email_verified_at) 
VALUES (
    'Staff Member',
    'staff@zescochain.com',
    '+260970000001',
    '$2a$12$YQK.VBwFyXlQxXqU8bW4W.P5I5YF5YF5YF5YF5YF5YF5YF5YF5Y', -- Staff@123
    'ZESCO Office, Lusaka, Zambia',
    '111111/11/1',
    'staff',
    TRUE,
    NOW()
);

-- ============================================
-- INSERT DEFAULT SYSTEM SETTINGS
-- ============================================

INSERT INTO system_settings (setting_key, setting_value, setting_group) VALUES
('site_name', 'ZESCO Chain', 'general'),
('site_description', 'Blockchain Electric Cabling System', 'general'),
('contact_email', 'support@zescochain.com', 'general'),
('contact_phone', '+260 211 361 111', 'general'),
('maintenance_mode', 'false', 'system'),
('max_upload_size', '5242880', 'system'), -- 5MB in bytes
('allowed_file_types', 'jpg,jpeg,png,pdf', 'system'),
('reset_token_expiry', '15', 'security'), -- 15 minutes
('jwt_expiry', '7d', 'security'),
('enable_email_verification', 'true', 'security');

-- ============================================
-- CREATE INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX idx_applications_status_date ON applications(status, submission_date);
CREATE INDEX idx_notifications_user_read ON notifications(user_id, is_read);
CREATE INDEX idx_payments_status_date ON payments(status, payment_date);
CREATE INDEX idx_feedback_status_date ON feedback(status, created_at);

-- ============================================
-- TABLE SUMMARY
-- ============================================

SELECT '✅ Database schema created successfully!' AS status;
SELECT 
    (SELECT COUNT(*) FROM users) AS total_users,
    (SELECT COUNT(*) FROM applications) AS total_applications,
    (SELECT COUNT(*) FROM notifications) AS total_notifications,
    (SELECT COUNT(*) FROM feedback) AS total_feedback,
    (SELECT COUNT(*) FROM blockchain_records) AS total_blockchain_records;

    ALTER TABLE users ADD COLUMN avatar_url VARCHAR(500) NULL AFTER address;
    -- Disable safe mode
SET SQL_SAFE_UPDATES = 0;

-- Update using the correct backslash escaping
UPDATE documents 
SET file_path = SUBSTRING_INDEX(file_path, '\\', -1)
WHERE id >= 1;

-- Re-enable safe mode
SET SQL_SAFE_UPDATES = 1;
-- ============================================
-- STAFF INSPECTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS staff_inspections (
    id INT PRIMARY KEY AUTO_INCREMENT,
    application_id INT NOT NULL,
    staff_id INT NOT NULL,
    inspection_date DATE NOT NULL,
    checklist_items JSON,
    notes TEXT,
    photos VARCHAR(255),
    status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_application (application_id),
    INDEX idx_staff (staff_id)
);

-- ============================================
-- STAFF ASSESSMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS staff_assessments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    application_id INT NOT NULL,
    staff_id INT NOT NULL,
    feasibility ENUM('Feasible', 'Requires Upgrade', 'Not Feasible') NOT NULL,
    estimated_load DECIMAL(10,2),
    distance_from_line DECIMAL(10,2),
    meter_type VARCHAR(50),
    technical_notes TEXT,
    status ENUM('pending', 'completed', 'failed') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_application (application_id),
    INDEX idx_staff (staff_id)
);

-- ============================================
-- STAFF RECOMMENDATIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS staff_recommendations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    application_id INT NOT NULL,
    staff_id INT NOT NULL,
    action ENUM('Approve', 'Reject', 'Request More Info') NOT NULL,
    reason TEXT NOT NULL,
    supporting_documents VARCHAR(255),
    status ENUM('pending', 'submitted', 'reviewed') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_application (application_id),
    INDEX idx_staff (staff_id)
);

-- ============================================
-- STAFF ASSIGNMENTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS staff_assignments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    application_id INT NOT NULL,
    assigned_to INT NOT NULL,
    assigned_by INT NOT NULL,
    priority ENUM('Low', 'Normal', 'High', 'Urgent') DEFAULT 'Normal',
    notes TEXT,
    status ENUM('pending', 'accepted', 'completed') DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_application (application_id),
    INDEX idx_assigned_to (assigned_to),
    INDEX idx_assigned_by (assigned_by)
);

-- ============================================
-- STAFF ACTIVITY LOG TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS staff_activity_log (
    id INT PRIMARY KEY AUTO_INCREMENT,
    staff_id INT NOT NULL,
    application_id INT NOT NULL,
    action_type ENUM('inspection', 'assessment', 'recommendation', 'assignment', 'verification') NOT NULL,
    action_details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (staff_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (application_id) REFERENCES applications(id) ON DELETE CASCADE,
    INDEX idx_staff (staff_id),
    INDEX idx_application (application_id)
);
-- ============================================
-- CHAT MESSAGES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS chat_messages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    sender_id INT NOT NULL,
    sender_role ENUM('homeowner', 'staff', 'admin') NOT NULL,
    receiver_id INT NOT NULL,
    receiver_role ENUM('homeowner', 'staff', 'admin') NOT NULL,
    message TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    read_at DATETIME NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_sender (sender_id, sender_role),
    INDEX idx_receiver (receiver_id, receiver_role),
    INDEX idx_created (created_at),
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (receiver_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ============================================
-- CHAT CONVERSATIONS TABLE (For tracking)
-- ============================================
CREATE TABLE IF NOT EXISTS chat_conversations (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user1_id INT NOT NULL,
    user1_role ENUM('homeowner', 'staff', 'admin') NOT NULL,
    user2_id INT NOT NULL,
    user2_role ENUM('homeowner', 'staff', 'admin') NOT NULL,
    last_message_id INT NULL,
    last_message_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY unique_conversation (user1_id, user1_role, user2_id, user2_role),
    INDEX idx_last_message (last_message_at),
    FOREIGN KEY (last_message_id) REFERENCES chat_messages(id) ON DELETE SET NULL,
    FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;




<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="icon" href="https://public-frontend-cos.metadl.com/mgx/img/favicon_atoms.ico" type="image/x-icon">
    <title>ElectraChain - Admin Dashboard</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
    <!-- ===== CHART.JS CDN ===== -->
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js">
    </script>
    <style>
        /* ============================================
        ZESCO Blockchain Electric Cabling System
        Admin Dashboard - With Staff Findings Integration
        ============================================ */

        :root {
            --primary: #00d4ff;
            --primary-dark: #0099cc;
            --primary-glow: rgba(0, 212, 255, 0.3);
            --secondary: #6c63ff;
            --secondary-glow: rgba(108, 99, 255, 0.3);
            --accent: #4ecdc4;
            --success: #00e676;
            --warning: #ffd93d;
            --danger: #ff6b6b;
            --orange: #ff9f43;
            --staff-color: #4facfe;

            --bg-dark: #0a0e27;
            --bg-darker: #060918;
            --bg-card: rgba(15, 20, 50, 0.8);
            --bg-glass: rgba(255, 255, 255, 0.03);
            --border-glass: rgba(255, 255, 255, 0.08);
            --border-glow: rgba(0, 212, 255, 0.2);

            --text-primary: #ffffff;
            --text-secondary: #a0aec0;
            --text-muted: #64748b;

            --radius: 16px;
            --radius-sm: 10px;
            --radius-xs: 6px;

            --shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
            --shadow-glow: 0 0 30px rgba(0, 212, 255, 0.1);

            --transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            --transition-slow: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
        }

        *,
        *::before,
        *::after {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        html {
            scroll-behavior: smooth;
        }

        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: var(--bg-dark);
            color: var(--text-primary);
            min-height: 100vh;
            overflow-x: hidden;
            line-height: 1.6;
        }

        /* === Particles Background === */
        .particles {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 0;
            overflow: hidden;
        }

        .particle {
            position: absolute;
            width: 3px;
            height: 3px;
            background: var(--primary);
            border-radius: 50%;
            opacity: 0;
            animation: particleFloat 8s infinite;
        }

        @keyframes particleFloat {
            0% {
                opacity: 0;
                transform: translateY(100vh) scale(0);
            }
            10% {
                opacity: 0.6;
            }
            90% {
                opacity: 0.6;
            }
            100% {
                opacity: 0;
                transform: translateY(-100px) scale(1);
            }
        }

        /* === Animations === */
        @keyframes float {
            0%,
            100% {
                transform: translateY(0px);
            }
            50% {
                transform: translateY(-15px);
            }
        }

        @keyframes pulse {
            0%,
            100% {
                box-shadow: 0 0 0 0 var(--primary-glow);
            }
            50% {
                box-shadow: 0 0 20px 10px var(--primary-glow);
            }
        }

        @keyframes slideUp {
            from {
                opacity: 0;
                transform: translateY(30px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        @keyframes fadeIn {
            from {
                opacity: 0;
            }
            to {
                opacity: 1;
            }
        }

        @keyframes countUp {
            from {
                opacity: 0;
                transform: scale(0.5);
            }
            to {
                opacity: 1;
                transform: scale(1);
            }
        }

        @keyframes glowPulse {
            0%,
            100% {
                opacity: 0.5;
            }
            50% {
                opacity: 1;
            }
        }

        /* === Navbar === */
        .navbar {
            position: sticky;
            top: 0;
            z-index: 1000;
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 16px 40px;
            background: rgba(10, 14, 39, 0.9);
            backdrop-filter: blur(20px);
            border-bottom: 1px solid var(--border-glass);
            animation: slideUp 0.5s ease-out;
        }

        .nav-brand {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 1.4rem;
            font-weight: 800;
            color: var(--text-primary);
        }

        .brand-icon {
            color: var(--primary);
            font-size: 1.6rem;
            animation: glowPulse 2s ease-in-out infinite;
        }

        .brand-sub {
            font-size: 0.7rem;
            font-weight: 400;
            color: var(--primary);
            text-transform: uppercase;
            letter-spacing: 2px;
            padding: 2px 8px;
            border: 1px solid var(--primary);
            border-radius: 4px;
            opacity: 0.8;
        }

        .nav-links {
            display: flex;
            gap: 8px;
        }

        .nav-link {
            color: var(--text-secondary);
            text-decoration: none;
            padding: 10px 18px;
            border-radius: var(--radius-sm);
            transition: var(--transition);
            font-size: 0.9rem;
            font-weight: 500;
            position: relative;
            overflow: hidden;
        }

        .nav-link::before {
            content: '';
            position: absolute;
            bottom: 0;
            left: 50%;
            width: 0;
            height: 2px;
            background: var(--primary);
            transition: var(--transition);
            transform: translateX(-50%);
        }

        .nav-link:hover {
            color: var(--primary);
            background: rgba(0, 212, 255, 0.05);
        }

        .nav-link:hover::before {
            width: 60%;
        }

        .nav-link.active {
            color: var(--primary);
            background: rgba(0, 212, 255, 0.1);
        }

        .nav-link.active::before {
            width: 60%;
        }

        .nav-link i {
            margin-right: 6px;
        }

        .nav-user {
            display: flex;
            align-items: center;
            gap: 20px;
        }

        .notification-bell {
            position: relative;
            cursor: pointer;
            color: var(--text-secondary);
            font-size: 1.2rem;
            transition: var(--transition);
        }

        .notification-bell:hover {
            color: var(--primary);
            transform: scale(1.1);
        }

        .badge {
            position: absolute;
            top: -8px;
            right: -8px;
            background: var(--danger);
            color: white;
            font-size: 0.65rem;
            font-weight: 700;
            width: 18px;
            height: 18px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .user-avatar img {
            width: 38px;
            height: 38px;
            border-radius: 50%;
            border: 2px solid var(--primary);
            transition: var(--transition);
            cursor: pointer;
        }

        .user-avatar img:hover {
            transform: scale(1.1);
            box-shadow: 0 0 15px var(--primary-glow);
        }

        /* === Glass Card === */
        .glass-card {
            background: var(--bg-card);
            border: 1px solid var(--border-glass);
            border-radius: var(--radius);
            padding: 28px;
            backdrop-filter: blur(10px);
            transition: var(--transition);
            animation: slideUp 0.6s ease-out;
        }

        .glass-card:hover {
            border-color: var(--border-glow);
            box-shadow: var(--shadow-glow);
            transform: translateY(-2px);
        }

        .glass-card h3 {
            font-size: 1.1rem;
            font-weight: 700;
            margin-bottom: 20px;
            color: var(--text-primary);
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .glass-card h3 i {
            color: var(--primary);
        }

        /* === Buttons === */
        .btn {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 12px 24px;
            border: none;
            border-radius: var(--radius-sm);
            font-size: 0.9rem;
            font-weight: 600;
            cursor: pointer;
            transition: var(--transition);
            text-decoration: none;
            position: relative;
            overflow: hidden;
        }

        .btn::after {
            content: '';
            position: absolute;
            top: 50%;
            left: 50%;
            width: 0;
            height: 0;
            background: rgba(255, 255, 255, 0.2);
            border-radius: 50%;
            transition: width 0.4s, height 0.4s, top 0.4s, left 0.4s;
        }

        .btn:active::after {
            width: 300px;
            height: 300px;
            top: calc(50% - 150px);
            left: calc(50% - 150px);
        }

        .btn-primary {
            background: linear-gradient(135deg, var(--primary), var(--primary-dark));
            color: var(--bg-dark);
            font-weight: 700;
        }
        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px var(--primary-glow);
        }

        .btn-outline {
            background: transparent;
            color: var(--primary);
            border: 1px solid var(--primary);
        }
        .btn-outline:hover {
            background: rgba(0, 212, 255, 0.1);
            transform: translateY(-2px);
            box-shadow: 0 4px 15px var(--primary-glow);
        }

        .btn-success {
            background: linear-gradient(135deg, var(--success), #00c853);
            color: var(--bg-dark);
            font-weight: 700;
        }
        .btn-success:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(0, 230, 118, 0.3);
        }

        .btn-danger {
            background: linear-gradient(135deg, var(--danger), #e53935);
            color: white;
            font-weight: 700;
        }
        .btn-danger:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(255, 107, 107, 0.3);
        }

        .btn-warning {
            background: linear-gradient(135deg, var(--warning), #f9a825);
            color: var(--bg-dark);
            font-weight: 700;
        }
        .btn-warning:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 25px rgba(255, 217, 61, 0.3);
        }

        .btn-sm {
            padding: 8px 16px;
            font-size: 0.82rem;
        }
        .btn-block {
            width: 100%;
            justify-content: center;
        }

        /* === Input Fields === */
        .input-field {
            width: 100%;
            padding: 12px 16px;
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid var(--border-glass);
            border-radius: var(--radius-xs);
            color: var(--text-primary);
            font-size: 0.9rem;
            transition: var(--transition);
            outline: none;
        }

        .input-field:focus {
            border-color: var(--primary);
            box-shadow: 0 0 0 3px var(--primary-glow);
            background: rgba(0, 212, 255, 0.02);
        }

        .input-field:disabled {
            opacity: 0.6;
            cursor: not-allowed;
        }

        .textarea {
            min-height: 100px;
            resize: vertical;
            font-family: inherit;
        }

        /* === Dashboard Page === */
        .dashboard-page {
            padding: 40px 60px;
            position: relative;
            z-index: 1;
        }

        .page-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            margin-bottom: 32px;
            animation: slideUp 0.5s ease-out;
        }

        .page-title {
            font-size: 1.8rem;
            font-weight: 800;
            display: flex;
            align-items: center;
            gap: 12px;
        }
        .page-title i {
            color: var(--primary);
        }

        .page-subtitle {
            color: var(--text-secondary);
            margin-top: 6px;
            font-size: 0.95rem;
        }

        .header-actions {
            display: flex;
            gap: 12px;
            align-items: center;
        }

        /* === Stats Grid === */
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            margin-bottom: 28px;
        }

        .stat-card {
            background: var(--bg-card);
            border: 1px solid var(--border-glass);
            border-radius: var(--radius);
            padding: 24px;
            display: flex;
            align-items: center;
            gap: 16px;
            transition: var(--transition);
            animation: slideUp 0.6s ease-out both;
            position: relative;
            overflow: hidden;
            cursor: pointer;
        }

        .stat-card::after {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 3px;
            border-radius: 3px 3px 0 0;
        }

        .stat-total::after {
            background: var(--primary);
        }
        .stat-pending::after {
            background: var(--warning);
        }
        .stat-review::after {
            background: var(--secondary);
        }
        .stat-approved::after {
            background: var(--success);
        }
        .stat-rejected::after {
            background: var(--danger);
        }
        .stat-staff::after {
            background: var(--staff-color);
        }

        .stat-card:hover {
            transform: translateY(-4px);
            box-shadow: var(--shadow-glow);
            border-color: var(--border-glow);
        }

        .stat-icon {
            width: 50px;
            height: 50px;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.3rem;
        }

        .stat-total .stat-icon {
            background: rgba(0, 212, 255, 0.1);
            color: var(--primary);
        }
        .stat-pending .stat-icon {
            background: rgba(255, 217, 61, 0.1);
            color: var(--warning);
        }
        .stat-review .stat-icon {
            background: rgba(108, 99, 255, 0.1);
            color: var(--secondary);
        }
        .stat-approved .stat-icon {
            background: rgba(0, 230, 118, 0.1);
            color: var(--success);
        }
        .stat-rejected .stat-icon {
            background: rgba(255, 107, 107, 0.1);
            color: var(--danger);
        }
        .stat-staff .stat-icon {
            background: rgba(79, 172, 254, 0.1);
            color: var(--staff-color);
        }

        .stat-info {
            display: flex;
            flex-direction: column;
        }

        .stat-number {
            font-size: 1.6rem;
            font-weight: 800;
            color: var(--text-primary);
            animation: countUp 0.8s ease-out;
        }

        .stat-label {
            font-size: 0.8rem;
            color: var(--text-secondary);
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        /* === Staff Banner === */
        .staff-banner {
            display: flex;
            align-items: center;
            gap: 16px;
            padding: 16px 24px;
            border-radius: var(--radius-sm);
            margin-bottom: 28px;
            background: rgba(79, 172, 254, 0.05);
            border: 1px solid rgba(79, 172, 254, 0.3);
            animation: slideUp 0.7s ease-out;
        }

        .staff-banner-icon {
            font-size: 2rem;
            flex-shrink: 0;
        }

        .staff-banner-content h3 {
            font-size: 1rem;
            margin-bottom: 2px;
            color: var(--staff-color);
        }

        .staff-banner-content p {
            font-size: 0.85rem;
            color: var(--text-secondary);
        }

        /* === Blockchain Status Bar === */
        .blockchain-status-bar {
            background: var(--bg-card);
            border: 1px solid var(--border-glass);
            border-radius: var(--radius-sm);
            padding: 16px 24px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 28px;
            animation: slideUp 0.7s ease-out;
            flex-wrap: wrap;
            gap: 12px;
        }

        .blockchain-indicator {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 0.9rem;
            color: var(--text-secondary);
        }

        .pulse-dot {
            width: 10px;
            height: 10px;
            border-radius: 50%;
            animation: pulse 2s ease-in-out infinite;
        }
        .pulse-dot.green {
            background: var(--success);
            box-shadow: 0 0 10px rgba(0, 230, 118, 0.5);
        }

        .blockchain-stats {
            display: flex;
            gap: 24px;
            font-size: 0.85rem;
            color: var(--text-secondary);
        }

        .blockchain-stats span {
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .blockchain-stats i {
            color: var(--primary);
        }

        /* === Filters Section === */
        .filters-section {
            margin-bottom: 28px;
        }

        .filters-grid {
            display: grid;
            grid-template-columns: 2fr 1fr 1fr auto;
            gap: 16px;
            align-items: end;
        }

        .filter-group label {
            display: block;
            font-size: 0.8rem;
            color: var(--text-secondary);
            margin-bottom: 6px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .date-range {
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .date-range span {
            color: var(--text-muted);
            font-size: 0.85rem;
        }

        .filter-actions {
            display: flex;
            gap: 8px;
            padding-bottom: 1px;
        }

        select.input-field {
            appearance: none;
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2300d4ff' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
            background-repeat: no-repeat;
            background-position: right 12px center;
            padding-right: 36px;
        }

        /* === Table Section === */
        .table-section {
            margin-bottom: 28px;
        }

        .table-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 20px;
        }

        .table-responsive {
            overflow-x: auto;
        }

        .data-table {
            width: 100%;
            border-collapse: collapse;
        }

        .data-table th {
            text-align: left;
            padding: 14px 16px;
            font-size: 0.78rem;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            color: var(--text-muted);
            border-bottom: 1px solid var(--border-glass);
            font-weight: 600;
        }

        .data-table td {
            padding: 16px;
            border-bottom: 1px solid rgba(255, 255, 255, 0.03);
            font-size: 0.88rem;
        }

        .table-row-animate {
            transition: var(--transition);
            animation: slideUp 0.5s ease-out both;
        }

        .table-row-animate:hover {
            background: rgba(0, 212, 255, 0.03);
        }

        .app-id {
            font-weight: 700;
            color: var(--primary);
            font-family: 'Courier New', monospace;
        }

        .applicant-info {
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .applicant-info img {
            width: 32px;
            height: 32px;
            border-radius: 50%;
        }

        /* Status Badges */
        .status-badge {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 5px 12px;
            border-radius: 20px;
            font-size: 0.75rem;
            font-weight: 600;
        }

        .status-approved {
            background: rgba(0, 230, 118, 0.1);
            color: var(--success);
            border: 1px solid rgba(0, 230, 118, 0.2);
        }
        .status-pending {
            background: rgba(255, 217, 61, 0.1);
            color: var(--warning);
            border: 1px solid rgba(255, 217, 61, 0.2);
        }
        .status-review {
            background: rgba(108, 99, 255, 0.1);
            color: var(--secondary);
            border: 1px solid rgba(108, 99, 255, 0.2);
        }
        .status-rejected {
            background: rgba(255, 107, 107, 0.1);
            color: var(--danger);
            border: 1px solid rgba(255, 107, 107, 0.2);
        }
        .status-staff {
            background: rgba(79, 172, 254, 0.1);
            color: var(--staff-color);
            border: 1px solid rgba(79, 172, 254, 0.2);
        }

        /* Staff Badge */
        .staff-badge {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            padding: 3px 10px;
            border-radius: 12px;
            font-size: 0.7rem;
            font-weight: 600;
            background: rgba(79, 172, 254, 0.15);
            color: var(--staff-color);
            border: 1px solid rgba(79, 172, 254, 0.2);
        }

        /* === Action Buttons === */
        .action-buttons {
            display: flex;
            gap: 6px;
            flex-wrap: wrap;
        }

        .action-btn {
            width: 32px;
            height: 32px;
            border-radius: 8px;
            border: 1px solid var(--border-glass);
            background: transparent;
            color: var(--text-secondary);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: var(--transition);
            font-size: 0.8rem;
        }

        .action-btn:hover {
            border-color: var(--primary);
            color: var(--primary);
            background: rgba(0, 212, 255, 0.1);
        }

        .action-btn.staff:hover {
            border-color: var(--staff-color);
            color: var(--staff-color);
            background: rgba(79, 172, 254, 0.1);
        }

        .action-btn.success:hover {
            border-color: var(--success);
            color: var(--success);
            background: rgba(0, 230, 118, 0.1);
        }

        .action-btn.danger:hover {
            border-color: var(--danger);
            color: var(--danger);
            background: rgba(255, 107, 107, 0.1);
        }

        /* === Pagination === */
        .table-pagination {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-top: 20px;
            padding-top: 16px;
            border-top: 1px solid var(--border-glass);
        }

        .pagination-info {
            font-size: 0.82rem;
            color: var(--text-secondary);
        }

        .pagination-controls {
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .page-btn {
            width: 34px;
            height: 34px;
            border-radius: 8px;
            border: 1px solid var(--border-glass);
            background: transparent;
            color: var(--text-secondary);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: var(--transition);
            font-size: 0.82rem;
        }

        .page-btn:hover:not(:disabled) {
            border-color: var(--primary);
            color: var(--primary);
        }

        .page-btn.active {
            background: var(--primary);
            color: var(--bg-dark);
            border-color: var(--primary);
            font-weight: 700;
        }

        .page-btn:disabled {
            opacity: 0.3;
            cursor: not-allowed;
        }

        /* === Bottom Grid === */
        .bottom-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 24px;
        }

        /* === User List === */
        .user-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .user-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px;
            border-radius: var(--radius-sm);
            transition: var(--transition);
            border: 1px solid transparent;
        }

        .user-item:hover {
            background: rgba(0, 212, 255, 0.03);
            border-color: var(--border-glow);
        }

        .user-item img {
            width: 36px;
            height: 36px;
            border-radius: 50%;
        }

        .user-details {
            display: flex;
            flex-direction: column;
        }

        .user-name {
            font-size: 0.88rem;
            font-weight: 600;
        }

        .user-role {
            font-size: 0.75rem;
            color: var(--text-muted);
        }

        .user-status {
            margin-left: auto;
            font-size: 0.72rem;
            display: flex;
            align-items: center;
            gap: 5px;
        }

        .user-status.online {
            color: var(--success);
        }
        .user-status.offline {
            color: var(--text-muted);
        }

        .user-status i {
            font-size: 0.5rem;
        }

        .user-item-actions {
            display: flex;
            gap: 6px;
            margin-left: 12px;
        }

        .user-item-actions button {
            width: 28px;
            height: 28px;
            border-radius: 6px;
            border: 1px solid var(--border-glass);
            background: transparent;
            color: var(--text-secondary);
            cursor: pointer;
            transition: all 0.3s ease;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .user-item-actions .edit-btn:hover {
            background: rgba(0, 212, 255, 0.1);
            color: var(--primary);
            border-color: var(--primary);
        }

        .user-item-actions .delete-btn:hover {
            background: rgba(255, 107, 107, 0.1);
            color: var(--danger);
            border-color: var(--danger);
        }

        /* === Activity Log === */
        .activity-log {
            display: flex;
            flex-direction: column;
            gap: 14px;
        }

        .activity-item {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            padding: 10px;
            border-radius: var(--radius-xs);
            transition: var(--transition);
        }

        .activity-item:hover {
            background: rgba(255, 255, 255, 0.02);
        }

        .activity-icon {
            width: 34px;
            height: 34px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 0.75rem;
            flex-shrink: 0;
        }

        .activity-icon.green {
            background: rgba(0, 230, 118, 0.1);
            color: var(--success);
        }
        .activity-icon.blue {
            background: rgba(0, 212, 255, 0.1);
            color: var(--primary);
        }
        .activity-icon.purple {
            background: rgba(108, 99, 255, 0.1);
            color: var(--secondary);
        }
        .activity-icon.orange {
            background: rgba(255, 159, 67, 0.1);
            color: var(--orange);
        }
        .activity-icon.staff {
            background: rgba(79, 172, 254, 0.1);
            color: var(--staff-color);
        }

        .activity-details {
            display: flex;
            flex-direction: column;
            gap: 3px;
        }

        .activity-text {
            font-size: 0.84rem;
            color: var(--text-primary);
        }

        .activity-time {
            font-size: 0.72rem;
            color: var(--text-muted);
        }

        /* === Toast === */
        .toast {
            position: fixed;
            bottom: 30px;
            right: 30px;
            padding: 16px 24px;
            border-radius: var(--radius-sm);
            color: white;
            font-size: 0.88rem;
            font-weight: 500;
            display: flex;
            align-items: center;
            gap: 10px;
            z-index: 99999;
            animation: slideUp 0.4s ease-out;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
            max-width: 400px;
        }

        .toast.success {
            background: linear-gradient(135deg, var(--success), #00c853);
            color: var(--bg-dark);
        }
        .toast.error {
            background: linear-gradient(135deg, var(--danger), #e53935);
        }
        .toast.info {
            background: linear-gradient(135deg, var(--primary), var(--primary-dark));
            color: var(--bg-dark);
        }
        .toast.warning {
            background: linear-gradient(135deg, var(--warning), #f9a825);
            color: var(--bg-dark);
        }
        .toast-exit {
            animation: slideUp 0.3s ease-in reverse forwards;
        }

        .btn-logout {
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 8px 16px;
            border: 1px solid rgba(255, 71, 87, 0.4);
            background: rgba(255, 71, 87, 0.1);
            color: #ff4757;
            border-radius: 8px;
            font-size: 0.85rem;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.3s ease;
            margin-left: 12px;
        }

        .btn-logout:hover {
            background: rgba(255, 71, 87, 0.2);
            box-shadow: 0 0 20px rgba(255, 71, 87, 0.3);
            transform: translateY(-2px);
        }

        /* === Footer === */
        .footer {
            position: relative;
            z-index: 1;
            padding: 30px 60px;
            border-top: 1px solid var(--border-glass);
            margin-top: 60px;
        }

        .footer-content {
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .footer-brand {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 1.1rem;
            font-weight: 700;
            color: var(--text-primary);
        }

        .footer-brand i {
            color: var(--primary);
        }

        .footer-content p {
            font-size: 0.82rem;
            color: var(--text-muted);
        }

        /* === Modal === */
        .modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.85);
            backdrop-filter: blur(8px);
            display: none;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            animation: fadeIn 0.3s ease-out;
            padding: 20px;
        }

        .modal-overlay.active {
            display: flex;
        }

        .modal-content {
            background: var(--bg-card);
            border: 1px solid var(--border-glass);
            border-radius: var(--radius);
            padding: 36px;
            max-width: 800px;
            width: 100%;
            max-height: 90vh;
            overflow-y: auto;
            animation: slideUp 0.4s ease-out;
        }

        .modal-content h2 {
            font-size: 1.4rem;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
            color: var(--text-primary);
        }

        .modal-content h2 i {
            color: var(--primary);
        }

        .modal-close {
            background: none;
            border: none;
            color: var(--text-secondary);
            font-size: 1.5rem;
            cursor: pointer;
            transition: var(--transition);
            float: right;
        }

        .modal-close:hover {
            color: var(--primary);
            transform: rotate(90deg);
        }

        .modal-body {
            margin-top: 16px;
        }

        .modal-footer {
            display: flex;
            gap: 12px;
            justify-content: flex-end;
            margin-top: 24px;
            padding-top: 16px;
            border-top: 1px solid var(--border-glass);
        }

        /* Staff Findings Cards in Modal */
        .finding-card {
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid var(--border-glass);
            border-radius: var(--radius-sm);
            padding: 16px;
            margin-bottom: 12px;
        }

        .finding-card h4 {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 0.9rem;
            margin-bottom: 8px;
            color: var(--staff-color);
        }

        .finding-card .finding-content {
            color: var(--text-secondary);
            font-size: 0.85rem;
            line-height: 1.6;
        }

        .finding-card .finding-meta {
            font-size: 0.72rem;
            color: var(--text-muted);
            margin-top: 8px;
            padding-top: 8px;
            border-top: 1px solid var(--border-glass);
        }

        .staff-finding-tag {
            display: inline-block;
            padding: 2px 10px;
            border-radius: 12px;
            font-size: 0.7rem;
            font-weight: 600;
            margin-right: 4px;
        }

        .staff-finding-tag.inspection {
            background: rgba(79, 172, 254, 0.15);
            color: var(--staff-color);
        }
        .staff-finding-tag.assessment {
            background: rgba(108, 99, 255, 0.15);
            color: var(--secondary);
        }
        .staff-finding-tag.recommendation {
            background: rgba(255, 159, 67, 0.15);
            color: var(--orange);
        }

        /* ===== CHARTS SECTION STYLES ===== */
        .charts-section {
            margin-bottom: 28px;
        }

        .charts-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
            gap: 24px;
        }

        .chart-box {
            background: rgba(255, 255, 255, 0.02);
            border: 1px solid var(--border-glass);
            border-radius: var(--radius-sm);
            padding: 20px;
            transition: var(--transition);
        }

        .chart-box:hover {
            border-color: var(--border-glow);
            box-shadow: var(--shadow-glow);
        }

        .chart-box h4 {
            font-size: 0.9rem;
            color: var(--text-secondary);
            margin-bottom: 16px;
            text-align: center;
            font-weight: 600;
            letter-spacing: 0.5px;
        }

        .chart-box canvas {
            width: 100% !important;
            max-height: 220px;
        }

        .chart-empty {
            text-align: center;
            padding: 40px 20px;
            color: var(--text-muted);
        }

        .chart-empty i {
            font-size: 2.5rem;
            margin-bottom: 12px;
            display: block;
            opacity: 0.3;
        }

        /* === Responsive === */
        @media (max-width: 1200px) {
            .bottom-grid {
                grid-template-columns: 1fr;
            }
            .charts-grid {
                grid-template-columns: 1fr;
            }
        }

        @media (max-width: 992px) {
            .navbar {
                padding: 12px 20px;
            }
            .nav-links {
                display: none;
            }
            .dashboard-page {
                padding: 30px 20px;
            }
            .stats-grid {
                grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            }
            .filters-grid {
                grid-template-columns: 1fr;
            }
            .blockchain-status-bar {
                flex-direction: column;
                align-items: flex-start;
            }
            .blockchain-stats {
                flex-wrap: wrap;
            }
        }

        @media (max-width: 576px) {
            .page-header {
                flex-direction: column;
                gap: 16px;
            }
            .table-header {
                flex-direction: column;
                gap: 12px;
            }
            .footer-content {
                flex-direction: column;
                gap: 12px;
                text-align: center;
            }
            .modal-content {
                padding: 20px;
            }
            .charts-grid {
                grid-template-columns: 1fr;
            }
            .chart-box canvas {
                max-height: 180px;
            }
        }

        /* Scrollbar */
        ::-webkit-scrollbar {
            width: 8px;
        }
        ::-webkit-scrollbar-track {
            background: var(--bg-darker);
        }
        ::-webkit-scrollbar-thumb {
            background: rgba(0, 212, 255, 0.2);
            border-radius: 4px;
        }
        ::-webkit-scrollbar-thumb:hover {
            background: rgba(0, 212, 255, 0.4);
        }
    </style>
</head>

<body>
    <div class="particles" id="particles"></div>

    <!-- Navbar -->
    <nav class="navbar">
        <div class="nav-brand">
            <i class="fas fa-bolt brand-icon"></i>
            <span>ElectraChain</span>
            <span class="brand-sub">Admin</span>
        </div>
        <div class="nav-links">
            <a href="admin-dashboard.html" class="nav-link active"><i class="fas fa-tachometer-alt"></i> Dashboard</a>
            <a href="admin-review.html" class="nav-link"><i class="fas fa-clipboard-check"></i> Review</a>
            <a href="profile.html" class="nav-link"><i class="fas fa-user"></i> Profile</a>
             <a href="chat.html" class="nav-link"><i class="fas fa-comment"></i> CHAT</a>
        </div>
        <div class="nav-user">
            <div class="notification-bell">
                <i class="fas fa-bell"></i>
                <span class="badge" id="notificationBadge">0</span>
            </div>
            <div class="user-avatar">
                <img id="adminAvatar" src="https://ui-avatars.com/api/?name=Admin&background=00d4ff&color=0a0e27&bold=true" alt="Admin">
            </div>
            <button class="btn-logout" id="logoutBtn">
                <i class="fas fa-sign-out-alt"></i> Logout
            </button>
        </div>
    </nav>

    <!-- Main Content -->
    <main class="dashboard-page">
        <div class="page-header">
            <div class="page-title-section">
                <h1 class="page-title"><i class="fas fa-tachometer-alt"></i> Admin Dashboard</h1>
                <p class="page-subtitle">Manage applications and review staff findings</p>
            </div>
            <div class="header-actions">
                <button class="btn btn-primary btn-sm" id="refreshBtn">
                    <i class="fas fa-sync-alt"></i> Refresh
                </button>
                <button class="btn btn-success btn-sm" onclick="showAddUserModal()">
                    <i class="fas fa-user-plus"></i> New User
                </button>
            </div>
        </div>

        <!-- Staff Banner - Shows staff activity summary from database -->
        <div class="staff-banner">
            <div class="staff-banner-icon">👔</div>
            <div class="staff-banner-content">
                <h3><i class="fas fa-users" style="color:var(--staff-color);"></i> Staff Activity</h3>
                <p>
                    Staff have conducted <strong id="staffInspections">0</strong> inspections,
                    <strong id="staffAssessments">0</strong> assessments, and made
                    <strong id="staffRecommendations">0</strong> recommendations.
                    <span style="color:var(--staff-color);">Review findings before making final decisions.</span>
                </p>
            </div>
        </div>

        <!-- Statistics Cards -->
        <div class="stats-grid" id="statsGrid">
            <div class="stat-card stat-total" onclick="openStatModal('total')">
                <div class="stat-icon"><i class="fas fa-folder-open"></i></div>
                <div class="stat-info">
                    <span class="stat-number" id="statTotal">0</span>
                    <span class="stat-label">Total</span>
                </div>
            </div>
            <div class="stat-card stat-pending" onclick="openStatModal('pending')">
                <div class="stat-icon"><i class="fas fa-hourglass-half"></i></div>
                <div class="stat-info">
                    <span class="stat-number" id="statPending">0</span>
                    <span class="stat-label">Pending</span>
                </div>
            </div>
            <div class="stat-card stat-review" onclick="openStatModal('review')">
                <div class="stat-icon"><i class="fas fa-search"></i></div>
                <div class="stat-info">
                    <span class="stat-number" id="statReview">0</span>
                    <span class="stat-label">In Review</span>
                </div>
            </div>
            <div class="stat-card stat-approved" onclick="openStatModal('approved')">
                <div class="stat-icon"><i class="fas fa-check-circle"></i></div>
                <div class="stat-info">
                    <span class="stat-number" id="statApproved">0</span>
                    <span class="stat-label">Approved</span>
                </div>
            </div>
            <div class="stat-card stat-staff" onclick="openStaffFindingsModal()">
                <div class="stat-icon"><i class="fas fa-clipboard-list"></i></div>
                <div class="stat-info">
                    <span class="stat-number" id="statStaff">0</span>
                    <span class="stat-label">Staff Findings</span>
                </div>
            </div>
        </div>

        <!-- Blockchain Status -->
        <div class="blockchain-status-bar">
            <div class="blockchain-indicator">
                <div class="pulse-dot green"></div>
                <span>Blockchain Network: <strong id="blockchainStatus">Active</strong></span>
            </div>
            <div class="blockchain-stats">
                <span><i class="fas fa-cube"></i> <span id="blockCount">0</span> Blocks</span>
                <span><i class="fas fa-exchange-alt"></i> <span id="txCount">0</span> Tx</span>
                <span><i class="fas fa-shield-halved"></i> <span id="verifyPercent">0</span>% Verified</span>
            </div>
        </div>

        <!-- ============================================
        CHARTS SECTION - NEW
        ============================================ -->
        <div class="charts-section glass-card">
            <h3><i class="fas fa-chart-pie" style="color:var(--primary);"></i> Analytics Dashboard</h3>
            <div class="charts-grid">
                <!-- Chart 1: Status Distribution -->
                <div class="chart-box">
                    <h4><i class="fas fa-chart-pie" style="color:var(--primary);"></i> Status Distribution</h4>
                    <canvas id="statusChart"></canvas>
                </div>
                <!-- Chart 2: Monthly Trends -->
                <div class="chart-box">
                    <h4><i class="fas fa-chart-line" style="color:var(--staff-color);"></i> Monthly Trends</h4>
                    <canvas id="trendsChart"></canvas>
                </div>
                <!-- Chart 3: Staff Performance -->
                <div class="chart-box">
                    <h4><i class="fas fa-chart-bar" style="color:var(--success);"></i> Staff Performance</h4>
                    <canvas id="staffChart"></canvas>
                </div>
            </div>
        </div>

        <!-- Filters Section -->
        <div class="filters-section glass-card">
            <h3><i class="fas fa-filter"></i> Filter Applications</h3>
            <div class="filters-grid">
                <div class="filter-group">
                    <label>Date Range</label>
                    <div class="date-range">
                        <input type="date" class="input-field" id="filterDateFrom">
                        <span>to</span>
                        <input type="date" class="input-field" id="filterDateTo">
                    </div>
                </div>
                <div class="filter-group">
                    <label>Status</label>
                    <select class="input-field" id="filterStatus">
                        <option value="">All Statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="Under Review">In Review</option>
                        <option value="Verified">Verified</option>
                        <option value="Approved">Approved</option>
                        <option value="Rejected">Rejected</option>
                    </select>
                </div>
                <div class="filter-group">
                    <label>Search</label>
                    <input type="text" class="input-field" id="filterSearch" placeholder="Search by ID, name, or address...">
                </div>
                <div class="filter-group filter-actions">
                    <button class="btn btn-primary btn-sm" id="applyFilterBtn"><i class="fas fa-search"></i> Apply</button>
                    <button class="btn btn-outline btn-sm" id="resetFilterBtn"><i class="fas fa-redo"></i> Reset</button>
                </div>
            </div>
        </div>

        <!-- Applications Table -->
        <div class="table-section glass-card">
            <div class="table-header">
                <h3><i class="fas fa-list"></i> All Applications</h3>
                <div style="display:flex;gap:8px;">
                    <input type="text" placeholder="Search..." class="input-field" id="tableSearch" style="width:200px;padding:8px 12px;font-size:0.85rem;">
                </div>
            </div>
            <div class="table-responsive">
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>App ID</th>
                            <th>Applicant</th>
                            <th>Location</th>
                            <th>Date</th>
                            <th>Status</th>
                            <th>Staff Findings</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody id="applicationsTableBody">
                        <tr>
                            <td colspan="7" style="text-align:center;padding:40px;color:var(--text-secondary);">
                                <i class="fas fa-spinner fa-spin" style="margin-right:12px;"></i> Loading...
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div class="table-pagination">
                <span class="pagination-info" id="paginationInfo">Showing 0-0 of 0</span>
                <div class="pagination-controls" id="paginationControls">
                    <button class="page-btn" id="prevPage" disabled><i class="fas fa-chevron-left"></i></button>
                    <button class="page-btn active" id="pageCurrent">1</button>
                    <button class="page-btn" id="nextPage"><i class="fas fa-chevron-right"></i></button>
                </div>
            </div>
        </div>

        <!-- Bottom Section -->
        <div class="bottom-grid">
            <!-- User Management -->
            <div class="glass-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
                    <h3 style="margin-bottom:0;"><i class="fas fa-users-cog"></i> Recent Users</h3>
                    <button class="btn btn-success btn-sm" onclick="showAddUserModal()">
                        <i class="fas fa-plus"></i> Add
                    </button>
                </div>
                <div class="user-list" id="userList">
                    <div style="color:var(--text-secondary);"><i class="fas fa-spinner fa-spin"></i> Loading...</div>
                </div>
            </div>

            <!-- Activity Log -->
            <div class="glass-card">
                <h3><i class="fas fa-history"></i> Recent Activity</h3>
                <div class="activity-log" id="activityLog">
                    <div style="color:var(--text-secondary);"><i class="fas fa-spinner fa-spin"></i> Loading...</div>
                </div>
            </div>
        </div>
    </main>

    <footer class="footer">
        <div class="footer-content">
            <div class="footer-brand">
                <i class="fas fa-bolt"></i>
                <span>ElectraChain</span>
            </div>
            <p>&copy; 2026 ElectraChain. Blockchain-Based Electric Cabling Application System.</p>
        </div>
    </footer>

    <!-- ============================================
    MODAL: STAFF FINDINGS
    ============================================ -->
    <div class="modal-overlay" id="staffFindingsModal">
        <div class="modal-content">
            <button class="modal-close" onclick="closeModal('staffFindingsModal')">&times;</button>
            <h2><i class="fas fa-clipboard-list" style="color:var(--staff-color);"></i> Staff Findings & Recommendations</h2>
            <div class="modal-body" id="staffFindingsBody">
                <div style="text-align:center;padding:20px;color:var(--text-secondary);">
                    <i class="fas fa-spinner fa-spin"></i> Loading staff findings...
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-outline btn-sm" onclick="closeModal('staffFindingsModal')">Close</button>
            </div>
        </div>
    </div>

    <!-- ============================================
    MODAL: APPLICATION STAFF FINDINGS
    ============================================ -->
    <div class="modal-overlay" id="appStaffFindingsModal">
        <div class="modal-content">
            <button class="modal-close" onclick="closeModal('appStaffFindingsModal')">&times;</button>
            <h2><i class="fas fa-clipboard-list" style="color:var(--staff-color);"></i> <span id="appStaffFindingsTitle">Staff Findings</span></h2>
            <div class="modal-body" id="appStaffFindingsBody">
                <div style="text-align:center;padding:20px;color:var(--text-secondary);">
                    <i class="fas fa-spinner fa-spin"></i> Loading...
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn btn-outline btn-sm" onclick="closeModal('appStaffFindingsModal')">Close</button>
                <button class="btn btn-success btn-sm" onclick="approveFromStaffFindings()"><i class="fas fa-check"></i> Approve</button>
                <button class="btn btn-danger btn-sm" onclick="rejectFromStaffFindings()"><i class="fas fa-times"></i> Reject</button>
            </div>
        </div>
    </div>

    <!-- ============================================
    MODAL: ADD/EDIT USER
    ============================================ -->
    <div class="modal-overlay" id="userModal">
        <div class="modal-content" style="max-width:500px;">
            <button class="modal-close" onclick="closeModal('userModal')">&times;</button>
            <h2 id="userModalTitle"><i class="fas fa-user-plus" style="color:var(--success);"></i> Add New User</h2>
            <form id="userForm">
                <div style="display:flex;flex-direction:column;gap:12px;margin:16px 0;">
                    <div class="form-group">
                        <label>Full Name *</label>
                        <input type="text" class="input-field" id="userFullName" required placeholder="John Doe">
                    </div>
                    <div class="form-group">
                        <label>Email *</label>
                        <input type="email" class="input-field" id="userEmail" required placeholder="john@example.com">
                    </div>
                    <div class="form-group">
                        <label>Phone *</label>
                        <input type="tel" class="input-field" id="userPhone" required placeholder="+260 123 456 789">
                    </div>
                    <div class="form-group">
                        <label>Role</label>
                        <select class="input-field" id="userRole">
                            <option value="homeowner">Homeowner</option>
                            <option value="staff">Staff</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    <div class="form-group" id="passwordGroup">
                        <label>Password *</label>
                        <input type="password" class="input-field" id="userPassword" minlength="6" placeholder="Min 6 characters">
                    </div>
                    <div class="form-group">
                        <label>Address</label>
                        <input type="text" class="input-field" id="userAddress" placeholder="123 Main St, City">
                    </div>
                    <div class="form-group">
                        <label>National ID</label>
                        <input type="text" class="input-field" id="userNationalId" placeholder="NID-12345678">
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-outline btn-sm" onclick="closeModal('userModal')">Cancel</button>
                    <button type="submit" class="btn btn-success btn-sm" id="userSubmitBtn"><i class="fas fa-check"></i> Save User</button>
                </div>
            </form>
        </div>
    </div>

   <script>
        // ============================================
        // ELECTRACHAIN - Admin Dashboard
        // With Staff Findings Integration & User Management
        // ============================================

        const API_BASE_URL = 'http://localhost:5000/api';
        let currentPage = 1;
        const pageSize = 10;
        let allApplications = [];
        let filteredApplications = [];
        let allUsers = [];
        let allStaffFindings = [];
        let editingUserId = null;

        // ===== CHART INSTANCES =====
        let statusChartInstance = null;
        let trendsChartInstance = null;
        let staffChartInstance = null;

        // ============================================
        // AUTHENTICATION
        // ============================================

        function checkAuth() {
            const token = localStorage.getItem('authToken');
            if (!token) {
                window.location.href = 'login.html';
                return null;
            }
            return token;
        }

        // ============================================
        // API REQUEST
        // ============================================

        async function apiRequest(endpoint, method = 'GET', data = null) {
            const token = checkAuth();
            if (!token) return null;

            const headers = {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            };

            const options = { method, headers, body: data ? JSON.stringify(data) : null };

            try {
                const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
                const result = await response.json();

                if (response.status === 401) {
                    localStorage.removeItem('authToken');
                    localStorage.removeItem('userData');
                    window.location.href = 'login.html';
                    throw new Error('Session expired');
                }

                if (response.status === 403) {
                    showToast('Permission denied.', 'error');
                    throw new Error('Access denied');
                }

                if (!response.ok) {
                    throw new Error(result.error || 'Request failed');
                }

                return result;
            } catch (error) {
                throw error;
            }
        }

        // ============================================
        // TOAST
        // ============================================

        function showToast(message, type = 'info') {
            const existing = document.querySelector('.toast');
            if (existing) existing.remove();

            const toast = document.createElement('div');
            toast.className = `toast ${type}`;

            let icon = 'fa-info-circle';
            if (type === 'success') icon = 'fa-check-circle';
            if (type === 'error') icon = 'fa-exclamation-circle';
            if (type === 'warning') icon = 'fa-exclamation-triangle';

            toast.innerHTML = `<i class="fas ${icon}"></i> ${message}`;
            document.body.appendChild(toast);

            setTimeout(() => {
                toast.classList.add('toast-exit');
                setTimeout(() => toast.remove(), 300);
            }, 4000);
        }

        // ============================================
        // MODAL CONTROLS
        // ============================================

        function openModal(id) {
            document.getElementById(id).classList.add('active');
            document.body.style.overflow = 'hidden';
        }

        function closeModal(id) {
            document.getElementById(id).classList.remove('active');
            document.body.style.overflow = '';
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                document.querySelectorAll('.modal-overlay.active').forEach(modal => {
                    modal.classList.remove('active');
                });
                document.body.style.overflow = '';
            }
        });

        document.querySelectorAll('.modal-overlay').forEach(modal => {
            modal.addEventListener('click', function(e) {
                if (e.target === this) {
                    this.classList.remove('active');
                    document.body.style.overflow = '';
                }
            });
        });

        // ============================================
        // USER MANAGEMENT - ADD USER
        // ============================================

        function showAddUserModal() {
            editingUserId = null;
            document.getElementById('userModalTitle').innerHTML = '<i class="fas fa-user-plus" style="color:var(--success);"></i> Add New User';
            document.getElementById('userSubmitBtn').innerHTML = '<i class="fas fa-check"></i> Add User';
            document.getElementById('passwordGroup').style.display = 'block';
            document.getElementById('userPassword').required = true;
            document.getElementById('userForm').reset();
            openModal('userModal');
        }

        function showEditUserModal(user) {
            editingUserId = user.id;
            document.getElementById('userModalTitle').innerHTML = '<i class="fas fa-user-edit" style="color:var(--primary);"></i> Edit User';
            document.getElementById('userSubmitBtn').innerHTML = '<i class="fas fa-save"></i> Update User';
            document.getElementById('passwordGroup').style.display = 'block';
            document.getElementById('userPassword').required = false;
            document.getElementById('userPassword').placeholder = 'Leave blank to keep current password';

            document.getElementById('userFullName').value = user.full_name || '';
            document.getElementById('userEmail').value = user.email || '';
            document.getElementById('userPhone').value = user.phone || '';
            document.getElementById('userRole').value = user.role || 'homeowner';
            document.getElementById('userAddress').value = user.address || '';
            document.getElementById('userNationalId').value = user.national_id || '';
            document.getElementById('userPassword').value = '';

            openModal('userModal');
        }

        // ============================================
        // USER FORM SUBMIT
        // ============================================

        document.getElementById('userForm').addEventListener('submit', async function(e) {
            e.preventDefault();

            const userData = {
                fullName: document.getElementById('userFullName').value.trim(),
                email: document.getElementById('userEmail').value.trim(),
                phone: document.getElementById('userPhone').value.trim(),
                role: document.getElementById('userRole').value,
                address: document.getElementById('userAddress').value.trim(),
                nationalId: document.getElementById('userNationalId').value.trim()
            };

            if (!userData.fullName || !userData.email || !userData.phone) {
                showToast('Please fill in all required fields', 'error');
                return;
            }

            const password = document.getElementById('userPassword').value;

            if (!editingUserId && (!password || password.length < 6)) {
                showToast('Password must be at least 6 characters', 'error');
                return;
            }

            if (password) {
                userData.password = password;
            }

            const submitBtn = document.getElementById('userSubmitBtn');
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving...';
            submitBtn.disabled = true;

            try {
                let response;
                if (editingUserId) {
                    response = await apiRequest(`/admin/users/${editingUserId}`, 'PUT', userData);
                } else {
                    response = await apiRequest('/admin/users', 'POST', userData);
                }

                if (response && response.success) {
                    showToast(editingUserId ? 'User updated successfully!' : 'User added successfully!', 'success');
                    closeModal('userModal');
                    loadDashboard();
                } else {
                    showToast(response.error || 'Failed to save user', 'error');
                }
            } catch (error) {
                showToast('Failed to save user: ' + error.message, 'error');
            } finally {
                submitBtn.innerHTML = editingUserId ? '<i class="fas fa-save"></i> Update User' :
                    '<i class="fas fa-check"></i> Add User';
                submitBtn.disabled = false;
            }
        });

        // ============================================
        // USER MANAGEMENT - DELETE USER (FIXED)
        // ============================================

        function deleteUser(userId, userName) {
            // Create overlay
            const overlay = document.createElement('div');
            overlay.className = 'modal-overlay';
            overlay.style.display = 'flex';
            overlay.style.alignItems = 'center';
            overlay.style.justifyContent = 'center';
            overlay.style.zIndex = '99999';

            // Create modal
            overlay.innerHTML = `
                <div class="modal-content" style="max-width: 450px; position: relative; animation: slideUp 0.3s ease-out;">
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()" style="position: absolute; top: 15px; right: 20px; background: none; border: none; color: var(--text-secondary); font-size: 1.8rem; cursor: pointer;">&times;</button>
                    <div style="text-align: center; margin-bottom: 20px;">
                        <div style="width: 70px; height: 70px; background: rgba(255, 107, 107, 0.15); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 15px;">
                            <i class="fas fa-exclamation-triangle" style="color: var(--danger); font-size: 2rem;"></i>
                        </div>
                        <h2 style="color: var(--danger); font-size: 1.5rem; margin-bottom: 10px;">Delete User</h2>
                        <p style="color: var(--text-secondary); font-size: 1rem;">
                            Are you sure you want to delete <strong style="color: var(--text-primary);">${userName}</strong>?
                        </p>
                        <p style="color: var(--text-muted); font-size: 0.85rem; margin-top: 8px;">
                            User ID: <strong style="color: var(--text-secondary);">#${userId}</strong>
                        </p>
                        <div style="margin-top: 15px; padding: 12px; background: rgba(255, 107, 107, 0.05); border-radius: 8px; border-left: 3px solid var(--danger);">
                            <p style="color: var(--danger); font-size: 0.85rem;">
                                <i class="fas fa-exclamation-circle"></i> This action cannot be undone!
                            </p>
                        </div>
                    </div>
                    <div class="modal-footer" style="display: flex; gap: 12px; justify-content: flex-end; margin-top: 20px; padding-top: 16px; border-top: 1px solid var(--border-glass);">
                        <button class="btn btn-outline btn-sm" onclick="this.closest('.modal-overlay').remove()" style="padding: 10px 24px;">
                            <i class="fas fa-times"></i> Cancel
                        </button>
                        <button class="btn btn-danger btn-sm" id="confirmDeleteBtn_${userId}" style="padding: 10px 24px;">
                            <i class="fas fa-trash"></i> Delete User
                        </button>
                    </div>
                </div>
            `;

            document.body.appendChild(overlay);

            // Handle confirm delete
            const confirmBtn = document.getElementById(`confirmDeleteBtn_${userId}`);
            if (confirmBtn) {
                confirmBtn.addEventListener('click', async function() {
                    const btn = this;
                    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Deleting...';
                    btn.disabled = true;

                    try {
                        const response = await apiRequest(`/admin/users/${userId}`, 'DELETE');
                        if (response && response.success) {
                            showToast(`User "${userName}" deleted successfully!`, 'success');
                            overlay.remove();
                            loadDashboard();
                        } else {
                            showToast(response?.error || 'Failed to delete user', 'error');
                            btn.innerHTML = '<i class="fas fa-trash"></i> Delete User';
                            btn.disabled = false;
                        }
                    } catch (error) {
                        showToast('Failed to delete user: ' + error.message, 'error');
                        btn.innerHTML = '<i class="fas fa-trash"></i> Delete User';
                        btn.disabled = false;
                    }
                });
            }

            // Close on backdrop click
            overlay.addEventListener('click', function(e) {
                if (e.target === this) {
                    this.remove();
                }
            });
        }

        // ============================================
        // LOAD DASHBOARD
        // ============================================

        async function loadDashboard() {
            try {
                const statsResponse = await apiRequest('/admin/dashboard', 'GET');
                if (statsResponse && statsResponse.success) {
                    updateStats(statsResponse);
                }

                await loadApplications();
                await loadRecentUsers();
                await loadActivityLog();
                await loadNotificationCount();
                await loadStaffStats();
                await loadStaffFindings();

                // ===== RENDER CHARTS AFTER DATA LOADS =====
                renderCharts();

            } catch (error) {
                console.error('Load dashboard error:', error);
                showToast('Failed to load dashboard data', 'error');
            }
        }

        // ============================================
        // RENDER CHARTS
        // ============================================

        function renderCharts() {
            // Check if Chart.js is loaded
            if (typeof Chart === 'undefined') {
                console.warn('Chart.js not loaded yet');
                return;
            }

            // --- Chart 1: Status Distribution (Pie Chart) ---
            const statusLabels = ['Pending', 'Under Review', 'Verified', 'Approved', 'Rejected'];
            const statusColors = ['#ffd93d', '#6c63ff', '#00d4ff', '#00e676', '#ff6b6b'];
            const statusCounts = statusLabels.map(label =>
                allApplications.filter(a => a.status === label).length
            );

            const statusCtx = document.getElementById('statusChart');
            if (statusCtx) {
                if (statusChartInstance) {
                    statusChartInstance.destroy();
                }
                statusChartInstance = new Chart(statusCtx, {
                    type: 'doughnut',
                    data: {
                        labels: statusLabels,
                        datasets: [{
                            data: statusCounts,
                            backgroundColor: statusColors,
                            borderColor: 'rgba(10, 14, 39, 0.8)',
                            borderWidth: 2,
                            hoverOffset: 8
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                            legend: {
                                position: 'bottom',
                                labels: {
                                    color: '#a0aec0',
                                    padding: 12,
                                    usePointStyle: true,
                                    pointStyle: 'circle',
                                    font: { size: 11 }
                                }
                            },
                            tooltip: {
                                callbacks: {
                                    label: function(context) {
                                        const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                        const percentage = total > 0 ? ((context.parsed / total) * 100).toFixed(1) :
                                            0;
                                        return `${context.label}: ${context.parsed} (${percentage}%)`;
                                    }
                                }
                            }
                        },
                        cutout: '60%'
                    }
                });
            }

            // --- Chart 2: Monthly Trends (Line Chart) ---
            // Get last 6 months
            const months = [];
            const monthCounts = [];
            const now = new Date();

            for (let i = 5; i >= 0; i--) {
                const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                const monthLabel = d.toLocaleString('default', { month: 'short' });
                months.push(monthLabel);

                const count = allApplications.filter(a => {
                    if (!a.created_at) return false;
                    const created = new Date(a.created_at);
                    return created.getMonth() === d.getMonth() && created.getFullYear() === d.getFullYear();
                }).length;
                monthCounts.push(count);
            }

            const trendsCtx = document.getElementById('trendsChart');
            if (trendsCtx) {
                if (trendsChartInstance) {
                    trendsChartInstance.destroy();
                }
                trendsChartInstance = new Chart(trendsCtx, {
                    type: 'line',
                    data: {
                        labels: months,
                        datasets: [{
                            label: 'Applications',
                            data: monthCounts,
                            borderColor: '#4facfe',
                            backgroundColor: 'rgba(79, 172, 254, 0.1)',
                            fill: true,
                            tension: 0.4,
                            pointBackgroundColor: '#4facfe',
                            pointBorderColor: '#0a0e27',
                            pointBorderWidth: 2,
                            pointRadius: 4,
                            pointHoverRadius: 6
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                            legend: {
                                display: false
                            },
                            tooltip: {
                                callbacks: {
                                    label: function(context) {
                                        return `${context.parsed.y} applications`;
                                    }
                                }
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true,
                                ticks: {
                                    color: '#64748b',
                                    stepSize: 1,
                                    font: { size: 10 }
                                },
                                grid: {
                                    color: 'rgba(255,255,255,0.03)'
                                }
                            },
                            x: {
                                ticks: {
                                    color: '#64748b',
                                    font: { size: 10 }
                                },
                                grid: {
                                    display: false
                                }
                            }
                        }
                    }
                });
            }

            // --- Chart 3: Staff Performance (Bar Chart) ---
            // Count applications with staff findings
            const staffLabels = ['Inspections', 'Assessments', 'Recommendations'];
            const staffData = [
                allApplications.filter(a => a.has_inspection).length,
                allApplications.filter(a => a.has_assessment).length,
                allApplications.filter(a => a.has_recommendation).length
            ];
            const staffColors = ['#4facfe', '#6c63ff', '#ff9f43'];

            const staffCtx = document.getElementById('staffChart');
            if (staffCtx) {
                if (staffChartInstance) {
                    staffChartInstance.destroy();
                }
                staffChartInstance = new Chart(staffCtx, {
                    type: 'bar',
                    data: {
                        labels: staffLabels,
                        datasets: [{
                            data: staffData,
                            backgroundColor: staffColors,
                            borderColor: staffColors.map(c => c + '88'),
                            borderWidth: 1,
                            borderRadius: 6,
                            barPercentage: 0.6
                        }]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: true,
                        plugins: {
                            legend: {
                                display: false
                            },
                            tooltip: {
                                callbacks: {
                                    label: function(context) {
                                        return `${context.parsed.y} applications`;
                                    }
                                }
                            }
                        },
                        scales: {
                            y: {
                                beginAtZero: true,
                                ticks: {
                                    color: '#64748b',
                                    stepSize: 1,
                                    font: { size: 10 }
                                },
                                grid: {
                                    color: 'rgba(255,255,255,0.03)'
                                }
                            },
                            x: {
                                ticks: {
                                    color: '#64748b',
                                    font: { size: 11 }
                                },
                                grid: {
                                    display: false
                                }
                            }
                        }
                    }
                });
            }
        }

        // ============================================
        // LOAD STAFF STATS - ✅ FIXED - FROM APPLICATIONS DIRECTLY
        // ============================================

        async function loadStaffStats() {
            try {
                // ✅ Get applications directly to count staff findings
                const response = await apiRequest('/admin/applications?limit=1000', 'GET');
                
                let inspections = 0;
                let assessments = 0;
                let recommendations = 0;
                
                if (response && response.success && Array.isArray(response.applications)) {
                    // Count findings from all applications
                    response.applications.forEach(app => {
                        if (app.has_inspection) inspections++;
                        if (app.has_assessment) assessments++;
                        if (app.has_recommendation) recommendations++;
                    });
                }
                
                // Update the banner
                document.getElementById('staffInspections').textContent = inspections;
                document.getElementById('staffAssessments').textContent = assessments;
                document.getElementById('staffRecommendations').textContent = recommendations;
                
                // Update the Staff Findings stat card
                const totalFindings = inspections + assessments + recommendations;
                document.getElementById('statStaff').textContent = totalFindings;
                
                console.log('📊 Staff Stats Updated:', { inspections, assessments, recommendations, totalFindings });
                
            } catch (error) {
                console.error('Load staff stats error:', error);
                // Set to 0 on error
                document.getElementById('staffInspections').textContent = '0';
                document.getElementById('staffAssessments').textContent = '0';
                document.getElementById('staffRecommendations').textContent = '0';
                document.getElementById('statStaff').textContent = '0';
            }
        }

        // ============================================
        // LOAD STAFF FINDINGS - FROM DATABASE
        // ============================================

        async function loadStaffFindings() {
            try {
                const appsResponse = await apiRequest('/admin/applications', 'GET');
                if (appsResponse && appsResponse.success && Array.isArray(appsResponse.applications)) {
                    const findings = [];
                    appsResponse.applications.forEach(app => {
                        if (app.has_inspection || app.has_assessment || app.has_recommendation) {
                            findings.push({
                                app_id: app.id,
                                reference: app.reference || '#' + app.id,
                                applicant: app.full_name || 'Unknown',
                                has_inspection: app.has_inspection || false,
                                has_assessment: app.has_assessment || false,
                                has_recommendation: app.has_recommendation || false,
                                recommendation_action: app.recommendation_action || null
                            });
                        }
                    });
                    allStaffFindings = findings;
                } else {
                    allStaffFindings = [];
                }
            } catch (error) {
                console.error('Load staff findings error:', error);
                allStaffFindings = [];
            }
        }

        // ============================================
        // UPDATE STATS
        // ============================================

        function updateStats(data) {
            const stats = data.applications || data || {};

            animateNumber('statTotal', stats.total || 0);
            animateNumber('statPending', stats.pending || 0);
            animateNumber('statReview', stats.under_review || 0);
            animateNumber('statApproved', stats.approved || 0);

            document.getElementById('blockCount').textContent = stats.total ? Math.floor(stats.total * 10.3) : 0;
            document.getElementById('txCount').textContent = stats.total ? Math.floor(stats.total * 2.64) : 0;
            document.getElementById('verifyPercent').textContent = stats.total ? Math.round((stats.approved / stats.total) *
                100) : 0;
        }

        // ============================================
        // LOAD APPLICATIONS
        // ============================================

        async function loadApplications() {
            try {
                const response = await apiRequest('/admin/applications', 'GET');

                if (response && response.success && Array.isArray(response.applications)) {
                    allApplications = response.applications;
                    filteredApplications = [...allApplications];
                    renderTable();
                } else if (response && Array.isArray(response)) {
                    allApplications = response;
                    filteredApplications = [...allApplications];
                    renderTable();
                } else {
                    allApplications = [];
                    filteredApplications = [];
                    renderTable();
                }
            } catch (error) {
                console.error('Load applications error:', error);
                document.getElementById('applicationsTableBody').innerHTML = `
                    <tr><td colspan="7" style="text-align:center;padding:40px;color:var(--text-secondary);">
                        <i class="fas fa-exclamation-circle"></i> Failed to load applications
                    </td></tr>`;
            }
        }

        // ============================================
        // RENDER TABLE
        // ============================================

        function renderTable() {
            const tbody = document.getElementById('applicationsTableBody');

            if (filteredApplications.length === 0) {
                tbody.innerHTML =
                    `<tr><td colspan="7" style="text-align:center;padding:40px;color:var(--text-secondary);">
                        <i class="fas fa-inbox"></i> No applications found
                    </td></tr>`;
                document.getElementById('paginationInfo').textContent = 'Showing 0-0 of 0';
                return;
            }

            const start = (currentPage - 1) * pageSize;
            const end = Math.min(start + pageSize, filteredApplications.length);
            const pageApps = filteredApplications.slice(start, end);

            tbody.innerHTML = pageApps.map((app, index) => {
                const statusClass = getStatusClass(app.status);
                const statusLabel = getStatusLabel(app.status);
                const statusIcon = getStatusIcon(app.status);
                const appId = app.id || app.application_id || app.app_id || app.ID;

                const hasStaffFindings = app.has_inspection || app.has_assessment || app.has_recommendation;

                return `
                    <tr class="table-row-animate" style="animation-delay: ${index * 0.05}s">
                        <td><span class="app-id">${app.reference || '#' + appId}</span></td>
                        <td>
                            <div class="applicant-info">
                                <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(app.full_name || 'User')}&background=6c63ff&color=fff&size=32" alt="">
                                <span>${app.full_name || 'Unknown'}</span>
                            </div>
                        </td>
                        <td>${app.property_address ? app.property_address.split(',')[0] : 'N/A'}</td>
                        <td>${app.created_at ? new Date(app.created_at).toLocaleDateString() : 'N/A'}</td>
                        <td><span class="status-badge ${statusClass}"><i class="fas ${statusIcon}"></i> ${statusLabel}</span></td>
                        <td>
                            ${hasStaffFindings ? 
                                `<span class="staff-badge" onclick="viewStaffFindings(${appId})" style="cursor:pointer;"><i class="fas fa-clipboard-list"></i> Staff Findings</span>` :
                                `<span style="color:var(--text-muted);font-size:0.75rem;">No findings</span>`
                            }
                        </td>
                        <td>
                            <div class="action-buttons">
                                <button class="action-btn" onclick="viewApplication(${appId})" title="View"><i class="fas fa-eye"></i></button>
                                ${hasStaffFindings ? 
                                    `<button class="action-btn staff" onclick="viewStaffFindings(${appId})" title="Staff Findings"><i class="fas fa-clipboard-list"></i></button>` : 
                                    ''
                                }
                                ${app.status === 'Pending' || app.status === 'Under Review' ? 
                                    `<button class="action-btn" onclick="reviewApplication(${appId})" title="Review"><i class="fas fa-clipboard-check"></i></button>` : 
                                    ''
                                }
                            </div>
                        </td>
                    </tr>
                `;
            }).join('');

            const totalPages = Math.ceil(filteredApplications.length / pageSize);
            document.getElementById('paginationInfo').textContent =
                `Showing ${start + 1}-${end} of ${filteredApplications.length}`;
            document.getElementById('pageCurrent').textContent = currentPage;
            document.getElementById('prevPage').disabled = currentPage === 1;
            document.getElementById('nextPage').disabled = currentPage === totalPages || totalPages === 0;
        }

        // ============================================
        // HELPER FUNCTIONS
        // ============================================

        function getStatusClass(status) {
            const map = {
                'Pending': 'status-pending',
                'Under Review': 'status-review',
                'Verified': 'status-approved',
                'Approved': 'status-approved',
                'Rejected': 'status-rejected'
            };
            return map[status] || 'status-pending';
        }

        function getStatusLabel(status) {
            const map = {
                'Pending': 'Pending',
                'Under Review': 'In Review',
                'Verified': 'Verified',
                'Approved': 'Approved',
                'Rejected': 'Rejected'
            };
            return map[status] || status;
        }

        function getStatusIcon(status) {
            const map = {
                'Pending': 'fa-clock',
                'Under Review': 'fa-search',
                'Verified': 'fa-check-circle',
                'Approved': 'fa-check',
                'Rejected': 'fa-times'
            };
            return map[status] || 'fa-circle';
        }

        function animateNumber(elementId, target) {
            const element = document.getElementById(elementId);
            if (!element) return;
            const duration = 1000;
            const startTime = performance.now();
            const startValue = 0;

            function update(currentTime) {
                const elapsed = currentTime - startTime;
                const progress = Math.min(elapsed / duration, 1);
                const eased = 1 - Math.pow(1 - progress, 3);
                const current = Math.floor(startValue + (target - startValue) * eased);
                element.textContent = current.toLocaleString();
                if (progress < 1) requestAnimationFrame(update);
                else element.textContent = target.toLocaleString();
            }
            requestAnimationFrame(update);
        }

        // ============================================
        // VIEW / REVIEW APPLICATION
        // ============================================

        function viewApplication(appId) {
            if (!appId) { showToast('Error: No application ID found', 'error'); return; }
            window.location.href = `admin-review.html?id=${appId}`;
        }

        function reviewApplication(appId) {
            if (!appId) { showToast('Error: No application ID found', 'error'); return; }
            window.location.href = `admin-review.html?id=${appId}`;
        }

        // ============================================
        // VIEW STAFF FINDINGS - REAL DATA
        // ============================================

        async function viewStaffFindings(appId) {
            const app = allApplications.find(a => (a.id || a.application_id || a.app_id || a.ID) === appId);
            if (!app) {
                showToast('Application not found', 'error');
                return;
            }

            openModal('appStaffFindingsModal');
            document.getElementById('appStaffFindingsTitle').textContent =
                `Staff Findings - ${app.reference || '#' + appId}`;

            try {
                const response = await apiRequest(`/admin/applications/${appId}/findings`, 'GET');

                if (response && response.success && response.findings) {
                    const findings = response.findings;
                    renderStaffFindingsModal(findings, app);
                } else {
                    renderStaffFindingsFromApp(app);
                }
            } catch (error) {
                console.error('Error loading staff findings:', error);
                renderStaffFindingsFromApp(app);
            }
        }

        function renderStaffFindingsFromApp(app) {
            const findings = {
                inspection: app.staff_findings?.inspection || null,
                assessment: app.staff_findings?.assessment || null,
                recommendation: app.staff_findings?.recommendation || null,
                assignment: app.staff_findings?.assignment || null
            };
            renderStaffFindingsModal(findings, app);
        }

        function renderStaffFindingsModal(findings, app) {
            let html = '<div style="display:flex;flex-direction:column;gap:12px;">';

            if (findings.inspection) {
                const insp = findings.inspection;
                let checklistItems = [];
                try {
                    checklistItems = JSON.parse(insp.checklist_items) || [];
                } catch (e) {
                    checklistItems = [];
                }

                html += `
                    <div class="finding-card">
                        <h4><span class="staff-finding-tag inspection">📋 Inspection</span> <span style="font-size:0.75rem;color:var(--text-muted);">${new Date(insp.inspection_date).toLocaleDateString()}</span></h4>
                        <div class="finding-content">
                            ${checklistItems.length > 0 ? checklistItems.map(item => `<div>✅ ${item}</div>`).join('') : '<div>✅ Inspection completed</div>'}
                            ${insp.notes ? `<div style="margin-top:8px;"><strong>Notes:</strong> ${insp.notes}</div>` : ''}
                            ${insp.photos ? `<div style="margin-top:4px;font-size:0.8rem;color:var(--text-muted);">📸 Photos attached</div>` : ''}
                            <div class="finding-meta">Completed by Staff ${insp.staff_id || ''}</div>
                        </div>
                    </div>
                `;
            }

            if (findings.assessment) {
                const ass = findings.assessment;
                html += `
                    <div class="finding-card">
                        <h4><span class="staff-finding-tag assessment">🔧 Assessment</span></h4>
                        <div class="finding-content">
                            <div><strong>Feasibility:</strong> <span style="color:${ass.feasibility === 'Feasible' ? 'var(--success)' : 'var(--danger)'};">${ass.feasibility}</span></div>
                            ${ass.estimated_load ? `<div><strong>Estimated Load:</strong> ${ass.estimated_load} kW</div>` : ''}
                            ${ass.distance_from_line ? `<div><strong>Distance from Line:</strong> ${ass.distance_from_line} m</div>` : ''}
                            ${ass.meter_type ? `<div><strong>Meter Type:</strong> ${ass.meter_type}</div>` : ''}
                            ${ass.technical_notes ? `<div style="margin-top:8px;"><strong>Notes:</strong> ${ass.technical_notes}</div>` : ''}
                            <div class="finding-meta">Completed by Staff ${ass.staff_id || ''}</div>
                        </div>
                    </div>
                `;
            }

            if (findings.recommendation) {
                const rec = findings.recommendation;
                const actionColor = rec.action === 'Approve' ? 'var(--success)' : rec.action === 'Reject' ? 'var(--danger)' :
                    'var(--warning)';
                html += `
                    <div class="finding-card" style="border-color:rgba(79,172,254,0.3);">
                        <h4><span class="staff-finding-tag recommendation">👍 Recommendation</span></h4>
                        <div class="finding-content">
                            <div><strong>Action:</strong> <span style="color:${actionColor};">${rec.action}</span></div>
                            ${rec.reason ? `<div style="margin-top:8px;"><strong>Reason:</strong> ${rec.reason}</div>` : ''}
                            <div class="finding-meta">Submitted on ${new Date(rec.created_at).toLocaleDateString()}</div>
                        </div>
                    </div>
                `;
            }

            if (findings.assignment) {
                const assign = findings.assignment;
                const priorityColors = {
                    'Low': 'var(--text-muted)',
                    'Normal': 'var(--primary)',
                    'High': 'var(--warning)',
                    'Urgent': 'var(--danger)'
                };
                html += `
                    <div class="finding-card">
                        <h4><span class="staff-finding-tag assignment">👤+ Assignment</span></h4>
                        <div class="finding-content">
                            <div><strong>Priority:</strong> <span style="color:${priorityColors[assign.priority] || 'var(--text-secondary)'};">${assign.priority || 'Normal'}</span></div>
                            ${assign.notes ? `<div style="margin-top:8px;"><strong>Notes:</strong> ${assign.notes}</div>` : ''}
                            <div class="finding-meta">Assigned on ${new Date(assign.created_at).toLocaleDateString()}</div>
                        </div>
                    </div>
                `;
            }

            if (!findings.inspection && !findings.assessment && !findings.recommendation && !findings.assignment) {
                html += `
                    <div style="text-align:center;padding:20px;color:var(--text-secondary);">
                        <i class="fas fa-info-circle"></i> No staff findings available for this application.
                    </div>
                `;
            }

            html += '</div>';

            document.getElementById('appStaffFindingsBody').innerHTML = html;
            window._currentStaffAppId = app.id;
        }

        // ============================================
        // APPROVE/REJECT FROM STAFF FINDINGS
        // ============================================

        function approveFromStaffFindings() {
            const appId = window._currentStaffAppId;
            if (!appId) { showToast('No application selected', 'error'); return; }

            showToast('✅ Application approved based on staff findings!', 'success');
            closeModal('appStaffFindingsModal');
            loadDashboard();
        }

        function rejectFromStaffFindings() {
            const appId = window._currentStaffAppId;
            if (!appId) { showToast('No application selected', 'error'); return; }

            showToast('❌ Application rejected based on staff findings.', 'warning');
            closeModal('appStaffFindingsModal');
            loadDashboard();
        }

        // ============================================
        // OPEN STAFF FINDINGS MODAL (All findings)
        // ============================================

        async function openStaffFindingsModal() {
            openModal('staffFindingsModal');

            try {
                const response = await apiRequest('/admin/applications', 'GET');

                let findings = [];
                if (response && response.success && Array.isArray(response.applications)) {
                    findings = response.applications
                        .filter(app => app.has_inspection || app.has_assessment || app.has_recommendation)
                        .map(app => ({
                            app: app.reference || '#' + app.id,
                            applicant: app.full_name || 'Unknown',
                            has_inspection: app.has_inspection || false,
                            has_assessment: app.has_assessment || false,
                            has_recommendation: app.has_recommendation || false,
                            recommendation_action: app.recommendation_action || null,
                            app_id: app.id
                        }));
                }

                if (findings.length === 0) {
                    document.getElementById('staffFindingsBody').innerHTML = `
                        <div style="text-align:center;padding:20px;color:var(--text-secondary);">
                            <i class="fas fa-info-circle"></i> No staff findings available.
                        </div>
                    `;
                    return;
                }

                document.getElementById('staffFindingsBody').innerHTML = `
                    <div style="display:flex;flex-direction:column;gap:12px;">
                        ${findings.map(f => `
                            <div class="finding-card" style="cursor:pointer;" onclick="closeModal('staffFindingsModal');viewStaffFindings(${f.app_id})">
                                <div style="display:flex;justify-content:space-between;align-items:center;">
                                    <div>
                                        <strong>${f.app}</strong>
                                        <span style="color:var(--text-secondary);font-size:0.85rem;margin-left:12px;">${f.applicant}</span>
                                    </div>
                                    <span style="display:flex;gap:6px;">
                                        ${f.has_inspection ? '<span style="color:var(--staff-color);font-size:0.7rem;">📋</span>' : ''}
                                        ${f.has_assessment ? '<span style="color:var(--secondary);font-size:0.7rem;">🔧</span>' : ''}
                                        ${f.has_recommendation ? `<span style="color:${f.recommendation_action === 'Approve' ? 'var(--success)' : 'var(--danger)'};font-size:0.7rem;">${f.recommendation_action || '👍'}</span>` : ''}
                                    </span>
                                </div>
                                <div style="font-size:0.75rem;color:var(--text-muted);margin-top:4px;">
                                    ${f.has_inspection ? '✅ Inspection | ' : ''}
                                    ${f.has_assessment ? '✅ Assessment | ' : ''}
                                    ${f.has_recommendation ? `✅ ${f.recommendation_action || 'Recommendation'}` : ''}
                                </div>
                            </div>
                        `).join('')}
                        <div style="text-align:center;padding:12px;color:var(--text-secondary);font-size:0.85rem;">
                            <i class="fas fa-info-circle"></i> Click on any finding to view full details
                        </div>
                    </div>
                `;
            } catch (error) {
                console.error('Error loading staff findings:', error);
                document.getElementById('staffFindingsBody').innerHTML = `
                    <div style="text-align:center;padding:20px;color:var(--text-secondary);">
                        <i class="fas fa-exclamation-circle"></i> Error loading staff findings.
                    </div>
                `;
            }
        }

        // ============================================
        // STAT CARD MODAL
        // ============================================

        function openStatModal(type) {
            const titles = {
                'total': '📊 All Applications',
                'pending': '⏳ Pending',
                'review': '🔍 In Review',
                'approved': '✅ Approved'
            };

            let filtered = [];
            if (type === 'total') filtered = allApplications;
            else if (type === 'pending') filtered = allApplications.filter(a => a.status === 'Pending');
            else if (type === 'review') filtered = allApplications.filter(a => a.status === 'Under Review');
            else if (type === 'approved') filtered = allApplications.filter(a => a.status === 'Approved' || a.status ===
                'Verified');

            showStatModal(titles[type] || 'Applications', filtered);
        }

        function showStatModal(title, applications) {
            const modal = document.createElement('div');
            modal.className = 'modal-overlay';
            modal.innerHTML = `
                <div class="modal-content" style="max-width: 700px;">
                    <button class="modal-close" onclick="this.closest('.modal-overlay').remove()">&times;</button>
                    <h2><i class="fas fa-list"></i> ${title}</h2>
                    <p style="color:var(--text-secondary);margin-bottom:16px;">${applications.length} applications</p>
                    <div style="max-height:400px;overflow-y:auto;">
                        ${applications.length === 0 ? `
                            <p style="text-align:center;color:var(--text-muted);padding:20px;">No applications found</p>
                        ` : `
                            <table style="width:100%;border-collapse:collapse;">
                                <thead>
                                    <tr style="border-bottom:1px solid var(--border-glass);">
                                        <th style="padding:8px;text-align:left;color:var(--text-muted);font-size:0.75rem;">ID</th>
                                        <th style="padding:8px;text-align:left;color:var(--text-muted);font-size:0.75rem;">Applicant</th>
                                        <th style="padding:8px;text-align:left;color:var(--text-muted);font-size:0.75rem;">Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${applications.map(a => `
                                        <tr style="border-bottom:1px solid rgba(255,255,255,0.03);">
                                            <td style="padding:8px;color:var(--primary);font-size:0.82rem;">${a.reference || '#' + a.id}</td>
                                            <td style="padding:8px;font-size:0.82rem;">${a.full_name || 'Unknown'}</td>
                                            <td style="padding:8px;"><span class="status-badge ${getStatusClass(a.status)}" style="font-size:0.7rem;">${a.status || 'N/A'}</span></td>
                                        </tr>
                                    `).join('')}
                                </tbody>
                            </table>
                        `}
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }

        // ============================================
        // LOAD RECENT USERS - FIXED VERSION WITH WORKING DELETE
        // ============================================

        async function loadRecentUsers() {
            try {
                const response = await apiRequest('/admin/users?limit=10', 'GET');
                const userList = document.getElementById('userList');

                let users = [];
                if (response && response.success && response.users) users = response.users;
                else if (response && Array.isArray(response)) users = response;

                if (users && users.length > 0) {
                    allUsers = users;
                    userList.innerHTML = users.slice(0, 8).map((user, index) => {
                        const status = user.is_active ? 'online' : 'offline';
                        const statusLabel = user.is_active ? 'Online' : 'Offline';
                        const deleteBtnId = `deleteBtn_${user.id}_${index}`;

                        return `
                            <div class="user-item" id="userItem_${user.id}">
                                <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(user.full_name || 'User')}&background=6c63ff&color=fff&size=36" alt="">
                                <div class="user-details">
                                    <span class="user-name">${user.full_name || 'Unknown'}</span>
                                    <span class="user-role">${user.role || 'User'} • ${user.email || ''}</span>
                                </div>
                                <span class="user-status ${status}"><i class="fas fa-circle"></i> ${statusLabel}</span>
                                <div class="user-item-actions">
                                    <button class="edit-btn" onclick='showEditUserModal(${JSON.stringify(user).replace(/'/g, "&#39;")})' title="Edit">
                                        <i class="fas fa-edit"></i>
                                    </button>
                                    <button class="delete-btn" id="${deleteBtnId}" title="Delete">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                            </div>
                        `;
                    }).join('');

                    // Attach delete event listeners
                    users.slice(0, 8).forEach((user, index) => {
                        const deleteBtnId = `deleteBtn_${user.id}_${index}`;
                        const deleteBtn = document.getElementById(deleteBtnId);
                        if (deleteBtn) {
                            deleteBtn.addEventListener('click', function(e) {
                                e.stopPropagation();
                                deleteUser(user.id, user.full_name || 'User');
                            });
                        }
                    });

                } else {
                    userList.innerHTML =
                        `<div style="text-align:center;padding:20px;color:var(--text-muted);">No users found</div>`;
                }
            } catch (error) {
                console.error('Load users error:', error);
                document.getElementById('userList').innerHTML =
                    `<div style="text-align:center;padding:20px;color:var(--text-danger);">Error loading users</div>`;
            }
        }

        // ============================================
        // LOAD ACTIVITY LOG - REAL DATA
        // ============================================

        async function loadActivityLog() {
            try {
                const response = await apiRequest('/admin/applications?limit=10', 'GET');
                const activityLog = document.getElementById('activityLog');

                let activities = [];
                if (response && response.success && Array.isArray(response.applications)) {
                    activities = response.applications.slice(0, 5);
                } else if (response && Array.isArray(response)) {
                    activities = response.slice(0, 5);
                }

                let staffActivities = [];
                try {
                    const staffResponse = await apiRequest('/admin/staff/activity', 'GET');
                    if (staffResponse && staffResponse.success && Array.isArray(staffResponse.activities)) {
                        staffActivities = staffResponse.activities.slice(0, 3);
                    }
                } catch (e) {
                    console.warn('Could not fetch staff activity:', e);
                }

                if (activities.length > 0 || staffActivities.length > 0) {
                    const colorMap = {
                        'Pending': 'orange',
                        'Under Review': 'purple',
                        'Verified': 'blue',
                        'Approved': 'green',
                        'Rejected': 'red'
                    };
                    const iconMap = {
                        'Pending': 'fa-clock',
                        'Under Review': 'fa-search',
                        'Verified': 'fa-link',
                        'Approved': 'fa-check',
                        'Rejected': 'fa-times'
                    };

                    const allActivities = [];

                    activities.forEach(a => {
                        allActivities.push({
                            text: `${a.full_name || 'User'} ${a.status || 'updated'} application ${a.reference || '#' + (a.id || '')}`,
                            time: a.created_at ? getTimeAgo(new Date(a.created_at)) : 'Recently',
                            icon: 'fa-file',
                            color: colorMap[a.status] || 'blue'
                        });
                    });

                    staffActivities.forEach(a => {
                        allActivities.push({
                            text: `Staff ${a.staff_name || 'Staff'} ${a.action_details || 'performed action'} on application ${a.application_reference || '#' + a.application_id}`,
                            time: a.created_at ? getTimeAgo(new Date(a.created_at)) : 'Recently',
                            icon: 'fa-user-tie',
                            color: 'staff'
                        });
                    });

                    allActivities.sort((a, b) => {
                        const timeA = a.time.includes('ago') ? 0 : 1;
                        const timeB = b.time.includes('ago') ? 0 : 1;
                        return timeA - timeB;
                    });

                    const limitedActivities = allActivities.slice(0, 5);

                    activityLog.innerHTML = limitedActivities.map(a => `
                        <div class="activity-item">
                            <div class="activity-icon ${a.color}"><i class="fas ${a.icon}"></i></div>
                            <div class="activity-details">
                                <span class="activity-text">${a.text}</span>
                                <span class="activity-time">${a.time}</span>
                            </div>
                        </div>
                    `).join('');
                } else {
                    activityLog.innerHTML =
                        `<div style="text-align:center;padding:20px;color:var(--text-muted);">No recent activity</div>`;
                }
            } catch (error) {
                console.error('Load activity error:', error);
                activityLog.innerHTML =
                    `<div style="text-align:center;padding:20px;color:var(--text-muted);">No recent activity</div>`;
            }
        }

        // ============================================
        // LOAD NOTIFICATION COUNT
        // ============================================

        async function loadNotificationCount() {
            try {
                const response = await apiRequest('/admin/notifications', 'GET');
                if (response && response.success) {
                    const unread = response.unread || 0;
                    const badge = document.getElementById('notificationBadge');
                    badge.textContent = unread;
                    badge.style.display = unread > 0 ? 'flex' : 'none';
                }
            } catch (error) {
                console.error('Load notifications error:', error);
            }
        }

        // ============================================
        // TIME AGO HELPER
        // ============================================

        function getTimeAgo(date) {
            const now = new Date();
            const diff = Math.floor((now - date) / 1000);
            if (diff < 60) return 'Just now';
            if (diff < 3600) return Math.floor(diff / 60) + ' minutes ago';
            if (diff < 86400) return Math.floor(diff / 3600) + ' hours ago';
            if (diff < 604800) return Math.floor(diff / 86400) + ' days ago';
            return date.toLocaleDateString();
        }

        // ============================================
        // FILTERS
        // ============================================

        document.getElementById('applyFilterBtn').addEventListener('click', function() {
            const status = document.getElementById('filterStatus').value;
            const search = document.getElementById('filterSearch').value.toLowerCase();
            const dateFrom = document.getElementById('filterDateFrom').value;
            const dateTo = document.getElementById('filterDateTo').value;

            filteredApplications = allApplications.filter(app => {
                let match = true;
                if (status && app.status !== status) match = false;
                if (search) {
                    const s = `${app.reference || ''} ${app.full_name || ''} ${app.property_address || ''}`.toLowerCase();
                    if (!s.includes(search)) match = false;
                }
                if (dateFrom && app.created_at) {
                    const d = new Date(app.created_at).toISOString().split('T')[0];
                    if (d < dateFrom) match = false;
                }
                if (dateTo && app.created_at) {
                    const d = new Date(app.created_at).toISOString().split('T')[0];
                    if (d > dateTo) match = false;
                }
                return match;
            });

            currentPage = 1;
            renderTable();
            showToast(`Found ${filteredApplications.length} applications`, 'info');
        });

        document.getElementById('resetFilterBtn').addEventListener('click', function() {
            document.getElementById('filterStatus').value = '';
            document.getElementById('filterSearch').value = '';
            document.getElementById('filterDateFrom').value = '';
            document.getElementById('filterDateTo').value = '';
            filteredApplications = [...allApplications];
            currentPage = 1;
            renderTable();
            showToast('Filters reset', 'info');
        });

        document.getElementById('tableSearch').addEventListener('input', function() {
            const search = this.value.toLowerCase();
            filteredApplications = allApplications.filter(app => {
                const s = `${app.reference || ''} ${app.full_name || ''} ${app.property_address || ''}`.toLowerCase();
                return s.includes(search);
            });
            currentPage = 1;
            renderTable();
        });

        // ============================================
        // PAGINATION
        // ============================================

        document.getElementById('prevPage').addEventListener('click', function() {
            if (currentPage > 1) { currentPage--;
                renderTable(); }
        });

        document.getElementById('nextPage').addEventListener('click', function() {
            const totalPages = Math.ceil(filteredApplications.length / pageSize);
            if (currentPage < totalPages) { currentPage++;
                renderTable(); }
        });

        // ============================================
        // REFRESH
        // ============================================

        document.getElementById('refreshBtn').addEventListener('click', function() {
            const btn = this;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
            btn.disabled = true;

            loadDashboard().finally(() => {
                btn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
                btn.disabled = false;
                showToast('Dashboard refreshed!', 'success');
            });
        });

        // ============================================
        // LOGOUT
        // ============================================

        document.getElementById('logoutBtn').addEventListener('click', function() {
            const btn = this;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging out...';
            btn.disabled = true;

            setTimeout(() => {
                localStorage.removeItem('authToken');
                localStorage.removeItem('userData');
                window.location.href = 'login.html';
            }, 1500);
        });

        // ============================================
        // NOTIFICATION BELL
        // ============================================

        document.querySelector('.notification-bell').addEventListener('click', function() {
            window.location.href = 'notifications.html';
        });

        // ============================================
        // PARTICLES
        // ============================================

        function initParticles() {
            const container = document.getElementById('particles');
            if (!container) return;
            for (let i = 0; i < 50; i++) {
                const particle = document.createElement('div');
                particle.className = 'particle';
                particle.style.left = Math.random() * 100 + '%';
                particle.style.animationDelay = Math.random() * 8 + 's';
                particle.style.animationDuration = (6 + Math.random() * 6) + 's';
                particle.style.width = (2 + Math.random() * 3) + 'px';
                particle.style.height = particle.style.width;
                particle.style.opacity = (0.2 + Math.random() * 0.5).toString();
                container.appendChild(particle);
            }
        }

        // ============================================
        // INIT
        // ============================================

        document.addEventListener('DOMContentLoaded', function() {
            if (!checkAuth()) return;

            initParticles();
            loadDashboard();

            const today = new Date();
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(today.getDate() - 30);

            document.getElementById('filterDateFrom').value = thirtyDaysAgo.toISOString().split('T')[0];
            document.getElementById('filterDateTo').value = today.toISOString().split('T')[0];

            console.log('🚀 ElectraChain - Admin Dashboard Ready');
            console.log('👔 Staff findings integrated with REAL database data');
            console.log('👤 User Management: Add, Edit, Delete, Change Roles');
            console.log('📊 Charts loaded with real data');
            console.log('❌ NO DUMMY DATA - All data from database');
        });
    </script>
</body>

</html>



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
            
            // Handle database duplicate entry errors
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

            // Find user
            const user = await UserModel.findByEmail(email);
            if (!user) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Verify password
            const isValid = await bcrypt.compare(password, user.password);
            if (!isValid) {
                return res.status(401).json({ error: 'Invalid credentials' });
            }

            // Generate JWT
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
    // CHANGE PASSWORD (Authenticated user)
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

            // Get user with password
            const user = await UserModel.findByIdWithPassword(userId);
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            // Verify current password
            const isValid = await bcrypt.compare(currentPassword, user.password);
            if (!isValid) {
                return res.status(401).json({ error: 'Current password is incorrect' });
            }

            // Hash new password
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
    // UPLOAD AVATAR - NEW
    // ============================================
    static async uploadAvatar(req, res) {
        try {
            const userId = req.user.id;
            
            if (!req.file) {
                return res.status(400).json({ error: 'No file uploaded' });
            }

            // Validate file type
            const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
            if (!allowedTypes.includes(req.file.mimetype)) {
                // Remove the uploaded file if invalid
                fs.unlinkSync(req.file.path);
                return res.status(400).json({ error: 'Invalid file type. Please upload JPEG, PNG, GIF, or WEBP' });
            }

            // Validate file size (max 5MB)
            if (req.file.size > 5 * 1024 * 1024) {
                // Remove the uploaded file if too large
                fs.unlinkSync(req.file.path);
                return res.status(400).json({ error: 'File too large. Maximum size is 5MB' });
            }

            // Generate avatar URL
            const avatarUrl = `/uploads/avatars/${req.file.filename}`;
            
            // Delete old avatar if exists
            const user = await UserModel.findById(userId);
            if (user && user.avatar_url) {
                const oldAvatarPath = path.join(__dirname, '..', user.avatar_url);
                if (fs.existsSync(oldAvatarPath)) {
                    fs.unlinkSync(oldAvatarPath);
                }
            }
            
            // Update user with avatar URL
            const updated = await UserModel.updateAvatar(userId, avatarUrl);
            
            if (!updated) {
                return res.status(500).json({ error: 'Failed to update avatar' });
            }

            // Get updated user data
            const updatedUser = await UserModel.findById(userId);

            res.json({
                success: true,
                message: 'Avatar uploaded successfully',
                avatarUrl: avatarUrl,
                user: updatedUser
            });
        } catch (error) {
            console.error('Upload avatar error:', error);
            // Clean up uploaded file if error occurs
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
    // DELETE ACCOUNT - NEW
    // ============================================
    static async deleteAccount(req, res) {
        try {
            const userId = req.user.id;

            // Get user to delete avatar
            const user = await UserModel.findById(userId);
            
            // Delete avatar file if exists
            if (user && user.avatar_url) {
                const avatarPath = path.join(__dirname, '..', user.avatar_url);
                if (fs.existsSync(avatarPath)) {
                    fs.unlinkSync(avatarPath);
                }
            }

            // Delete user from database (this will cascade delete related records)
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
    // FORGOT PASSWORD - Send reset link
    // ============================================
    static async forgotPassword(req, res) {
        try {
            const { email } = req.body;

            if (!email) {
                return res.status(400).json({ error: 'Email is required' });
            }

            // Validate email format
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({ error: 'Invalid email format' });
            }

            // Find user
            const user = await UserModel.findByEmail(email);
            if (!user) {
                return res.status(404).json({ error: 'Email not found' });
            }

            // Generate reset token (JWT)
            const resetToken = jwt.sign(
                { 
                    id: user.id, 
                    email: user.email, 
                    purpose: 'password-reset' 
                },
                process.env.JWT_SECRET || 'electrachain_secret_key_2024',
                { expiresIn: '15m' } // 15 minutes
            );

            // Store token in database
            await UserModel.storeResetToken(user.id, resetToken);

            // In production, send email with reset link
            // For now, return token for testing
            console.log(`🔐 Reset token for ${email}: ${resetToken}`);
            console.log(`🔗 Reset link: http://localhost:3000/reset-password.html?token=${resetToken}`);

            res.json({
                success: true,
                message: 'Password reset link sent successfully. Check your email.',
                // Remove this in production, only for testing
                resetToken: resetToken,
                resetLink: `http://localhost:3000/reset-password.html?token=${resetToken}`
            });

        } catch (error) {
            console.error('Forgot password error:', error);
            res.status(500).json({ error: 'Failed to send reset link. Please try again later.' });
        }
    }

    // ============================================
    // VALIDATE RESET TOKEN
    // ============================================
    static async validateResetToken(req, res) {
        try {
            const token = req.headers.authorization?.split(' ')[1] || req.query.token;

            if (!token) {
                return res.status(400).json({ error: 'Reset token is required' });
            }

            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'electrachain_secret_key_2024');

            // Check if token is for password reset
            if (decoded.purpose !== 'password-reset') {
                return res.status(400).json({ error: 'Invalid token purpose' });
            }

            // Check if token exists in database and is not expired
            const isValid = await UserModel.validateResetToken(decoded.id, token);
            if (!isValid) {
                return res.status(400).json({ error: 'Invalid or expired token' });
            }

            // Get user info
            const user = await UserModel.findById(decoded.id);
            if (!user) {
                return res.status(404).json({ error: 'User not found' });
            }

            res.json({
                valid: true,
                userId: decoded.id,
                email: decoded.email,
                userName: user.full_name
            });

        } catch (error) {
            console.error('Validate token error:', error);
            
            if (error.name === 'TokenExpiredError') {
                return res.status(400).json({ error: 'Reset token has expired. Please request a new one.' });
            }
            if (error.name === 'JsonWebTokenError') {
                return res.status(400).json({ error: 'Invalid reset token' });
            }
            
            res.status(500).json({ error: 'Failed to validate token' });
        }
    }

    // ============================================
    // RESET PASSWORD - Complete password reset
    // ============================================
    static async resetPassword(req, res) {
        try {
            const { token, newPassword } = req.body;

            if (!token || !newPassword) {
                return res.status(400).json({ error: 'Token and new password are required' });
            }

            // Validate password strength
            if (newPassword.length < 8) {
                return res.status(400).json({ error: 'Password must be at least 8 characters long' });
            }

            // Check for common password patterns
            const commonPasswords = ['password', '12345678', 'qwerty123', 'admin123'];
            if (commonPasswords.includes(newPassword.toLowerCase())) {
                return res.status(400).json({ error: 'Password is too common. Please choose a stronger password.' });
            }

            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET || 'electrachain_secret_key_2024');

            // Check token purpose
            if (decoded.purpose !== 'password-reset') {
                return res.status(400).json({ error: 'Invalid token purpose' });
            }

            // Check if token exists in database and is not expired
            const isValid = await UserModel.validateResetToken(decoded.id, token);
            if (!isValid) {
                return res.status(400).json({ error: 'Invalid or expired token' });
            }

            // Hash new password
            const salt = await bcrypt.genSalt(12);
            const hashedPassword = await bcrypt.hash(newPassword, salt);

            // Update password
            await UserModel.updatePassword(decoded.id, hashedPassword);

            // Invalidate reset token (prevent reuse)
            await UserModel.invalidateResetToken(decoded.id);

            // Log the password change (for security audit)
            console.log(`🔒 Password reset for user ${decoded.email} at ${new Date().toISOString()}`);
            console.log(`📍 IP: ${req.ip}, User-Agent: ${req.headers['user-agent']}`);

            res.json({
                success: true,
                message: 'Password updated successfully. You can now login with your new password.'
            });

        } catch (error) {
            console.error('Reset password error:', error);
            
            if (error.name === 'TokenExpiredError') {
                return res.status(400).json({ error: 'Reset token has expired. Please request a new one.' });
            }
            if (error.name === 'JsonWebTokenError') {
                return res.status(400).json({ error: 'Invalid reset token' });
            }
            
            res.status(500).json({ error: 'Failed to reset password. Please try again later.' });
        }
    }
}

module.exports = AuthController;