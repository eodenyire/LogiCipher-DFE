import express from 'express';
import cors from 'cors';

const app = express();
app.use(cors());
app.use(express.json({ limit: '50mb' }));

/**
 * XOR Cipher Implementation
 * Symmetric bitwise XOR operation for encryption/decryption
 * P ⊕ K = C (plaintext XOR key = ciphertext)
 */
function xorCipher(payload, key) {
  // Convert payload to array of character codes
  const chars = payload.split('').map(char => char.charCodeAt(0));
  
  // XOR each character with key
  const result = chars.map((char, index) => {
    const keyDigit = parseInt(String(key).charAt(index % String(key).length));
    return String.fromCharCode(char ^ keyDigit);
  });

  return result.join('');
}

/**
 * POST /api/v1/encrypt
 * Input: { payload: string, key: number }
 * Output: Binary encrypted data
 */
app.post('/api/v1/encrypt', (req, res) => {
  try {
    const { payload, key } = req.body;

    if (!payload) {
      return res.status(400).json({ 
        status: 'error', 
        message: 'Payload is required' 
      });
    }

    if (!key || isNaN(key)) {
      return res.status(400).json({ 
        status: 'error', 
        message: 'Valid numeric key is required' 
      });
    }

    // Perform XOR encryption
    const encrypted = xorCipher(payload, key);

    // Send as binary response
    res.set('Content-Type', 'application/octet-stream');
    res.send(Buffer.from(encrypted, 'latin1'));

  } catch (error) {
    console.error('Encryption error:', error);
    res.status(500).json({ 
      status: 'error', 
      message: 'Cryptographic transformation failed',
      error: error.message
    });
  }
});

/**
 * POST /api/v1/decrypt
 * Input: { payload: string (binary as latin1), key: number }
 * Output: { status: string, payload: string }
 */
app.post('/api/v1/decrypt', (req, res) => {
  try {
    const { payload, key } = req.body;

    if (!payload) {
      return res.status(400).json({ 
        status: 'error', 
        message: 'Payload is required' 
      });
    }

    if (!key || isNaN(key)) {
      return res.status(400).json({ 
        status: 'error', 
        message: 'Valid numeric key is required' 
      });
    }

    // Perform XOR decryption (XOR is symmetric)
    const decrypted = xorCipher(payload, key);

    // Verify it looks like text (basic validation)
    // If too many control characters, key might be wrong
    const controlChars = decrypted.split('').filter(c => {
      const code = c.charCodeAt(0);
      return code < 32 && code !== 9 && code !== 10 && code !== 13;
    }).length;

    if (controlChars > decrypted.length * 0.1) {
      return res.status(400).json({ 
        status: 'error', 
        error: 'Cryptographic Error: Key Mismatch',
        message: 'The provided key does not match the encrypted payload' 
      });
    }

    res.status(200).json({
      status: 'success',
      payload: decrypted
    });

  } catch (error) {
    console.error('Decryption error:', error);
    res.status(500).json({ 
      status: 'error', 
      message: 'Cryptographic transformation failed',
      error: error.message
    });
  }
});

/**
 * GET /health
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'prolog-microservice' });
});

const PORT = process.env.PROLOG_PORT || 8080;

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════╗
║   LogiCipher Prolog Microservice       ║
║   XOR Cipher Engine (Mock)             ║
╚════════════════════════════════════════╝

Server running on: http://localhost:${PORT}
Ready to process encryption/decryption requests
  `);
});
