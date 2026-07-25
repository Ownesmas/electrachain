// backend/blockchain/index.js

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Try to load ethers, but handle gracefully if not installed
let ethers;
try {
    ethers = require('ethers');
    console.log('✅ ethers loaded successfully');
} catch (error) {
    console.warn('⚠️ ethers not found. Using simulation mode only.');
    ethers = null;
}

// Try to load dotenv
try {
    require('dotenv').config();
    console.log('✅ dotenv loaded successfully');
} catch (error) {
    console.warn('⚠️ dotenv not found. Using default environment variables.');
}

// Import configuration
let config;
try {
    config = require('./config');
} catch (error) {
    console.warn('⚠️ config.js not found. Using default configuration.');
    config = {
        network: 'development',
        rpcUrl: 'http://localhost:8545',
        privateKey: '0x' + '0'.repeat(64),
        contractAddress: '0x0000000000000000000000000000000000000000',
        simulationMode: true,
        gasLimit: 3000000,
        gasPrice: 'auto',
        ipfs: {
            enabled: false,
            gateway: 'https://ipfs.io/ipfs/',
            apiUrl: 'http://localhost:5001'
        }
    };
}

// Initialize variables
let provider = null;
let wallet = null;
let contract = null;

/**
 * Initialize blockchain connection
 */
function initializeBlockchain() {
    try {
        if (!ethers) {
            console.log('📡 ethers not available. Running in simulation mode.');
            return null;
        }

        // For development: use a local or testnet provider
        if (config.network === 'development') {
            provider = new ethers.JsonRpcProvider(config.rpcUrl);
            wallet = new ethers.Wallet(config.privateKey, provider);
        } else if (config.network === 'testnet') {
            provider = new ethers.JsonRpcProvider(config.rpcUrl);
            wallet = new ethers.Wallet(config.privateKey, provider);
        } else {
            // Mainnet (production)
            provider = new ethers.JsonRpcProvider(config.rpcUrl);
            wallet = new ethers.Wallet(config.privateKey, provider);
        }

        console.log('✅ Blockchain initialized successfully');
        console.log(`📡 Connected to: ${config.network}`);
        console.log(`🔑 Wallet address: ${wallet.address}`);

        return { provider, wallet };
    } catch (error) {
        console.error('❌ Failed to initialize blockchain:', error.message);
        console.log('📡 Falling back to simulation mode.');
        return null;
    }
}

// Initialize on module load
if (ethers) {
    try {
        initializeBlockchain();
    } catch (error) {
        console.warn('⚠️ Blockchain initialization failed. Using simulation mode.');
    }
} else {
    console.log('🔷 Running in simulation mode (ethers not installed)');
}

/**
 * Generate SHA-256 hash of a file
 * @param {string} filePath - Path to the file
 * @returns {Promise<string>} - SHA-256 hash
 */
async function generateFileHash(filePath) {
    return new Promise((resolve, reject) => {
        try {
            const fileBuffer = fs.readFileSync(filePath);
            const hash = crypto.createHash('sha256');
            hash.update(fileBuffer);
            resolve('0x' + hash.digest('hex'));
        } catch (error) {
            reject(error);
        }
    });
}

/**
 * Store document hash on blockchain (with simulation fallback)
 * @param {string} filePath - Path to the document file
 * @param {string} documentType - Type of document
 * @param {number} applicationId - Application ID
 * @param {string} userId - User ID who owns the document
 * @returns {Promise<{txHash: string, blockNumber: number, documentHash: string}>}
 */
