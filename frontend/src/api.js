import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add JWT token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth
export const authRegister = (email, password, fullName) => 
  api.post('/auth/register', { email, password, fullName });

export const authLogin = (email, password) => 
  api.post('/auth/login', { email, password });

export const authGetMe = () => 
  api.get('/auth/me');

// Encryption/Decryption
export const encryptFile = (file, key) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('key', key);
  
  return api.post('/v1/encrypt', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    responseType: 'blob'
  });
};

export const decryptFile = (file, key) => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('key', key);
  
  return api.post('/v1/decrypt', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

// Batch Operations
export const batchEncryptFiles = (files, key) => {
  const formData = new FormData();
  files.forEach(file => formData.append('files', file));
  formData.append('key', key);
  
  return api.post('/v1/batch-encrypt', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

// History & Analytics
export const getRequest = (url) => api.get(url);

export const postRequest = (url, data) => api.post(url, data);

// Sharing & Collaboration
export const createShareLink = (fileName, expiresInHours, maxDownloads) =>
  api.post('/v1/share', { fileName, expiresInHours, maxDownloads });

export const getSharedFiles = () =>
  api.get('/v1/shared-files');

export const revokeShareLink = (shareId) =>
  api.delete(`/v1/share/${shareId}`);

// Key Management
export const generateKey = (length) =>
  api.post('/v1/keys/generate', { length });

export const validateKey = (key) =>
  api.post('/v1/keys/validate', { key });

export const getKeyHistory = () =>
  api.get('/v1/keys/history');

export default api;
