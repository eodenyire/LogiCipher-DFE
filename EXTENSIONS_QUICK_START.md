# LogiCipher Extensions - Quick Start Guide

## 🚀 Getting Started with New Features

All new features are already integrated into the running system. Here's how to use them:

---

## 📊 Feature 1: Encryption History

### In the Web UI
1. Navigate to the **📊 History** tab in Dashboard
2. See statistics cards at the top:
   - Total Operations
   - Successful encryptions
   - Failed operations
   - Average processing time
   - Total data processed
   - Unique keys used

3. **Filter** your history:
   - By Status (Success, Failed, Pending)
   - By Operation Type (Encrypt, Decrypt, Batch)

4. **Export** for compliance:
   - Click "⬇️ Export as CSV"
   - Opens CSV with full operation details

### What Gets Logged

Every time you encrypt/decrypt a file:
```
Operation logged with:
- Exact timestamp
- Operation type (encrypt/decrypt)
- File name and size
- Key fingerprint (SHA-256 hash)
- Processing time in milliseconds
- Success/failure status
```

### Example

**Encrypt a file** (via Sender tab):
1. Upload `document.txt`
2. Enter key: `998844`
3. Click "🔒 Encrypt & Download"
4. Go to **History tab**
5. See operation logged: `encrypt | document.txt | 2048 bytes | success | 47ms`

---

## 🔑 Feature 2: Key Management

### In the Web UI
1. Navigate to the **🔑 Keys** tab in Dashboard
2. Three main sections:

#### Generate Strong Key
- Adjust slider: **3-20 digits**
- Click "🔄 Generate Key"
- See generated key with strength analysis:
  ```
  Key: 47382951
  Strength: GOOD (78.5% entropy)
  Recommendations: None
  ```
- Click "📋 Copy" to copy to clipboard

#### Validate & Analyze Key
- Paste any key you want to check
- Click "✓ Validate Key"
- Get strength report:
  ```
  ✓ Key format is valid
  Strength: FAIR (62% entropy)
  Recommendations:
  - Use at least 6 digits for better security
  ```

#### Usage Statistics
- Total keys used
- Average uses per key
- Most frequently used key count

#### Key History Table
- View all keys you've used
- Key fingerprint (16-char hash)
- Usage count
- Created date
- Last used date

### Example Workflow

1. **Generate a key**:
   - Click "Generate Key"
   - Get: `62859314`
   - Strength: `EXCELLENT (92.3%)`

2. **Use it to encrypt**:
   - Go to Sender tab
   - Upload file
   - Enter key: `62859314`
   - Click encrypt

3. **See it in Key History**:
   - Go to Keys tab
   - Key History shows:
     ```
     Key-1718873400 | a1b2c3d4e5f6g7h8 | 1 use | Created today
     ```

4. **Check strength again**:
   - Copy fingerprint value
   - Paste in validator
   - Verify strength still EXCELLENT

---

## 📦 Feature 3: Batch Processing

### In the Web UI (Future)
*Currently available via API. UI component coming soon.*

### Via API

**Encrypt 3 files at once**:

```bash
curl -X POST http://localhost:5000/api/v1/batch-encrypt \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "files=@file1.txt" \
  -F "files=@file2.json" \
  -F "files=@file3.csv" \
  -F "key=998844"
```

**Response**:
```json
{
  "success": true,
  "totalFiles": 3,
  "successful": 3,
  "failed": 0,
  "results": [
    {
      "fileName": "file1.txt",
      "status": "success",
      "processingTime": 45,
      "size": 1024
    },
    {
      "fileName": "file2.json",
      "status": "success",
      "processingTime": 52,
      "size": 2048
    },
    {
      "fileName": "file3.csv",
      "status": "success",
      "processingTime": 38,
      "size": 512
    }
  ]
}
```

Each file is logged individually to history.

### Via JavaScript (Frontend)

```javascript
import { batchEncryptFiles } from './api';

// Example: batch encrypt multiple files
const files = [file1, file2, file3];
const key = '998844';

const result = await batchEncryptFiles(files, key);
console.log(`Encrypted ${result.data.successful} of ${result.data.totalFiles} files`);
```

### Use Cases

- Encrypt 10 report files at once
- Protect an entire folder archive
- Batch process historical data
- Quick backup encryption

---

## 🔗 Feature 4: File Sharing

### Via API

**Create a share link**:

```bash
curl -X POST http://localhost:5000/api/v1/share \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "fileName": "report.pdf",
    "expiresInHours": 24,
    "maxDownloads": 3
  }'
```

**Response**:
```json
{
  "success": true,
  "id": 42,
  "shareToken": "a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6",
  "expiresAt": "2026-06-21T10:30:00Z",
  "maxDownloads": 3,
  "shareUrl": "http://localhost:5173/share/a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6"
}
```

**View all shares**:

```bash
curl -X GET http://localhost:5000/api/v1/shared-files \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Response**:
```json
{
  "success": true,
  "sharedFiles": [
    {
      "id": 1,
      "file_name": "document.txt",
      "share_token": "a1b2c3d4...",
      "expires_at": "2026-06-21T10:30:00Z",
      "max_downloads": 3,
      "download_count": 2,
      "status": "active",
      "created_at": "2026-06-20T10:30:00Z"
    }
  ],
  "stats": {
    "total_shares": 5,
    "active_shares": 3,
    "inactive_shares": 2,
    "total_downloads": 12
  }
}
```

**Revoke a share**:

```bash
curl -X DELETE http://localhost:5000/api/v1/share/42 \
  -H "Authorization: Bearer YOUR_TOKEN"
