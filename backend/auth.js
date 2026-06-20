import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { dbGet, dbRun } from './database.js';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const SALT_ROUNDS = 12;

// Hash password with bcrypt
export const hashPassword = async (password) => {
  return await bcrypt.hash(password, SALT_ROUNDS);
};

// Compare password with hash
export const comparePassword = async (password, hash) => {
  return await bcrypt.compare(password, hash);
};

// Generate JWT token
export const generateToken = (userId, email) => {
  return jwt.sign(
    { userId, email },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Verify JWT token
export const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
};

// Middleware: Check JWT authentication
export const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1]; // Extract "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(403).json({ error: 'Invalid or expired token' });
  }

  req.user = decoded;
  next();
};

// Register new user
export const registerUser = async (email, password, fullName) => {
  // Check if user exists
  const existing = await dbGet('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) {
    throw new Error('User with this email already exists');
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Insert user
  const result = await dbRun(
    'INSERT INTO users (email, password_hash, full_name) VALUES (?, ?, ?)',
    [email, passwordHash, fullName]
  );

  return result.lastID;
};

// Login user
export const loginUser = async (email, password) => {
  // Find user by email
  const user = await dbGet('SELECT id, email, password_hash FROM users WHERE email = ?', [email]);
  
  if (!user) {
    throw new Error('User not found');
  }

  // Verify password
  const isValid = await comparePassword(password, user.password_hash);
  if (!isValid) {
    throw new Error('Invalid password');
  }

  // Generate token
  const token = generateToken(user.id, user.email);
  return { userId: user.id, email: user.email, token };
};

// Get user by ID
export const getUserById = async (userId) => {
  return await dbGet(
    'SELECT id, email, full_name, created_at FROM users WHERE id = ?',
    [userId]
  );
};
