import crypto from 'crypto';
import { dbRun, dbGet, dbAll } from './database.js';

const SHARE_TOKEN_LENGTH = 32;
const DEFAULT_SHARE_DURATION_HOURS = 24;

// Generate secure share token
export const generateShareToken = () => {
  return crypto.randomBytes(SHARE_TOKEN_LENGTH / 2).toString('hex');
};

// Create a share link for an encrypted file
export const createShareLink = async (userId, fileName, expiresInHours = DEFAULT_SHARE_DURATION_HOURS, maxDownloads = -1) => {
  const shareToken = generateShareToken();
  const expiresAt = new Date(Date.now() + expiresInHours * 60 * 60 * 1000).toISOString();
  
  const result = await dbRun(
    `INSERT INTO shared_files 
     (user_id, file_name, share_token, expires_at, max_downloads, download_count, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, 0, 1, datetime('now'))`,
    [userId, fileName, shareToken, expiresAt, maxDownloads]
  );
  
  return {
    id: result.lastID,
    shareToken,
    expiresAt,
    maxDownloads
  };
};

// Validate share token (check expiration and download limits)
export const validateShareToken = async (shareToken) => {
  const share = await dbGet(
    `SELECT * FROM shared_files WHERE share_token = ? AND is_active = 1`,
    [shareToken]
  );
  
  if (!share) {
    return { valid: false, error: 'Share token not found' };
  }
  
  // Check expiration
  if (new Date(share.expires_at) < new Date()) {
    return { valid: false, error: 'Share link has expired' };
  }
  
  // Check download limit
  if (share.max_downloads > 0 && share.download_count >= share.max_downloads) {
    return { valid: false, error: 'Download limit exceeded' };
  }
  
  return { valid: true, share };
};

// Record download
export const recordDownload = async (shareToken) => {
  await dbRun(
    `UPDATE shared_files 
     SET download_count = download_count + 1
     WHERE share_token = ?`,
    [shareToken]
  );
};

// Get user's shared files
export const getUserSharedFiles = async (userId) => {
  return dbAll(
    `SELECT 
       id, file_name, share_token, expires_at, max_downloads, download_count, is_active, created_at,
       CASE WHEN expires_at < datetime('now') THEN 'expired' 
            WHEN is_active = 0 THEN 'revoked'
            ELSE 'active' END as status
     FROM shared_files 
     WHERE user_id = ?
     ORDER BY created_at DESC`,
    [userId]
  );
};

// Revoke share link
export const revokeShareLink = async (userId, shareId) => {
  return dbRun(
    `UPDATE shared_files 
     SET is_active = 0
     WHERE id = ? AND user_id = ?`,
    [shareId, userId]
  );
};

// Get share details
export const getShareDetails = async (userId, shareId) => {
  return dbGet(
    `SELECT * FROM shared_files 
     WHERE id = ? AND user_id = ?`,
    [shareId, userId]
  );
};

// Clean up expired shares (run periodically)
export const cleanupExpiredShares = async () => {
  return dbRun(
    `UPDATE shared_files 
     SET is_active = 0
     WHERE expires_at < datetime('now') AND is_active = 1`
  );
};

// Get share statistics
export const getShareStats = async (userId) => {
  const stats = await dbGet(
    `SELECT 
       COUNT(*) as total_shares,
       SUM(CASE WHEN expires_at > datetime('now') AND is_active = 1 THEN 1 ELSE 0 END) as active_shares,
       SUM(CASE WHEN expires_at < datetime('now') OR is_active = 0 THEN 1 ELSE 0 END) as inactive_shares,
       SUM(download_count) as total_downloads
     FROM shared_files 
     WHERE user_id = ?`,
    [userId]
  );
  
  return stats;
};