```

### Use Cases

- **Send encrypted file to colleague**: Create 24-hour link with 1 download
- **Team file distribution**: 7-day link with unlimited downloads
- **One-time share**: 1-hour expiration, 1 download
- **Audit compliance**: 30-day retention, unlimited downloads

---

## 📈 Complete Feature Comparison

| Feature | Location | Use Case | Time to Use |
|---------|----------|----------|------------|
| **History** | Dashboard → 📊 History tab | Audit & compliance | < 1 min |
| **Key Manager** | Dashboard → 🔑 Keys tab | Generate & validate keys | < 2 min |
| **Batch Processing** | API endpoint | Process multiple files | < 5 min |
| **File Sharing** | API endpoint | Time-limited sharing | < 1 min |

---

## 🔒 Security Best Practices

### For Keys
1. **Use generated keys**, don't guess
2. **Aim for "GOOD" or "EXCELLENT" strength**
3. **Different keys for different purposes**
4. **Check history** to verify key usage

### For Sharing
1. **Short expiration times** (24-48 hours typical)
2. **Limit downloads** if possible
3. **Revoke immediately** after recipient has file
4. **Use different tokens** for different recipients

### For History
1. **Export regularly** for audit compliance
2. **Monitor failed operations** for security issues
3. **Track key fingerprints** to identify patterns
4. **Review processing times** for anomalies

---

## 📊 Example Workflows

### Workflow 1: Secure Document Exchange

**Step 1**: Generate strong key
```
Keys tab → Click "Generate Key" → Get 62859314 (EXCELLENT)
```

**Step 2**: Encrypt document
```
Sender tab → Upload report.txt → Key: 62859314 → Click Encrypt
```

**Step 3**: Share encrypted file
```
curl /share → expiresInHours: 24, maxDownloads: 1
→ Get shareToken: a1b2c3d4...
→ Send link: http://localhost:5173/share/a1b2c3d4...
```

**Step 4**: Verify in history
```
History tab → See: encrypt | report.txt | success | 47ms
```

### Workflow 2: Batch Archive Protection

**Step 1**: Encrypt 5 files at once
```
API: POST /batch-encrypt
→ files: [file1, file2, file3, file4, file5]
→ key: 998844
→ Response: All 5 successful
```

**Step 2**: Review statistics
```
History tab → See stats:
- Total Operations: 5
- Successful: 5
- Total Data: 12.5 MB
```

**Step 3**: Export for compliance
```
History tab → "Export as CSV" → opens encryption-history.csv
```

### Workflow 3: Key Rotation Analysis

**Step 1**: View key usage
```
Keys tab → Key History table shows:
- Key-1: 47 uses
- Key-2: 12 uses
- Key-3: 2 uses
```

**Step 2**: Rotate old keys
```
Generate new key → Use in new operations
Old keys naturally phase out as usage decreases
```

**Step 3**: Monitor transition
```
History tab → Filter by operation type
→ See distribution of operations across keys
```

---

## 🆘 Troubleshooting

### "Key Mismatch" Error
- Verify you're using the correct key
- Check Key History for which key was used
- Validate key strength in Keys tab

### History Not Showing
- Ensure you're logged in
- Perform an encryption first (operation logging is automatic)
- Refresh browser

### High Processing Time
- Check file size in History
- Very large files naturally take longer
- Smaller files should process < 100ms

### Share Link Expired
- Expiration shown in Shared Files
- Create new share link with longer duration
- Can revoke and recreate immediately

---

## 📱 Mobile/CLI Access

### Via Command Line (using curl)

```bash
# Encrypt via API
curl -X POST http://localhost:5000/api/v1/encrypt \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@document.txt" \
  -F "key=998844"

# Check history
curl http://localhost:5000/api/v1/history \
  -H "Authorization: Bearer $TOKEN" | jq '.stats'

# Generate key
curl -X POST http://localhost:5000/api/v1/keys/generate \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"length": 8}' | jq '.key'
```

### Via Node.js Script

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  headers: {
    'Authorization': `Bearer ${process.env.TOKEN}`
  }
});

// Get history
const history = await api.get('/v1/history');
console.log(history.data.stats);

// Generate key
const key = await api.post('/v1/keys/generate', { length: 8 });
console.log(key.data.key);
```

---

## ✅ Quick Checklist

Use this checklist to verify all features are working:

- [ ] **History Tab Loaded**: Go to Dashboard → History
- [ ] **Stats Visible**: See operation counts and metrics
- [ ] **Keys Tab Loaded**: Go to Dashboard → Keys
- [ ] **Key Generation Works**: Click "Generate Key", get 8-digit key
- [ ] **Strength Analysis Works**: Key shows strength level and bar
- [ ] **Encrypt Logs**: Encrypt a file, see it in History
- [ ] **Batch API Works**: `curl /v1/batch-encrypt` returns success
- [ ] **Share API Works**: `curl -X POST /v1/share` returns token

---

## 📚 Full Documentation

For complete details, see:
- `FEATURE_EXTENSIONS_GUIDE.md` - Comprehensive technical guide
- `EXTENSIONS_SUMMARY.md` - Feature overview and architecture
- `FEATURE_EXTENSIONS.md` - Roadmap for future features

---

**You're all set! Start using the new features now.** 🚀