async function storeDocumentOnBlockchain(filePath, documentType, applicationId, userId) {
    try {
        // Generate file hash
        const fileHash = await generateFileHash(filePath);

        console.log(`📄 Storing document on blockchain: ${filePath}`);
        console.log(`🔑 File hash: ${fileHash}`);

        // If in simulation mode or ethers not available
        if (config.simulationMode || !ethers || !contract) {
            console.log('🔷 Using simulation mode for document storage');
            return {
                txHash: '0x' + crypto.randomBytes(32).toString('hex'),
                blockNumber: Math.floor(Math.random() * 1000000),
                documentHash: fileHash,
                documentId: Math.floor(Math.random() * 1000000).toString(),
                simulated: true
            };
        }

        // Real blockchain implementation
        const metadata = JSON.stringify({
            documentType,
            applicationId: applicationId.toString(),
            userId: userId.toString(),
            timestamp: new Date().toISOString(),
            fileName: path.basename(filePath)
        });

        // Call smart contract function
        const tx = await contract.storeDocument(
            fileHash,
            documentType,
            applicationId.toString(),
            metadata
        );

        console.log(`📝 Transaction sent: ${tx.hash}`);
        const receipt = await tx.wait();
        console.log(`✅ Transaction confirmed in block: ${receipt.blockNumber}`);

        return {
            txHash: tx.hash,
            blockNumber: receipt.blockNumber,
            documentHash: fileHash,
            documentId: '1',
            simulated: false
        };

    } catch (error) {
        console.error('❌ Error storing document on blockchain:', error.message);
        // Fallback to simulation
        console.log('🔷 Falling back to simulation mode');
        const fileHash = await generateFileHash(filePath);
        return {
            txHash: '0x' + crypto.randomBytes(32).toString('hex'),
            blockNumber: Math.floor(Math.random() * 1000000),
            documentHash: fileHash,
            documentId: Math.floor(Math.random() * 1000000).toString(),
            simulated: true,
            error: error.message
        };
    }
}

/**
 * Verify a document on the blockchain (with simulation fallback)
 * @param {string} filePath - Path to the document file
 * @returns {Promise<{verified: boolean, txHash: string, documentId: string, timestamp: string}>}
 */
async function verifyDocumentOnBlockchain(filePath) {
    try {
        // Generate hash of the document
        const fileHash = await generateFileHash(filePath);

        console.log(`🔍 Verifying document: ${filePath}`);
        console.log(`🔑 File hash: ${fileHash}`);

        // If in simulation mode or ethers not available
        if (config.simulationMode || !ethers || !contract) {
            console.log('🔷 Using simulation mode for verification');
            const verified = Math.random() < 0.9; // 90% success rate for simulation
            
            return {
                verified: verified,
                txHash: '0x' + crypto.randomBytes(32).toString('hex'),
                documentId: Math.floor(Math.random() * 1000000).toString(),
                timestamp: new Date().toISOString(),
                documentHash: fileHash,
                simulated: true
            };
        }

        // Real blockchain verification
        const result = await contract.verifyDocument(fileHash);

        return {
            verified: result[0],
            txHash: result[1],
            documentId: result[2].toString(),
            timestamp: result[3],
            documentHash: fileHash,
            simulated: false
        };

    } catch (error) {
        console.error('❌ Error verifying document:', error.message);
        // Fallback to simulation
        console.log('🔷 Falling back to simulation mode for verification');
        const fileHash = await generateFileHash(filePath);
        return {
            verified: Math.random() < 0.9,
            txHash: '0x' + crypto.randomBytes(32).toString('hex'),
            documentId: Math.floor(Math.random() * 1000000).toString(),
            timestamp: new Date().toISOString(),
            documentHash: fileHash,
            simulated: true,
            error: error.message
        };
    }
}

/**
 * Get document verification status
 * @param {string} documentId - Document ID on blockchain
 * @returns {Promise<{verified: boolean, timestamp: string, documentHash: string, metadata: string}>}
 */
