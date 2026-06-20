import crypto from 'crypto';
import { dbRun, dbGet, dbAll } from './database.js';

// Generate key fingerprint (SHA256 hash of key for identification without storing key)
export const generateKeyFingerprint = (key) => {
  return crypto.createHash('sha256').update(String(key)).digest('hex').substring(0, 16);
};

// Log encryption/decryption operation
export const logOperation = async (userId, operationType, fileName, fileSize, key, status = 'success', errorMessage = null, processingTimeMs = 0) => {
  const keyFingerprint = generateKeyFingerprint(key);
  
  return dbRun(
    `INSERT INTO encryption_history 
     (user_id, operation_type, file_name, file_size, key_fingerprint, status, error_message, processing_time_ms, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`,
    [userId, operationType, fileName, fileSize, keyFingerprint, status, errorMessage, processingTimeMs]
  );
};

// Get history for a user
export const getUserHistory = async (userId, limit = 50, offset = 0) => {
  return dbAll(
    `SELECT * FROM encryption_history 
     WHERE user_id = ?
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`,
    [userId, limit, offset]
  );
};

// Get history stats for dashboard
export const getHistoryStats = async (userId) => {
  const stats = await dbGet(
    `SELECT 
       COUNT(*) as total_operations,
       SUM(CASE WHEN status = 'success' THEN 1 ELSE 0 END) as successful,
       SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
       AVG(processing_time_ms) as avg_processing_time,
       SUM(file_size) as total_bytes_processed,
       COUNT(DISTINCT key_fingerprint) as unique_keys_used
     FROM encryption_history 
     WHERE user_id = ?`,
    [userId]
  );
  
  return stats;
};

// Get specific operation details
export const getOperationDetail = async (userId, operationId) => {
  return dbGet(
    `SELECT * FROM encryption_history 
     WHERE id = ? AND user_id = ?`,
    [operationId, userId]
  );
};

// Delete history entry (admin or user cleanup)
export const deleteHistoryEntry = async (userId, operationId) => {
  return dbRun(
    `DELETE FROM encryption_history 
     WHERE id = ? AND user_id = ?`,
    [operationId, userId]
  );
};

// Get history filtered by date range and status
export const getFilteredHistory = async (userId, filters = {}) => {
  let query = `SELECT * FROM encryption_history WHERE user_id = ?`;
  const params = [userId];
  
  if (filters.status) {
    query += ` AND status = ?`;
    params.push(filters.status);
  }
  
  if (filters.operationType) {
    query += ` AND operation_type = ?`;
    params.push(filters.operationType);
  }
  
  if (filters.startDate) {
    query += ` AND created_at >= ?`;
    params.push(filters.startDate);
  }
  
  if (filters.endDate) {
    query += ` AND created_at <= ?`;
    params.push(filters.endDate);
  }
  
  query += ` ORDER BY created_at DESC`;
  
  if (filters.limit) {
    query += ` LIMIT ?`;
    params.push(filters.limit);
  }
  
  return dbAll(query, params);
};

// Export history as CSV
export const exportHistoryAsCSV = async (userId) => {
  const history = await dbAll(
    `SELECT 
       id, operation_type, file_name, file_size, key_fingerprint, status, processing_time_ms, created_at
     FROM encryption_history 
     WHERE user_id = ?
     ORDER BY created_at DESC`,
    [userId]
  );
  
  // Build CSV header
  let csv = 'ID,Operation,Filename,Size (bytes),Key Fingerprint,Status,Time (ms),Timestamp\n';
  
  // Add rows
  history.forEach(row => {
    csv += `${row.id},"${row.operation_type}","${row.file_name}",${row.file_size},"${row.key_fingerprint}","${row.status}",${row.processing_time_ms},"${row.created_at}"\n`;
  });
  
  return csv;
};
