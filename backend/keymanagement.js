import crypto from 'crypto';
import { dbRun, dbGet, dbAll } from './database.js';

// Generate a strong random key
export const generateStrongKey = (length = 6) => {
  // Generate random digits for numeric key
  return Math.floor(Math.random() * Math.pow(10, length)).toString().padStart(length, '0');
};

// Calculate key entropy (for strength indication)
export const calculateKeyEntropy = (key) => {
  // Simple entropy calculation for numeric keys
  const keyStr = String(key);
  const uniqueChars = new Set(keyStr).size;
  const maxEntropy = 10; // 0-9
  const entropy = (uniqueChars / maxEntropy) * 100;
  
  // Length bonus
  const lengthBonus = Math.min((keyStr.length / 12) * 30, 30);
  
  return Math.min(entropy + lengthBonus, 100);
};

// Get entropy level description
export const getEntropyLevel = (entropy) => {
  if (entropy < 20) return 'very weak';
  if (entropy < 40) return 'weak';
  if (entropy < 60) return 'fair';
  if (entropy < 80) return 'good';
  return 'excellent';
};

// Generate key fingerprint (SHA256 hash)
export const generateKeyFingerprint = (key) => {
  return crypto.createHash('sha256').update(String(key)).digest('hex').substring(0, 16);
};

// Save key to history (for tracking used keys without storing the key itself)
export const recordKeyUsage = async (userId, keyName, key) => {
  const keyFingerprint = generateKeyFingerprint(key);
  
  // Check if key fingerprint already exists
  const existing = await dbGet(
    `SELECT id, usage_count FROM encryption_keys 
     WHERE user_id = ? AND key_fingerprint = ?`,
    [userId, keyFingerprint]
  );
  
  if (existing) {
    // Update usage count and last used time
    await dbRun(
      `UPDATE encryption_keys 
       SET usage_count = usage_count + 1, last_used_at = datetime('now')
       WHERE id = ?`,
      [existing.id]
    );
    return existing.id;
  } else {
    // Create new key record
    const result = await dbRun(
      `INSERT INTO encryption_keys 
       (user_id, key_name, key_fingerprint, created_at, last_used_at, usage_count)
       VALUES (?, ?, ?, datetime('now'), datetime('now'), 1)`,
      [userId, keyName || `Key-${Date.now()}`, keyFingerprint]
    );
    return result.lastID;
  }
};

// Get user's key history
export const getUserKeyHistory = async (userId) => {
  return dbAll(
    `SELECT 
       id, key_name, key_fingerprint, created_at, last_used_at, usage_count
     FROM encryption_keys 
     WHERE user_id = ?
     ORDER BY last_used_at DESC`,
    [userId]
  );
};

// Get key details
export const getKeyDetails = async (userId, keyId) => {
  return dbGet(
    `SELECT * FROM encryption_keys 
     WHERE id = ? AND user_id = ?`,
    [keyId, userId]
  );
};

// Get key statistics
export const getKeyStats = async (userId) => {
  const stats = await dbGet(
    `SELECT 
       COUNT(*) as total_keys,
       AVG(usage_count) as avg_uses,
       MAX(usage_count) as most_used,
       SUM(usage_count) as total_uses
     FROM encryption_keys 
     WHERE user_id = ?`,
    [userId]
  );
  
  return stats;
};

// Validate key format
export const validateKeyFormat = (key) => {
  const keyStr = String(key).trim();
  
  // Check if numeric
  if (!/^\d+$/.test(keyStr)) {
    return { valid: false, error: 'Key must contain only numbers' };
  }
  
  // Check length (at least 3 digits, max 20)
  if (keyStr.length < 3 || keyStr.length > 20) {
    return { valid: false, error: 'Key must be 3-20 digits long' };
  }
  
  // Check for all zeros
  if (parseInt(keyStr) === 0) {
    return { valid: false, error: 'Key cannot be zero' };
  }
  
  return { valid: true };
};

// Validate key strength and provide recommendations
export const analyzeKeyStrength = (key) => {
  const validation = validateKeyFormat(key);
  if (!validation.valid) {
    return { valid: false, error: validation.error, recommendations: [] };
  }
  
  const keyStr = String(key);
  const recommendations = [];
  const entropy = calculateKeyEntropy(key);
  const level = getEntropyLevel(entropy);
  
  if (keyStr.length < 6) {
    recommendations.push('Use at least 6 digits for better security');
  }
  
  if (/^(\d)\1+$/.test(keyStr)) {
    recommendations.push('Avoid repeating digits (e.g., 111111)');
  }
  
  if (/^(0|1|2|3|4|5|6|7|8|9)\1{2,}/.test(keyStr)) {
    recommendations.push('Avoid patterns like 000, 123, etc.');
  }
  
  return {
    valid: true,
    entropy,
    level,
    recommendations,
    suggestions: {
      minLength: 6,
      currentLength: keyStr.length,
      suggestedKey: generateStrongKey(Math.max(8, keyStr.length))
    }
  };
};