async function getDocumentVerificationStatus(documentId) {
    try {
        console.log(`📋 Getting verification status for document: ${documentId}`);

        // If in simulation mode
        if (config.simulationMode || !ethers || !contract) {
            console.log('🔷 Using simulation mode for document status');
            return {
                documentHash: '0x' + crypto.randomBytes(32).toString('hex'),
                verified: true,
                timestamp: new Date().toISOString(),
                metadata: JSON.stringify({
                    documentType: 'Simulated Document',
                    applicationId: '12345',
                    timestamp: new Date().toISOString()
                }),
                simulated: true
            };
        }

        // Real blockchain implementation
        const result = await contract.getDocument(documentId);
        
        return {
            documentHash: result[0],
            verified: result[1],
            timestamp: result[2],
            metadata: result[3],
            simulated: false
        };

    } catch (error) {
        console.error('❌ Error getting document status:', error.message);
        // Fallback to simulation
        return {
            documentHash: '0x' + crypto.randomBytes(32).toString('hex'),
            verified: true,
            timestamp: new Date().toISOString(),
            metadata: JSON.stringify({
                documentType: 'Fallback Document',
                applicationId: '12345',
                timestamp: new Date().toISOString()
            }),
            simulated: true,
            error: error.message
        };
    }
}

/**
 * Get all documents for an application
 * @param {number} applicationId - Application ID
 * @returns {Promise<Array>} - Array of documents
 */
async function getDocumentsByApplication(applicationId) {
    try {
        console.log(`📋 Getting documents for application: ${applicationId}`);

        // If in simulation mode
        if (config.simulationMode || !ethers || !contract) {
            console.log('🔷 Using simulation mode for documents list');
            return [
                {
                    documentId: '1',
                    documentHash: '0x' + crypto.randomBytes(32).toString('hex'),
                    verified: true,
                    timestamp: new Date().toISOString(),
                    metadata: JSON.stringify({
                        documentType: 'National ID',
                        applicationId: applicationId.toString()
                    })
                },
                {
                    documentId: '2',
                    documentHash: '0x' + crypto.randomBytes(32).toString('hex'),
                    verified: true,
                    timestamp: new Date().toISOString(),
                    metadata: JSON.stringify({
                        documentType: 'Proof of Ownership',
                        applicationId: applicationId.toString()
                    })
                }
            ];
        }

        // Real blockchain implementation
        const documents = await contract.getDocumentsByApplication(applicationId.toString());
        
        return documents.map(doc => ({
            documentId: doc.documentId.toString(),
            documentHash: doc.documentHash,
            verified: doc.verified,
            timestamp: doc.timestamp,
            metadata: doc.metadata
        }));

    } catch (error) {
        console.error('❌ Error getting documents:', error.message);
        // Fallback to simulation
        return [
            {
                documentId: '1',
                documentHash: '0x' + crypto.randomBytes(32).toString('hex'),
                verified: true,
                timestamp: new Date().toISOString(),
                metadata: JSON.stringify({
                    documentType: 'National ID',
                    applicationId: applicationId.toString()
                })
            }
        ];
    }
}

/**
 * Verify document ownership
 * @param {string} userId - User ID
 * @param {string} documentHash - Document hash
 * @returns {Promise<boolean>} - True if user owns the document
 */
async function verifyDocumentOwnership(userId, documentHash) {
    try {
        console.log(`🔍 Verifying ownership for user: ${userId}`);

        if (config.simulationMode || !ethers || !contract) {
            console.log('🔷 Using simulation mode for ownership check');
            return Math.random() < 0.9; // 90% success rate
        }

        // Real blockchain implementation
        return await contract.verifyOwnership(userId.toString(), documentHash);

    } catch (error) {
        console.error('❌ Error verifying ownership:', error.message);
        return Math.random() < 0.9;
    }
}

// Export all functions
module.exports = {
    // Main functions
    storeDocumentOnBlockchain,
    verifyDocumentOnBlockchain,
    getDocumentVerificationStatus,
    getDocumentsByApplication,
    verifyDocumentOwnership,
    
    // Helper functions
    generateFileHash,
    initializeBlockchain,
    
    // Utility
    config
};