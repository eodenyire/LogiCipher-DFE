import sqlite3 from 'sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'logicipher.db');

export const db = new sqlite3.Database(dbPath, (err) => {
  if (err) console.error('Database connection error:', err);
  else console.log('Connected to SQLite database');
});

// Initialize database schema
export const initializeDatabase = () => {
  return new Promise((resolve, reject) => {
    db.serialize(() => {
      // Users table with bcrypt hashed passwords
      db.run(`
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          full_name TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `, (err) => {
        if (err) {
          console.error('Error creating users table:', err);
          reject(err);
        } else {
          console.log('Users table initialized');
          resolve();
        }
      });

      // User files metadata table for multi-tenancy isolation
      db.run(`
        CREATE TABLE IF NOT EXISTS user_files (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          file_name TEXT NOT NULL,
          file_type TEXT,
          processing_mode TEXT CHECK(processing_mode IN ('encryption', 'decryption')),
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) {
          console.error('Error creating user_files table:', err);
          reject(err);
        } else {
          console.log('User files table initialized');
          resolve();
        }
      });

      // Encryption history table for audit trail and batch tracking
      db.run(`
        CREATE TABLE IF NOT EXISTS encryption_history (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          operation_type TEXT NOT NULL CHECK(operation_type IN ('encrypt', 'decrypt', 'batch_encrypt', 'batch_decrypt')),
          file_name TEXT NOT NULL,
          file_size INTEGER,
          key_fingerprint TEXT,
          status TEXT DEFAULT 'success' CHECK(status IN ('success', 'failed', 'pending')),
          error_message TEXT,
          processing_time_ms INTEGER,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) {
          console.error('Error creating encryption_history table:', err);
        } else {
          console.log('Encryption history table initialized');
        }
      });

      // Shared files table for collaboration features
      db.run(`
        CREATE TABLE IF NOT EXISTS shared_files (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          file_name TEXT NOT NULL,
          share_token TEXT UNIQUE NOT NULL,
          expires_at DATETIME NOT NULL,
          max_downloads INTEGER DEFAULT -1,
          download_count INTEGER DEFAULT 0,
          is_active INTEGER DEFAULT 1,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) {
          console.error('Error creating shared_files table:', err);
        } else {
          console.log('Shared files table initialized');
        }
      });

      // Encryption keys (for key management feature)
      db.run(`
        CREATE TABLE IF NOT EXISTS encryption_keys (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL,
          key_name TEXT NOT NULL,
          key_fingerprint TEXT UNIQUE NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          last_used_at DATETIME,
          usage_count INTEGER DEFAULT 0,
          FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
        )
      `, (err) => {
        if (err) {
          console.error('Error creating encryption_keys table:', err);
        } else {
          console.log('Encryption keys table initialized');
        }
      });
    });
  });
};

// Helper: Run query with promise wrapper
export const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

// Helper: Get single row
export const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Helper: Get all rows
export const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};
