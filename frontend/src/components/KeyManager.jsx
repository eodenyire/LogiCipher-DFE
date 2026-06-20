import React, { useState, useEffect } from 'react';
import { postRequest, getRequest } from '../api';

export default function KeyManager() {
  const [keyHistory, setKeyHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [generatedKey, setGeneratedKey] = useState(null);
  const [keyToValidate, setKeyToValidate] = useState('');
  const [validationResult, setValidationResult] = useState(null);
  const [keyLength, setKeyLength] = useState(8);

  useEffect(() => {
    loadKeyHistory();
  }, []);

  const loadKeyHistory = async () => {
    try {
      setLoading(true);
      const response = await getRequest('/api/v1/keys/history');
      setKeyHistory(response.data.keyHistory || []);
      setStats(response.data.stats || {});
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load key history');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateKey = async () => {
    try {
      const response = await postRequest('/api/v1/keys/generate', {
        length: parseInt(keyLength)
      });
      setGeneratedKey(response.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate key');
    }
  };

  const handleValidateKey = async () => {
    if (!keyToValidate.trim()) {
      setError('Please enter a key to validate');
      return;
    }

    try {
      const response = await postRequest('/api/v1/keys/validate', {
        key: keyToValidate
      });
      setValidationResult(response.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to validate key');
    }
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
  };

  const getStrengthColor = (level) => {
    switch(level) {
      case 'excellent': return '#16a34a';
      case 'good': return '#2563eb';
      case 'fair': return '#ea580c';
      case 'weak': return '#f97316';
      case 'very weak': return '#dc2626';
      default: return '#64748b';
    }
  };

  const getStrengthBar = (entropy) => {
    if (!entropy) return '0%';
    return `${Math.min(entropy, 100)}%`;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>🔑 Key Management & Strength Analysis</h2>

      {error && <div style={styles.error}>{error}</div>}

      {/* Key Generation Section */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Generate Strong Key</h3>
        <div style={styles.formGroup}>
          <label style={styles.label}>Key Length (digits):</label>
          <div style={styles.inputGroup}>
            <input
              type="range"
              min="3"
              max="20"
              value={keyLength}
              onChange={(e) => setKeyLength(e.target.value)}
              style={styles.slider}
            />
            <span style={styles.lengthDisplay}>{keyLength} digits</span>
          </div>
        </div>

        <button onClick={handleGenerateKey} style={styles.button}>
          🔄 Generate Key
        </button>

        {generatedKey && (
          <div style={styles.resultCard}>
            <div style={styles.resultLabel}>Generated Key:</div>
            <div style={styles.keyDisplay}>
              <input
                type="text"
                value={generatedKey.key}
                readOnly
                style={styles.keyInput}
              />
              <button 
                onClick={() => copyToClipboard(generatedKey.key)}
                style={styles.copyButton}
              >
                📋 Copy
              </button>
            </div>

            <div style={styles.strengthSection}>
              <div style={styles.strengthHeader}>
                <span>Key Strength:</span>
                <span style={{...styles.strengthLevel, color: getStrengthColor(generatedKey.strength?.level)}}>
                  {generatedKey.strength?.level?.toUpperCase()}
                </span>
              </div>
              <div style={styles.strengthBar}>
                <div 
                  style={{
                    ...styles.strengthFill,
                    width: getStrengthBar(generatedKey.strength?.entropy),
                    background: getStrengthColor(generatedKey.strength?.level)
                  }}
                />
              </div>
              <div style={styles.entropyScore}>
                Entropy: {generatedKey.strength?.entropy?.toFixed(1)}%
              </div>

              {generatedKey.strength?.recommendations?.length > 0 && (
                <div style={styles.recommendations}>
                  <strong>Recommendations:</strong>
                  <ul style={styles.recList}>
                    {generatedKey.strength.recommendations.map((rec, i) => (
                      <li key={i} style={styles.recItem}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Key Validation Section */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Validate & Analyze Key</h3>
        <div style={styles.formGroup}>
          <label style={styles.label}>Enter Key:</label>
          <input
            type="text"
            inputMode="numeric"
            value={keyToValidate}
            onChange={(e) => {
              setKeyToValidate(e.target.value);
              setValidationResult(null);
            }}
            placeholder="e.g., 998844"
            style={styles.input}
          />
        </div>

        <button onClick={handleValidateKey} style={styles.button}>
          ✓ Validate Key
        </button>

        {validationResult && (
          <div style={styles.resultCard}>
            {validationResult.validation?.valid ? (
              <div>
                <div style={{color: '#16a34a', marginBottom: '12px'}}>
                  ✓ Key format is valid
                </div>

                <div style={styles.strengthSection}>
                  <div style={styles.strengthHeader}>
                    <span>Key Strength:</span>
                    <span style={{...styles.strengthLevel, color: getStrengthColor(validationResult.strength?.level)}}>
                      {validationResult.strength?.level?.toUpperCase()}
                    </span>
                  </div>
                  <div style={styles.strengthBar}>
                    <div 
                      style={{
                        ...styles.strengthFill,
                        width: getStrengthBar(validationResult.strength?.entropy),
                        background: getStrengthColor(validationResult.strength?.level)
                      }}
                    />
                  </div>
                  <div style={styles.entropyScore}>
                    Entropy: {validationResult.strength?.entropy?.toFixed(1)}%
                  </div>

                  {validationResult.strength?.recommendations?.length > 0 && (
                    <div style={styles.recommendations}>
                      <strong>Recommendations:</strong>
                      <ul style={styles.recList}>
                        {validationResult.strength.recommendations.map((rec, i) => (
                          <li key={i} style={styles.recItem}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div style={{color: '#dc2626'}}>
                ✗ {validationResult.validation?.error}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Key Statistics */}
      {stats && (
        <div style={styles.statsSection}>
          <h3 style={styles.sectionTitle}>Key Usage Statistics</h3>
          <div style={styles.statsGrid}>
            <div style={styles.statCard}>
              <div style={styles.statValue}>{stats.total_keys || 0}</div>
              <div style={styles.statLabel}>Total Keys Used</div>
            </div>
            <div style={styles.statCard}>
              <div style={styles.statValue}>{stats.total_uses || 0}</div>
              <div style={styles.statLabel}>Total Uses</div>
            </div>
            <div style={styles.statCard}>
              <div style={styles.statValue}>{stats.avg_uses?.toFixed(1) || 0}</div>
              <div style={styles.statLabel}>Avg Uses/Key</div>
            </div>
            <div style={styles.statCard}>
              <div style={styles.statValue}>{stats.most_used || 0}</div>
              <div style={styles.statLabel}>Most Used</div>
            </div>
          </div>
        </div>
      )}

      {/* Key History */}
      <div style={styles.section}>
        <h3 style={styles.sectionTitle}>Key Usage History</h3>
        {loading ? (
          <div style={styles.loading}>Loading...</div>
        ) : keyHistory.length === 0 ? (
          <div style={styles.emptyState}>No keys recorded yet</div>
        ) : (
          <div style={styles.tableContainer}>
            <table style={styles.table}>
              <thead>
                <tr style={styles.headerRow}>
                  <th style={styles.headerCell}>Key Name</th>
                  <th style={styles.headerCell}>Fingerprint</th>
                  <th style={styles.headerCell}>Uses</th>
                  <th style={styles.headerCell}>Created</th>
                  <th style={styles.headerCell}>Last Used</th>
                </tr>
              </thead>
              <tbody>
                {keyHistory.map((key) => (
                  <tr key={key.id} style={styles.bodyRow}>
                    <td style={styles.bodyCell}>{key.key_name}</td>
                    <td style={{...styles.bodyCell, fontFamily: 'monospace', fontSize: '12px'}}>
                      {key.key_fingerprint}
                    </td>
                    <td style={styles.bodyCell}>{key.usage_count}</td>
                    <td style={{...styles.bodyCell, fontSize: '12px', whiteSpace: 'nowrap'}}>
                      {formatDate(key.created_at)}
                    </td>
                    <td style={{...styles.bodyCell, fontSize: '12px', whiteSpace: 'nowrap'}}>
                      {key.last_used_at ? formatDate(key.last_used_at) : 'Never'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

const styles = {
  container: {
    padding: '24px',
    maxWidth: '900px'
  },
  heading: {
    fontSize: '24px',
    fontWeight: '600',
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
  section: {
    background: '#f8fafc',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '20px',
    marginBottom: '20px'
  },
  sectionTitle: {
    fontSize: '16px',
    fontWeight: '600',
    marginBottom: '16px',
    color: '#1e293b'
  },
  formGroup: {
    marginBottom: '16px'
  },
  label: {
    display: 'block',
    fontSize: '14px',
    fontWeight: '500',
    marginBottom: '8px',
    color: '#1e293b'
  },
  input: {
    width: '100%',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '10px 12px',
    fontSize: '14px',
    fontFamily: 'monospace',
    boxSizing: 'border-box'
  },
  inputGroup: {
    display: 'flex',
    gap: '16px',
    alignItems: 'center'
  },
  slider: {
    flex: 1,
    height: '6px',
    borderRadius: '3px'
  },
  lengthDisplay: {
    fontSize: '14px',
    fontWeight: '500',
    minWidth: '80px'
  },
  button: {
    background: '#1e40af',
    color: 'white',
    padding: '10px 20px',
    borderRadius: '6px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500'
  },
  resultCard: {
    background: 'white',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '16px',
    marginTop: '12px'
  },
  resultLabel: {
    fontSize: '12px',
    fontWeight: '600',
    color: '#64748b',
    marginBottom: '8px'
  },
  keyDisplay: {
    display: 'flex',
    gap: '8px',
    marginBottom: '16px'
  },
  keyInput: {
    flex: 1,
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '10px 12px',
    fontSize: '14px',
    fontFamily: 'monospace',
    backgroundColor: '#f1f5f9'
  },
  copyButton: {
    background: '#1e40af',
    color: 'white',
    padding: '10px 16px',
    borderRadius: '6px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: '500',
    whiteSpace: 'nowrap'
  },
  strengthSection: {
    paddingTop: '12px',
    borderTop: '1px solid #e2e8f0'
  },
  strengthHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px',
    fontSize: '13px',
    fontWeight: '500'
  },
  strengthLevel: {
    fontWeight: '700'
  },
  strengthBar: {
    background: '#e2e8f0',
    borderRadius: '4px',
    height: '8px',
    overflow: 'hidden',
    marginBottom: '8px'
  },
  strengthFill: {
    height: '100%',
    borderRadius: '4px',
    transition: 'width 0.3s ease'
  },
  entropyScore: {
    fontSize: '12px',
    color: '#64748b',
    marginBottom: '12px'
  },
  recommendations: {
    background: '#f1f5f9',
    borderRadius: '4px',
    padding: '8px 12px',
    fontSize: '12px'
  },
  recList: {
    margin: '4px 0 0 20px',
    paddingLeft: '0'
  },
  recItem: {
    marginBottom: '4px'
  },
  statsSection: {
    marginBottom: '20px'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
    gap: '12px'
  },
  statCard: {
    background: 'white',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '12px',
    textAlign: 'center'
  },
  statValue: {
    fontSize: '20px',
    fontWeight: '700',
    color: '#1e40af',
    marginBottom: '4px'
  },
  statLabel: {
    fontSize: '11px',
    color: '#64748b',
    fontWeight: '500'
  },
  tableContainer: {
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    overflow: 'auto'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '13px'
  },
  headerRow: {
    background: '#f1f5f9',
    borderBottom: '2px solid #cbd5e1'
  },
  headerCell: {
    padding: '10px',
    textAlign: 'left',
    fontWeight: '600',
    color: '#1e293b'
  },
  bodyRow: {
    borderBottom: '1px solid #e2e8f0'
  },
  bodyCell: {
    padding: '10px',
    color: '#475569'
  },
  emptyState: {
    padding: '24px',
    textAlign: 'center',
    color: '#94a3b8'
  },
  loading: {
    padding: '24px',
    textAlign: 'center',
    color: '#64748b'
  }
};
