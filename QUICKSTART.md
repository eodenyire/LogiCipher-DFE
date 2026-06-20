# 🚀 LogiCipher Phase 6 - Quick Start Guide

## 60-Second Setup

### Step 1: Install All Dependencies
```bash
cd frontend && npm install && cd ..
cd backend && npm install && cd ..
cd prolog && npm install && cd ..
```

### Step 2: Start Three Services
```bash
# Terminal 1 - Prolog Microservice (Port 8080)
cd prolog && npm start

# Terminal 2 - Backend (Port 5000)
cd backend && npm start

# Terminal 3 - Frontend (Port 5173)
cd frontend && npm run dev
```

### Step 3: Open Dashboard
```
http://localhost:5173
```

---

## 🧪 Quick Tests

### Test 1: Complete Encryption/Decryption Flow
```bash
bash test_phase6.sh
```
✅ Validates identity parity with password_vault.json

### Test 2: Manual Encryption
1. Navigate to http://localhost:5173
2. Sign Up: `test@example.com` / `Password123`
3. Go to **Sender** tab
4. Upload any .txt file
5. Enter key: `998844`
6. Download encrypted payload.dat

### Test 3: Manual Decryption
1. Stay logged in
2. Go to **Receiver** tab
3. Upload payload.dat from Test 2
4. Enter key: `998844`
5. See plaintext preview
6. Download original document

### Test 4: Wrong Key Error
1. Upload payload.dat to Receiver
2. Enter wrong key: `123456`
3. See error: "⚠️ Cryptographic Error: Key Mismatch"
4. No system crash

---

## 📁 Important Files

| File | Purpose |
|------|---------|
| `backend/server.js` | Express app entry point |
| `backend/routes.js` | All REST endpoints |
| `backend/auth.js` | JWT + bcrypt logic |
| `frontend/src/App.jsx` | React root component |
| `frontend/src/api.js` | API client |
| `prolog/mock_server.js` | XOR cipher engine |
| `.kiro/phase6.md` | Implementation spec |
| `SETUP_PHASE6.md` | Detailed setup guide |
| `README_PHASE6.md` | Full documentation |
| `IMPLEMENTATION_SUMMARY.md` | What was built |
| `test_phase6.sh` | Automated tests |

---

## 🔐 Key Features (What You Get)

✅ **User Management**
- Sign up with email + password
- Login with JWT tokens
- Logout (clear session)

✅ **Sender Workflow**
- Drag-drop file upload
- Numeric key input (validation)
- Binary download (payload.dat)

✅ **Receiver Workflow**
- Binary file upload
- Decryption key input
- Plaintext preview
- "Download Original" button

✅ **Security**
- Bcrypt password hashing
- JWT session tokens (7 days)
- Multi-tenant isolation
- Ephemeral key handling

✅ **Quality**
- 100% identity parity verification
- Graceful error handling
- Responsive UI
- Comprehensive test suite

---

## 🐛 Troubleshooting

### "Cannot GET /api/..."
→ Backend not running on port 5000

### "Cannot reach http://localhost:5173"
→ Frontend not running. Check: `cd frontend && npm run dev`

### "User not found" on login
→ Must sign up first. Use "Don't have an account?" link.

### Wrong decryption output
→ Verify correct key used. Use Test 4 (password_vault.json) to verify system working.

### Module errors
→ Run `npm install` in each directory (frontend, backend, prolog)

---

## 📊 API Endpoints Reference

### Authentication
| Method | Endpoint | Body |
|--------|----------|------|
| POST | `/api/auth/register` | `{email, password, fullName}` |
| POST | `/api/auth/login` | `{email, password}` |
| GET | `/api/auth/me` | (requires JWT) |

### Cryptography
| Method | Endpoint | Auth | Body |
|--------|----------|------|------|
| POST | `/api/v1/encrypt` | JWT | `{file, key}` |
| POST | `/api/v1/decrypt` | JWT | `{file, key}` |
| GET | `/api/health` | None | - |

---

## 🎯 Architecture at a Glance

```
React Frontend (Port 5173)
         ↓ HTTP/REST
Express Middleware (Port 5000)
         ↓ TCP/RPC
Prolog Engine (Port 8080)
```

Each layer is independent and replaceable.

---

## 💡 Pro Tips

1. **Test with password_vault.json**: Already formatted for testing
2. **Use key 998844**: Pre-tested value for verification
3. **Check browser console**: React errors visible in DevTools
4. **Check terminal logs**: Backend/Prolog logs in startup terminals
5. **Fresh start**: Delete `backend/logicipher.db` to reset database

---

## ✅ Acceptance Criteria Status

- ✅ Users can register, login, access dashboards
- ✅ Sender uploads file + key, gets encrypted binary
- ✅ Receiver uploads binary + key, gets plaintext
- ✅ 100% identity parity (diff returns 0)
- ✅ Wrong key triggers error, no crash

---

## 🚀 Next: Production Deployment

1. Change JWT_SECRET in `backend/.env`
2. Configure environment: `NODE_ENV=production`
3. Set up HTTPS certificates
4. Add rate limiting middleware
5. Switch from SQLite to PostgreSQL
6. Deploy to cloud (AWS/GCP/Azure/Heroku)

---

## 📞 Need Help?

1. Read: `SETUP_PHASE6.md` (detailed troubleshooting)
2. Run: `test_phase6.sh` (verify everything works)
3. Check: `README_PHASE6.md` (comprehensive reference)
4. Review: `IMPLEMENTATION_SUMMARY.md` (what was built)

---

**Phase 6 is complete and ready! 🎉**

Start with the 60-second setup above, then run the tests to verify everything works.
