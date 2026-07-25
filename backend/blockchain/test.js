// backend/blockchain/test.js

const path = require('path');
const fs = require('fs');
const blockchain = require('./index');

// Test function
async function testBlockchainFunctions() {
    console.log('Testing Blockchain Functions...\n');

    // Test 1: Generate file hash
    console.log('Test 1: Generate file hash');
    const testFilePath = path.join(__dirname, 'test-file.txt');
    fs.writeFileSync(testFilePath, 'Test document content for blockchain verification');
    
    try {
        const hash = await blockchain.generateFileHash(testFilePath);
        console.log('✅ File hash generated:', hash);
        console.log('Hash length:', hash.length);
        console.log();
    } catch (error) {
        console.error('❌ Failed to generate hash:', error.message);
    }

    // Test 2: Store document (simulated)
    console.log('Test 2: Store document on blockchain');
    try {
        const result = await blockchain.storeDocumentOnBlockchain(
            testFilePath,
            'Test Document',
            '12345',
            'user-67890'
        );
        console.log('✅ Document stored successfully');
        console.log('Transaction hash:', result.txHash);
        console.log('Block number:', result.blockNumber);
        console.log('Document hash:', result.documentHash);
        console.log('Document ID:', result.documentId);
        console.log();
    } catch (error) {
        console.error('❌ Failed to store document:', error.message);
    }

    // Test 3: Verify document (simulated)
    console.log('Test 3: Verify document on blockchain');
    try {
        const result = await blockchain.verifyDocumentOnBlockchain(testFilePath);
        console.log('✅ Document verification result:');
        console.log('Verified:', result.verified);
        console.log('Transaction hash:', result.txHash);
        console.log('Document ID:', result.documentId);
        console.log('Timestamp:', result.timestamp);
        console.log();
    } catch (error) {
        console.error('❌ Failed to verify document:', error.message);
    }

    // Test 4: Get document status
    console.log('Test 4: Get document verification status');
    try {
        const result = await blockchain.getDocumentVerificationStatus('1');
        console.log('✅ Document status retrieved:');
        console.log('Document hash:', result.documentHash);
        console.log('Verified:', result.verified);
        console.log('Timestamp:', result.timestamp);
        console.log('Metadata:', result.metadata);
        console.log();
    } catch (error) {
        console.error('❌ Failed to get document status:', error.message);
    }

    // Clean up
    fs.unlinkSync(testFilePath);
    console.log('🧹 Test file cleaned up');
}

// Run tests
if (require.main === module) {
    testBlockchainFunctions()
        .then(() => {
            console.log('\n✅ All tests completed');
            process.exit(0);
        })
        .catch((error) => {
            console.error('\n❌ Tests failed:', error);
            process.exit(1);
        });
}

module.exports = { testBlockchainFunctions };