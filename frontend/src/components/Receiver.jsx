import React, { useState } from 'react';
import { decryptFile } from '../api';

export default function Receiver() {
  const [file, setFile] = useState(null);
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [decrypted, setDecrypted] = useState(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError('');
      setDecrypted(null);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.currentTarget.style.background = 'rgba(30, 64, 175, 0.1)';
  };

  const handleDragLeave = (e) => {
    e.currentTarget.style.background = 'rgba(30, 64, 175, 0.02)';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.currentTarget.style.background = 'rgba(30, 64, 175, 0.02)';
    
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      setFile(droppedFile);
      setError('');
      setDecrypted(null);
    }
  };

  const validateKey = (value) => {
    // Only allow numeric input
    if (!/^\d*$/.test(value)) {
      setError('Key must be numeric only');
      return false;
    }
    return true;
  };

  const handleKeyChange = (e) => {
    const value = e.target.value;
    if (validateKey(value)) {
      setKey(value);
      setError('');
    }
  };

  const handleDecrypt = async (e) => {
    e.preventDefault();
    setError('');

    if (!file) {
      setError('Please select an encrypted file');
      return;
    }

    if (!key || isNaN(key)) {
      setError('Please enter a valid numeric key');
      return;
    }

    setLoading(true);

    try {
      const response = await decryptFile(file, key);
      
      if (response.data.error) {
        setError(response.data.error);
      } else {
        setDecrypted(response.data);
        setError('');
      }
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Decryption failed';
      if (errorMessage.includes('Key Mismatch') || err.response?.status === 400) {
        setError('⚠️ Cryptographic Error: Key Mismatch');
      } else {
        setError(errorMessage);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!decrypted) return;

    const element = document.createElement('a');
    const file = new Blob([decrypted.fullContent], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.setAttribute('download', decrypted.fileName);
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div>
      <h2 style={styles.heading}>📥 Receiver Channel: Binary → English</h2>
      <p style={styles.description}>
        Upload an encrypted binary payload and provide the decryption key to restore the original document.
      </p>

      {error && <div style={styles.error}>{error}</div>}
      {decrypted && <div style={styles.success}>✓ File decrypted successfully</div>}

      <form onSubmit={handleDecrypt} style={styles.form}>
        {/* File Upload Zone */}
        <div style={styles.uploadSection}>
          <label style={styles.label}>Upload Encrypted File</label>
          <div
            style={styles.uploadZone}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              type="file"
              onChange={handleFileChange}
              style={styles.fileInput}
              id="file-input-dec"
            />
            <label htmlFor="file-input-dec" style={styles.uploadLabel}>
              <div style={styles.uploadIcon}>📦</div>
              <div style={styles.uploadText}>
                <strong>Click to upload</strong> or drag and drop
              </div>
              <div style={styles.uploadHint}>
                Upload a .dat file or encrypted binary payload
              </div>
            </label>
          </div>

          {file && (
            <div style={styles.filePreview}>
              <div>✓ Selected: {file.name}</div>
              <div style={styles.fileSize}>Size: {(file.size / 1024).toFixed(2)} KB</div>
            </div>
          )}
        </div>

        {/* Key Input */}
        <div style={styles.formGroup}>
          <label style={styles.label}>Decryption Key</label>
          <p style={styles.keyHint}>
            Enter the numeric key provided by the sender
          </p>
          <input
            type="text"
            inputMode="numeric"
            value={key}
            onChange={handleKeyChange}
            placeholder="e.g., 998844"
            style={styles.input}
            disabled={loading}
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading || !file || !key}
          style={{
            ...styles.button,
            ...(loading || !file || !key ? styles.buttonDisabled : {})
          }}
        >
          {loading ? '🔄 Decrypting...' : '🔓 Decrypt File'}
        </button>
      </form>

      {/* Decrypted Content Preview */}
      {decrypted && (
        <div style={styles.resultSection}>
          <h3 style={styles.resultHeading}>📄 Decrypted Content</h3>
          
          <div style={styles.previewBox}>
            <div style={styles.previewLabel}>Preview (First 500 characters):</div>
            <pre style={styles.previewContent}>
              {decrypted.preview}
              {decrypted.preview.length >= 500 && '...'}
            </pre>
          </div>

          <button
            onClick={handleDownload}
            style={styles.downloadButton}
          >
            ⬇️ Download Original Document
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  heading: {
    fontSize: '24px',
    fontWeight: '600',
    marginBottom: '8px'
  },
  description: {
    color: '#64748b',
    marginBottom: '24px'
  },
  error: {
    background: '#fee2e2',
    border: '1px solid #fecaca',
    color: '#dc2626',
    padding: '12px 16px',
    borderRadius: '6px',
    marginBottom: '16px'
  },
  success: {
    background: '#dcfce7',
    border: '1px solid #bbf7d0',
    color: '#16a34a',
    padding: '12px 16px',
    borderRadius: '6px',
    marginBottom: '16px'
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '24px'
  },
  uploadSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  label: {
    fontSize: '14px',
    fontWeight: '500',
    color: '#1e293b'
  },
  uploadZone: {
    border: '2px dashed #cbd5e1',
    borderRadius: '8px',
    padding: '32px',
    textAlign: 'center',
    background: 'rgba(30, 64, 175, 0.02)',
    cursor: 'pointer',
    transition: 'all 0.2s'
  },
  fileInput: {
    display: 'none'
  },
  uploadLabel: {
    cursor: 'pointer',
    display: 'block'
  },
  uploadIcon: {
    fontSize: '32px',
    marginBottom: '8px'
  },
  uploadText: {
    fontSize: '16px',
    color: '#1e293b',
    marginBottom: '4px'
  },
  uploadHint: {
    fontSize: '13px',
    color: '#64748b'
  },
  filePreview: {
    background: '#f1f5f9',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '12px 16px',
    fontSize: '14px'
  },
  fileSize: {
    fontSize: '12px',
    color: '#64748b',
    marginTop: '4px'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  keyHint: {
    fontSize: '13px',
    color: '#64748b',
    margin: 0
  },
  input: {
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '10px 12px',
    fontSize: '14px',
    fontFamily: 'monospace'
  },
  button: {
    background: '#1e40af',
    color: 'white',
    padding: '12px 24px',
    borderRadius: '6px',
    fontSize: '16px',
    fontWeight: '500',
    cursor: 'pointer',
    border: 'none',
    transition: 'background 0.2s'
  },
  buttonDisabled: {
    background: '#cbd5e1',
    cursor: 'not-allowed'
  },
  resultSection: {
    marginTop: '32px',
    padding: '24px',
    background: '#f8fafc',
    borderRadius: '8px',
    border: '1px solid #cbd5e1'
  },
  resultHeading: {
    fontSize: '18px',
    fontWeight: '600',
    marginBottom: '16px',
    color: '#1e293b'
  },
  previewBox: {
    marginBottom: '16px'
  },
  previewLabel: {
    fontSize: '13px',
    fontWeight: '500',
    color: '#64748b',
    marginBottom: '8px'
  },
  previewContent: {
    background: 'white',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '12px',
    maxHeight: '300px',
    overflow: 'auto',
    fontSize: '12px',
    fontFamily: 'monospace',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    margin: 0
  },
  downloadButton: {
    background: '#16a34a',
    color: 'white',
    padding: '10px 20px',
    borderRadius: '6px',
    fontSize: '14px',
    fontWeight: '500',
    cursor: 'pointer',
    border: 'none',
    transition: 'background 0.2s'
  }
};
