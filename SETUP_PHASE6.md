# Phase 6: Multi-Tenant Secure Cryptographic Gateway - Setup & Testing Guide

## 🏗️ Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    React SPA Frontend                       │
│              (http://localhost:5173)                        │
│  - Authentication (Sign Up/Login)                           │
│  - Sender Dashboard (English → Binary)                      │
│  - Receiver Dashboard (Binary → English)                    │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP REST API
                         v
┌─────────────────────────────────────────────────────────────┐
│            Express.js Middleware Server                     │
│              (http://localhost:5000)                        │
│  - User Authentication & JWT Tokens                         │
│  - Multi-tenancy Isolation                                  │
│  - File Stream Processing                                   │
│  - SQLite Database (User Accounts)                          │
└────────────────────────┬────────────────────────────────────┘
                         │ Internal TCP
                         v
┌─────────────────────────────────────────────────────────────┐
│       Prolog Microservice (Mock Implementation)             │
│              (http://localhost:8080)                        │
│  - Stateless XOR Cipher Engine                              │
│  - /api/v1/encrypt - Binary transformation                  │
│  - /api/v1/decrypt - Plaintext restoration                  │
└─────────────────────────────────────────────────────────────┘
```

## 📋 Prerequisites

- Node.js 18+ installed
- npm or yarn package manager
- Terminal/PowerShell access

## 🚀 Installation & Startup

### Step 1: Install Dependencies

```bash
# Install Prolog Microservice dependencies
cd prolog
npm install
cd ..

# Install Backend (Express Middleware) dependencies
cd backend
npm install
cd ..

# Install Frontend (React) dependencies
cd frontend
npm install
cd ..
```

### Step 2: Start Services (in separate terminals)

**Terminal 1: Start Prolog Microservice**
```bash
cd prolog
npm start
# Expected output: "Server running on: http://localhost:8080"
```

**Terminal 2: Start Backend Middleware**
```bash
cd backend
npm start
# Expected output: "Server running on: http://localhost:5000"
```

**Terminal 3: Start Frontend Development Server**
```bash
cd frontend
npm run dev
# Expected output: "Local: http://localhost:5173"
```

## 🧪 Testing & Verification

### Test 1: User Authentication
1. Navigate to http://localhost:5173
2. Click "Sign Up"
3. Enter:
   - Email: `test@example.com`
   - Password: `SecurePass123`
   - Full Name: `Test User`
4. Click "Sign Up"
5. Verify you're redirected to dashboard

### Test 2: Login Flow
1. Click "Logout" in top right
2. Click "Sign In"
3. Enter credentials from Test 1
4. Verify successful login and dashboard access

### Test 3: Sender Channel (Encryption)
1. Stay logged in, view Sender tab
2. Create a test file `test_payload.txt` with content:
   ```
   Confidential Payload: Enterprise Pipeline Status Code Alpha.
   ```
3. Upload the file in Sender dashboard
4. Enter key: `998844`
5. Click "Encrypt & Download"
6. Verify `payload.dat` downloads as binary file

### Test 4: Receiver Channel (Decryption)
1. Switch to Receiver tab
2. Upload the `payload.dat` file from Test 3
3. Enter key: `998844`
4. Click "Decrypt File"
5. Verify plaintext preview shows original content
6. Click "Download Original Document"
7. Verify downloaded file matches original (via diff)

### Test 5: Identity Verification (Using password_vault.json)
1. Copy test file to project root:
   ```bash
   cp data/password_vault.json.txt test_vault.json
   ```
2. In Sender dashboard, upload `test_vault.json`
3. Enter key: `998844`
4. Download encrypted file as `vault_encrypted.dat`
5. In Receiver dashboard, upload `vault_encrypted.dat`
6. Enter key: `998844`
7. Download decrypted file as `vault_decrypted.json`
8. Run verification:
   ```bash
   diff test_vault.json vault_decrypted.json
   # Should return empty (zero exit code = identical files)
   ```

### Test 6: Error Handling (Incorrect Key)
1. In Receiver tab, upload `payload.dat` from Test 3
2. Enter WRONG key: `123456`
3. Click "Decrypt File"
4. Verify error message: "⚠️ Cryptographic Error: Key Mismatch"
5. No system crash or memory leak
6. Can retry with correct key

### Test 7: Multi-User Isolation
1. Open browser private/incognito window
2. Navigate to http://localhost:5173
3. Sign up new user:
   - Email: `user2@example.com`
   - Password: `AnotherPass456`
4. Encrypt a file with key `112233` in new user's session
5. Open original window (User 1 still logged in)
6. Verify User 1 cannot access User 2's files
7. Each user has isolated session and data

## 📊 System Components

### Frontend (`/frontend`)
- **Auth.jsx** - Sign Up/Login forms with JWT token management
- **Dashboard.jsx** - Tabbed interface for Sender/Receiver workflows
- **Sender.jsx** - File upload + encryption key input
- **Receiver.jsx** - Binary file upload + decryption with preview
- **api.js** - Axios client with automatic JWT injection

### Backend (`/backend`)
- **server.js** - Express app initialization & database setup
- **database.js** - SQLite schema & query helpers
- **auth.js** - Bcrypt password hashing, JWT generation/verification
- **routes.js** - REST endpoints for auth, encryption, decryption

### Prolog Engine (`/prolog`)
- **mock_server.js** - XOR cipher implementation
  - Symmetric bitwise XOR: `P ⊕ K = C`
  - `/api/v1/encrypt` - plaintext → binary
  - `/api/v1/decrypt` - binary → plaintext

## 🔐 Security Features Implemented

✅ **Multi-Tenancy Isolation**
- User authentication via bcrypt + JWT
- SQLite user database with foreign key constraints
- File metadata tracking per user (not implemented in mock, but schema ready)

✅ **Ephemeral Key Handling**
- Keys exist only in-memory during processing
- Never logged or persisted to database
- Automatically garbage collected post-operation

✅ **Session Management**
- JWT tokens with 7-day expiration
- Token verification on protected endpoints
- Secure logout (client-side token removal)

✅ **Data Validation**
- File type validation (.txt, .json, .csv, .eml)
- Numeric key-only validation on frontend + backend
- Error boundaries prevent system crashes

✅ **Graceful Error Handling**
- Key mismatch detection
- User-friendly error messages
- Prolog engine isolation (no crash propagation)

## 📈 Performance Notes

- **Encryption/Decryption**: O(n) linear scan over payload bytes
- **Memory**: O(1) operational stack via tail recursion (in Prolog)
- **Network**: File streaming via multipart/form-data
- **Database**: SQLite (single-user dev; upgrade to PostgreSQL for production)

## 🔄 Common Issues & Troubleshooting

### Issue: CORS errors when frontend calls backend
**Solution**: Verify backend running on port 5000 and frontend on 5173, CORS middleware enabled

### Issue: "Cannot find module" errors
**Solution**: Run `npm install` in each directory (frontend, backend, prolog)

### Issue: Database locked errors
**Solution**: Ensure only one backend instance is running. Delete `backend/logicipher.db` and restart if corrupted

### Issue: Decryption returns garbled text
**Solution**: Verify correct key was used and binary file wasn't modified. Try Test 5 with fresh files.

## 📝 Acceptance Criteria Checklist

- [ ] User can register with email/password (Test 1)
- [ ] User can login with valid credentials (Test 2)
- [ ] Sender can encrypt file with numeric key (Test 3)
- [ ] Receiver can decrypt with matching key (Test 4)
- [ ] Identity parity: `diff original decrypted == empty` (Test 5)
- [ ] Wrong key triggers graceful error, no crash (Test 6)
- [ ] Multi-user isolation working (Test 7)
- [ ] Session tokens properly verified
- [ ] No plaintext keys logged or persisted

## 🎯 Next Steps for Production

1. **Replace Mock Prolog Engine**: Integrate real SWI-Prolog via binary spawn
2. **Database Upgrade**: Migrate SQLite → PostgreSQL for multi-instance deployment
3. **API Documentation**: Add OpenAPI/Swagger specs
4. **Rate Limiting**: Implement endpoint rate limiting
5. **TLS/SSL**: Enable HTTPS in production
6. **Environment Secrets**: Use .env.production with secure key management
7. **Monitoring & Logging**: Add structured logging (Winston/Pino)
8. **Container Deployment**: Docker/Kubernetes for orchestration
