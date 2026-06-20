import React, { useState } from 'react';
import { encryptFile } from '../api';

export default function Sender() {
  const [file, setFile] = useState(null);
  const [key, setKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      // Validate file type
      const validTypes = ['text/plain', 'application/json', 'text/csv', 'message/rfc822'];
      if (!validTypes.includes(selectedFile.type) && !selectedFile.name.match(/\.(txt|json|csv|eml)$/i)) {
        setError('Invalid file type. Use .txt, .json, .csv, or .eml');
        return;
      }
      setFile(selectedFile);
      setError('');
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
      const validTypes = ['text/plain', 'application/json', 'text/csv', 'message/rfc822'];
      if (!validTypes.includes(droppedFile.type) && !droppedFile.name.match(/\.(txt|json|csv|eml)$/i)) {
        setError('Invalid file type. Use .txt, .json, .csv, or .eml');
        return;
      }
      setFile(droppedFile);
      setError('');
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

  const handleEncrypt = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!file) {
      setError('Please select a file');
      return;
    }

    if (!key || isNaN(key)) {
      setError('Please enter a valid numeric key');
      return;
    }

    setLoading(true);

    try {
      const response = await encryptFile(file, key);
      
      // Create download link for binary file
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'payload.dat');
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);

      setSuccess('✓ File encrypted and downloaded successfully');
      setFile(null);
      setKey('');
    } catch (err) {
      setError(err.response?.data?.error || 'Encryption failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2 style={styles.heading}>📤 Sender Channel: English → Binary</h2>
      <p style={styles.description}>
        Upload your document and provide an encryption key. Your file will be securely encrypted into a binary payload.
      </p>

      {error && <div style={styles.error}>{error}</div>}
      {success && <div style={styles.success}>{success}</div>}

      <form onSubmit={handleEncrypt} style={styles.form}>
        {/* File Upload Zone */}
        <div style={styles.uploadSection}>
          <label style={styles.label}>Upload Document</label>
          <div
            style={styles.uploadZone}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              type="file"
              accept=".txt,.json,.csv,.eml"
              onChange={handleFileChange}
              style={styles.fileInput}
              id="file-input"
            />
            <label htmlFor="file-input" style={styles.uploadLabel}>
              <div style={styles.uploadIcon}>📁</div>
              <div style={styles.uploadText}>
                <strong>Click to upload</strong> or drag and drop
              </div>
              <div style={styles.uploadHint}>
                Supported formats: .txt, .json, .csv, .eml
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
          <label style={styles.label}>Encryption Key</label>
          <p style={styles.keyHint}>
            Enter a numeric integer key (no letters or special characters)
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
          {loading ? '🔄 Encrypting...' : '🔒 Encrypt & Download'}
        </button>
      </form>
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
  }
};
