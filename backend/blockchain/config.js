// backend/blockchain/config.js

const dotenv = require('dotenv');
const path = require('path');

// Load main .env file
dotenv.config({ path: path.join(__dirname, '../../.env') });

// Load blockchain-specific .env file (override if exists)
dotenv.config({ path: path.join(__dirname, '../../blockchain.env') });

module.exports = {
    // Network configuration
    network: process.env.BLOCKCHAIN_NETWORK || process.env.NETWORK || 'development',
    rpcUrl: process.env.BLOCKCHAIN_RPC_URL || process.env.RPC_URL || 'http://localhost:8545',
    chainId: parseInt(process.env.CHAIN_ID || '1337'),
    
    // Wallet configuration
    privateKey: process.env.BLOCKCHAIN_PRIVATE_KEY || process.env.PRIVATE_KEY || '0x' + '0'.repeat(64),
    publicKey: process.env.BLOCKCHAIN_PUBLIC_KEY || process.env.PUBLIC_KEY || '',
    
    // Contract configuration
    contractAddress: process.env.BLOCKCHAIN_CONTRACT_ADDRESS || process.env.CONTRACT_ADDRESS || '',
    contractName: process.env.CONTRACT_NAME || 'DocumentVerification',
    contractVersion: process.env.CONTRACT_VERSION || '1.0.0',
    contractOwner: process.env.CONTRACT_OWNER || process.env.BLOCKCHAIN_PUBLIC_KEY || '',
    
    // Gas settings
    gasLimit: parseInt(process.env.GAS_LIMIT || '3000000'),
    gasPrice: process.env.GAS_PRICE || 'auto',
    maxPriorityFee: parseInt(process.env.MAX_PRIORITY_FEE || '2'),
    maxFeePerGas: parseInt(process.env.MAX_FEE_PER_GAS || '100'),
    
    // IPFS configuration
    ipfs: {
        enabled: process.env.IPFS_ENABLED === 'true' || process.env.BLOCKCHAIN_IPFS_ENABLED === 'true' || false,
        gateway: process.env.IPFS_GATEWAY || 'https://ipfs.io/ipfs/',
        apiUrl: process.env.IPFS_API_URL || 'http://localhost:5001'
    },
    
    // File storage
    maxFileSize: parseInt(process.env.BLOCKCHAIN_MAX_FILE_SIZE || process.env.MAX_FILE_SIZE || '10485760'),
    allowedFileTypes: process.env.ALLOWED_FILE_TYPES ? 
        process.env.ALLOWED_FILE_TYPES.split(',') : 
        [
            'application/pdf',
            'image/jpeg',
            'image/png',
            'image/jpg',
            'application/msword',
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
        ],
    
    // Development settings - FIXED: Changed || true to || false
    simulationMode: process.env.SIMULATION_MODE === 'true' || process.env.MOCK_BLOCKCHAIN_RESPONSES === 'true' || false,
    debugMode: process.env.BLOCKCHAIN_DEBUG === 'true' || process.env.DEBUG_MODE === 'true' || false,
    logLevel: process.env.BLOCKCHAIN_LOG_LEVEL || process.env.LOG_LEVEL || 'info',
    
    // Transaction settings
    confirmationBlocks: parseInt(process.env.CONFIRMATION_BLOCKS || '6'),
    maxRetryAttempts: parseInt(process.env.MAX_RETRY_ATTEMPTS || '3'),
    retryDelayMs: parseInt(process.env.RETRY_DELAY_MS || '5000'),
    timeoutMs: parseInt(process.env.TIMEOUT_MS || '30000'),
    
    // Explorer
    explorerUrl: process.env.EXPLORER_URL || 'https://sepolia.etherscan.io',
    
    // Security
    encryptionKey: process.env.ENCRYPTION_KEY || '',
    saltRounds: parseInt(process.env.SALT_ROUNDS || '10'),
    
    // Performance
    batchSize: parseInt(process.env.BATCH_SIZE || '100'),
    maxConcurrentRequests: parseInt(process.env.MAX_CONCURRENT_REQUESTS || '10'),
    
    // Monitoring
    enableMetrics: process.env.ENABLE_METRICS === 'true' || false,
    metricsPort: parseInt(process.env.METRICS_PORT || '9090'),
    healthCheckEnabled: process.env.HEALTH_CHECK_ENABLED === 'true' || true,
    healthCheckIntervalMs: parseInt(process.env.HEALTH_CHECK_INTERVAL_MS || '60000'),
    
    // Backup
    backupEnabled: process.env.BACKUP_ENABLED === 'true' || false,
    backupIntervalHours: parseInt(process.env.BACKUP_INTERVAL_HOURS || '24'),
    backupRetentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '7'),
    
    // Auto-deploy
    autoDeployContracts: process.env.AUTO_DEPLOY_CONTRACTS === 'true' || false,
    
    // Contract deployment
    deployerAddress: process.env.CONTRACT_DEPLOYER_ADDRESS || '',
    deployerPrivateKey: process.env.CONTRACT_DEPLOYER_PRIVATE_KEY || '',
};

// Validation function
function validateConfig() {
    const config = module.exports;
    const errors = [];
    const warnings = [];

    // Check critical configurations
    if (!config.network) {
        errors.push('NETWORK is not defined');
    }

    if (!config.rpcUrl) {
        errors.push('RPC_URL is not defined');
    }

    if (!config.simulationMode && !config.privateKey) {
        warnings.push('PRIVATE_KEY is not defined - transactions will fail in production');
    }

    if (!config.simulationMode && !config.contractAddress) {
        warnings.push('CONTRACT_ADDRESS is not defined - contract interactions will fail');
    }

    if (config.maxFileSize > 50 * 1024 * 1024) {
        warnings.push('MAX_FILE_SIZE is greater than 50MB - may cause performance issues');
    }

    if (config.ipfs.enabled && !config.ipfs.apiUrl) {
        warnings.push('IPFS_ENABLED is true but IPFS_API_URL is not defined');
    }

    // Log validation results
    if (errors.length > 0) {
        console.error('❌ Blockchain Configuration Errors:');
        errors.forEach(err => console.error(`  - ${err}`));
        throw new Error('Invalid blockchain configuration');
    }

    if (warnings.length > 0) {
        console.warn('⚠️ Blockchain Configuration Warnings:');
        warnings.forEach(warn => console.warn(`  - ${warn}`));
    }

    console.log('✅ Blockchain configuration validated successfully');
    console.log(`📡 Network: ${config.network}`);
    console.log(`🔄 Simulation Mode: ${config.simulationMode}`);
    console.log(`📁 IPFS Enabled: ${config.ipfs.enabled}`);
    console.log(`🔍 Debug Mode: ${config.debugMode}`);
}

// Run validation if not in test environment
if (process.env.NODE_ENV !== 'test') {
    try {
        validateConfig();
    } catch (error) {
        console.error('Failed to validate blockchain config:', error.message);
        if (process.env.NODE_ENV === 'production') {
            process.exit(1);
        }
    }
}

module.exports.validateConfig = validateConfig;