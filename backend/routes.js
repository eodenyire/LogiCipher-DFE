import express from 'express';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import axios from 'axios';
import {
  registerUser,
  loginUser,
  getUserById,
  authenticate
} from './auth.js';
import {
  logOperation,
  getUserHistory,
  getHistoryStats,
  getOperationDetail,
  getFilteredHistory,
  exportHistoryAsCSV
} from './history.js';
import {
  generateShareToken,
  createShareLink,
  validateShareToken,
  recordDownload,
  getUserSharedFiles,
  revokeShareLink,
  getShareDetails,
  getShareStats
} from './sharing.js';
import {
  generateStrongKey,
  recordKeyUsage,
  getUserKeyHistory,
  getKeyStats,
  validateKeyFormat,
  analyzeKeyStrength
} from './keymanagement.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

const PROLOG_ENGINE_URL = process.env.PROLOG_ENGINE_URL || 'http://localhost:8080';

// ============================================================
// AUTH ROUTES
// ============================================================

// POST /api/auth/register
router.post('/auth/register', async (req, res) => {
  try {
    const { email, password, fullName } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const userId = await registerUser(email, password, fullName || '');
    const token = require('jsonwebtoken').sign(
      { userId, email },
      process.env.JWT_SECRET || 'your-secret-key-change-in-production'
    );

    res.status(201).json({
      success: true,
      userId,
      email,
      token
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// POST /api/auth/login
router.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const result = await loginUser(email, password);
    res.status(200).json({
      success: true,
      userId: result.userId,
      email: result.email,
      token: result.token
    });
  } catch (error) {
    res.status(401).json({ error: error.message });
  }
});

// GET /api/auth/me
router.get('/auth/me', authenticate, async (req, res) => {
  try {
    const user = await getUserById(req.user.userId);
    res.status(200).json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        createdAt: user.created_at
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// ENCRYPTION (SENDER) ROUTES
// ============================================================

// POST /api/v1/encrypt
router.post('/v1/encrypt', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const { key } = req.body;
    if (!key || isNaN(key)) {
      return res.status(400).json({ error: 'Valid numeric key is required' });
    }

    const fileContent = req.file.buffer.toString('utf-8');
    
    // Validate file type
    const allowedTypes = ['text/plain', 'application/json', 'text/csv', 'message/rfc822'];
    if (!allowedTypes.includes(req.file.mimetype)) {
      return res.status(400).json({ 
        error: 'File type not supported. Use .txt, .json, .csv, or .eml' 
      });
    }

    const startTime = Date.now();

    // Stream to Prolog engine for encryption
    try {
      const response = await axios.post(`${PROLOG_ENGINE_URL}/api/v1/encrypt`, {
        payload: fileContent,
        key: parseInt(key)
      }, {
        responseType: 'arraybuffer'
      });

      const processingTime = Date.now() - startTime;
      
      // Log the operation
      await logOperation(req.user.userId, 'encrypt', req.file.originalname, req.file.size, key, 'success', null, processingTime);

      // Return encrypted binary with appropriate headers
      res.set('Content-Type', 'application/octet-stream');
      res.set('Content-Disposition', `attachment; filename="payload.dat"`);
      res.send(response.data);

    } catch (prologError) {
      const processingTime = Date.now() - startTime;
      await logOperation(req.user.userId, 'encrypt', req.file.originalname, req.file.size, key, 'failed', prologError.message, processingTime);
      
      console.error('Prolog engine error:', prologError.message);
      res.status(500).json({ 
        error: 'Cryptographic transformation failed',
        details: prologError.message 
      });
    }

  } catch (error) {
    console.error('Encryption error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// DECRYPTION (RECEIVER) ROUTES
// ============================================================

// POST /api/v1/decrypt
router.post('/v1/decrypt', authenticate, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const { key } = req.body;
    if (!key || isNaN(key)) {
      return res.status(400).json({ error: 'Valid numeric key is required' });
    }

    const startTime = Date.now();

    // Stream to Prolog engine for decryption
    try {
      const response = await axios.post(`${PROLOG_ENGINE_URL}/api/v1/decrypt`, {
        payload: req.file.buffer.toString('latin1'), // Binary as latin1 string
        key: parseInt(key)
      });

      const processingTime = Date.now() - startTime;

      // Check for decryption errors
      if (response.data.status === 'error' || response.data.error) {
        await logOperation(req.user.userId, 'decrypt', req.file.originalname, req.file.size, key, 'failed', 'Key mismatch', processingTime);
        
        return res.status(400).json({ 
          error: 'Cryptographic Error: Key Mismatch',
          message: response.data.message || 'Unable to decrypt with provided key'
        });
      }

      const decryptedContent = response.data.payload || response.data.result;
      
      // Log successful decryption
      await logOperation(req.user.userId, 'decrypt', req.file.originalname, req.file.size, key, 'success', null, processingTime);

      // Return plaintext with preview
      res.status(200).json({
        success: true,
        preview: decryptedContent.substring(0, 500), // First 500 chars for preview
        fullContent: decryptedContent,
        fileName: `decrypted_${Date.now()}.txt`
      });

    } catch (prologError) {
      const processingTime = Date.now() - startTime;
      await logOperation(req.user.userId, 'decrypt', req.file.originalname, req.file.size, key, 'failed', prologError.message, processingTime);
      
      console.error('Prolog decryption error:', prologError.message);
      
      // Graceful error handling for key mismatch
      if (prologError.response?.status === 400 || prologError.message.includes('mismatch')) {
        return res.status(400).json({ 
          error: 'Cryptographic Error: Key Mismatch',
          message: 'The provided key does not match the encrypted payload'
        });
      }

      res.status(500).json({ 
        error: 'Cryptographic transformation failed',
        details: prologError.message 
      });
    }

  } catch (error) {
    console.error('Decryption error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// BATCH ENCRYPTION & HISTORY ENDPOINTS
// ============================================================

// POST /api/v1/batch-encrypt
router.post('/v1/batch-encrypt', authenticate, upload.array('files', 10), async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }

    const { key } = req.body;
    if (!key || isNaN(key)) {
      return res.status(400).json({ error: 'Valid numeric key is required' });
    }

    const results = [];
    let failedCount = 0;

    // Process each file
    for (const file of req.files) {
      const startTime = Date.now();
      try {
        const fileContent = file.buffer.toString('utf-8');
        
        const response = await axios.post(`${PROLOG_ENGINE_URL}/api/v1/encrypt`, {
          payload: fileContent,
          key: parseInt(key)
        }, { responseType: 'arraybuffer' });

        const processingTime = Date.now() - startTime;
        
        // Log successful operation
        await logOperation(req.user.userId, 'encrypt', file.originalname, file.size, key, 'success', null, processingTime);
        
        results.push({
          fileName: file.originalname,
          status: 'success',
          processingTime,
          size: file.size
        });
      } catch (err) {
        failedCount++;
        const processingTime = Date.now() - startTime;
        await logOperation(req.user.userId, 'encrypt', file.originalname, file.size, key, 'failed', err.message, processingTime);
        
        results.push({
          fileName: file.originalname,
          status: 'failed',
          error: err.message,
          processingTime
        });
      }
    }

    res.status(200).json({
      success: true,
      totalFiles: req.files.length,
      successful: req.files.length - failedCount,
      failed: failedCount,
      results
    });

  } catch (error) {
    console.error('Batch encryption error:', error);
    res.status(500).json({ error: error.message });
  }
});

// GET /api/v1/history
router.get('/v1/history', authenticate, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    
    const history = await getUserHistory(req.user.userId, limit, offset);
    const stats = await getHistoryStats(req.user.userId);
    
    res.status(200).json({
      success: true,
      history,
      stats,
      pagination: { limit, offset }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/v1/history/:id
router.get('/v1/history/:id', authenticate, async (req, res) => {
  try {
    const operation = await getOperationDetail(req.user.userId, req.params.id);
    
    if (!operation) {
      return res.status(404).json({ error: 'Operation not found' });
    }
    
    res.status(200).json({ success: true, operation });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/v1/history/export/csv
router.get('/v1/history/export/csv', authenticate, async (req, res) => {
  try {
    const csv = await exportHistoryAsCSV(req.user.userId);
    
    res.set('Content-Type', 'text/csv');
    res.set('Content-Disposition', 'attachment; filename="encryption-history.csv"');
    res.send(csv);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// SHARING & COLLABORATION ENDPOINTS
// ============================================================

// POST /api/v1/share - Create share link
router.post('/v1/share', authenticate, async (req, res) => {
  try {
    const { fileName, expiresInHours, maxDownloads } = req.body;
    
    if (!fileName) {
      return res.status(400).json({ error: 'File name is required' });
    }
    
    const share = await createShareLink(
      req.user.userId,
      fileName,
      expiresInHours || 24,
      maxDownloads || -1
    );
    
    const baseUrl = `${req.protocol}://${req.get('host')}`;
    const shareUrl = `${baseUrl}/share/${share.shareToken}`;
    
    res.status(201).json({
      success: true,
      ...share,
      shareUrl
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/v1/shared-files
router.get('/v1/shared-files', authenticate, async (req, res) => {
  try {
    const sharedFiles = await getUserSharedFiles(req.user.userId);
    const stats = await getShareStats(req.user.userId);
    
    res.status(200).json({
      success: true,
      sharedFiles,
      stats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// DELETE /api/v1/share/:shareId - Revoke share link
router.delete('/v1/share/:shareId', authenticate, async (req, res) => {
  try {
    await revokeShareLink(req.user.userId, req.params.shareId);
    
    res.status(200).json({ success: true, message: 'Share link revoked' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// KEY MANAGEMENT ENDPOINTS
// ============================================================

// POST /api/v1/keys/generate
router.post('/v1/keys/generate', authenticate, async (req, res) => {
  try {
    const { length } = req.body;
    const key = generateStrongKey(length || 8);
    const strength = analyzeKeyStrength(key);
    
    res.status(200).json({
      success: true,
      key,
      strength
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST /api/v1/keys/validate
router.post('/v1/keys/validate', authenticate, async (req, res) => {
  try {
    const { key } = req.body;
    
    if (!key) {
      return res.status(400).json({ error: 'Key is required' });
    }
    
    const validation = validateKeyFormat(key);
    const strength = analyzeKeyStrength(key);
    
    res.status(200).json({
      success: true,
      validation,
      strength
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/v1/keys/history
router.get('/v1/keys/history', authenticate, async (req, res) => {
  try {
    const keyHistory = await getUserKeyHistory(req.user.userId);
    const stats = await getKeyStats(req.user.userId);
    
    res.status(200).json({
      success: true,
      keyHistory,
      stats
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============================================================
// HEALTH CHECK
// ============================================================

router.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', service: 'logicipher-gateway' });
});

export default router;
