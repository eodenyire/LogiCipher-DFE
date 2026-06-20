import React, { useState, useEffect } from 'react';
import { getRequest } from '../api';

export default function History() {
  const [history, setHistory] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: '',
    operationType: ''
  });
  const [page, setPage] = useState(0);

  useEffect(() => {
    loadHistory();
  }, [filters, page]);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams({
        limit: 20,
        offset: page * 20
      });
      
      const response = await getRequest(`/api/v1/history?${query}`);
      setHistory(response.data.history || []);
      setStats(response.data.stats || {});
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      const response = await getRequest('/api/v1/history/export/csv');
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `encryption-history-${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError('Failed to export history');
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + sizes[i];
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'success': return '#16a34a';
      case 'failed': return '#dc2626';
      case 'pending': return '#ea580c';
      default: return '#64748b';
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'success': return '✓';
      case 'failed': return '✗';
      case 'pending': return '⏳';
      default: return '•';
    }
  };

  if (loading && history.length === 0) {
    return (
      <div style={styles.container}>
        <h2 style={styles.heading}>📊 Encryption History</h2>
        <div style={styles.loading}>Loading history...</div>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      <h2 style={styles.heading}>📊 Encryption History & Analytics</h2>
      
      {error && <div style={styles.error}>{error}</div>}

      {/* Statistics Cards */}
      {stats && (
        <div style={styles.statsGrid}>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.total_operations || 0}</div>
            <div style={styles.statLabel}>Total Operations</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.successful || 0}</div>
            <div style={styles.statLabel}>Successful</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.failed || 0}</div>
            <div style={styles.statLabel}>Failed</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.avg_processing_time?.toFixed(0) || 0}ms</div>
            <div style={styles.statLabel}>Avg Time</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{formatBytes(stats.total_bytes_processed || 0)}</div>
            <div style={styles.statLabel}>Total Data</div>
          </div>
          <div style={styles.statCard}>
            <div style={styles.statValue}>{stats.unique_keys_used || 0}</div>
            <div style={styles.statLabel}>Unique Keys</div>
          </div>
        </div>
      )}

      {/* Filters & Export */}
      <div style={styles.controls}>
        <div style={styles.filterGroup}>
          <select 
            value={filters.status} 
            onChange={(e) => { setFilters({...filters, status: e.target.value}); setPage(0); }}
            style={styles.select}
          >
            <option value="">All Status</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="pending">Pending</option>
          </select>

          <select 
            value={filters.operationType} 
            onChange={(e) => { setFilters({...filters, operationType: e.target.value}); setPage(0); }}
            style={styles.select}
          >
            <option value="">All Operations</option>
            <option value="encrypt">Encrypt</option>
            <option value="decrypt">Decrypt</option>
            <option value="batch_encrypt">Batch Encrypt</option>
            <option value="batch_decrypt">Batch Decrypt</option>
          </select>
        </div>

        <button onClick={handleExport} style={styles.exportButton}>
          ⬇️ Export as CSV
        </button>
      </div>

      {/* History Table */}
      <div style={styles.tableContainer}>
        {history.length === 0 ? (
          <div style={styles.emptyState}>
            No operations recorded yet. Start encrypting or decrypting files to see history.
          </div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr style={styles.headerRow}>
                <th style={styles.headerCell}>Status</th>
                <th style={styles.headerCell}>Operation</th>
                <th style={styles.headerCell}>File Name</th>
                <th style={styles.headerCell}>Size</th>
                <th style={styles.headerCell}>Key</th>
                <th style={styles.headerCell}>Time (ms)</th>
                <th style={styles.headerCell}>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {history.map((item) => (
                <tr key={item.id} style={styles.bodyRow}>
                  <td style={{...styles.bodyCell, color: getStatusColor(item.status)}}>
                    {getStatusIcon(item.status)} {item.status}
                  </td>
                  <td style={styles.bodyCell}>{item.operation_type}</td>
                  <td style={{...styles.bodyCell, fontFamily: 'monospace', fontSize: '12px'}}>
                    {item.file_name}
                  </td>
                  <td style={styles.bodyCell}>{formatBytes(item.file_size || 0)}</td>
                  <td style={{...styles.bodyCell, fontSize: '12px', fontFamily: 'monospace'}}>
                    {item.key_fingerprint}
                  </td>
                  <td style={styles.bodyCell}>{item.processing_time_ms || 0}</td>
                  <td style={{...styles.bodyCell, fontSize: '12px', whiteSpace: 'nowrap'}}>
                    {formatDate(item.created_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {history.length > 0 && (
        <div style={styles.pagination}>
          <button 
            onClick={() => setPage(Math.max(0, page - 1))} 
            disabled={page === 0}
            style={{...styles.paginationButton, ...(page === 0 ? styles.disabled : {})}}
          >
            ← Previous
          </button>
          <span style={styles.pageInfo}>Page {page + 1}</span>
          <button 
            onClick={() => setPage(page + 1)} 
            disabled={history.length < 20}
            style={{...styles.paginationButton, ...(history.length < 20 ? styles.disabled : {})}}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}

const styles = {
  container: {
    padding: '24px',
    maxWidth: '1200px'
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
  loading: {
    textAlign: 'center',
    padding: '40px',
    color: '#64748b'
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
    gap: '16px',
    marginBottom: '24px'
  },
  statCard: {
    background: '#f8fafc',
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    padding: '16px',
    textAlign: 'center'
  },
  statValue: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1e40af',
    marginBottom: '4px'
  },
  statLabel: {
    fontSize: '12px',
    color: '#64748b',
    fontWeight: '500'
  },
  controls: {
    display: 'flex',
    gap: '16px',
    marginBottom: '24px',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap'
  },
  filterGroup: {
    display: 'flex',
    gap: '12px'
  },
  select: {
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    padding: '8px 12px',
    fontSize: '14px',
    backgroundColor: 'white'
  },
  exportButton: {
    background: '#16a34a',
    color: 'white',
    padding: '8px 16px',
    borderRadius: '6px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500'
  },
  tableContainer: {
    border: '1px solid #cbd5e1',
    borderRadius: '8px',
    overflow: 'auto',
    marginBottom: '16px'
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '14px'
  },
  headerRow: {
    background: '#f1f5f9',
    borderBottom: '2px solid #cbd5e1'
  },
  headerCell: {
    padding: '12px',
    textAlign: 'left',
    fontWeight: '600',
    color: '#1e293b'
  },
  bodyRow: {
    borderBottom: '1px solid #e2e8f0',
    '&:hover': { background: '#f8fafc' }
  },
  bodyCell: {
    padding: '12px',
    color: '#475569'
  },
  emptyState: {
    padding: '40px',
    textAlign: 'center',
    color: '#94a3b8'
  },
  pagination: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '16px'
  },
  paginationButton: {
    padding: '8px 16px',
    border: '1px solid #cbd5e1',
    borderRadius: '6px',
    background: 'white',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: '500'
  },
  disabled: {
    background: '#f1f5f9',
    cursor: 'not-allowed',
    color: '#cbd5e1'
  },
  pageInfo: {
    color: '#64748b',
    fontSize: '14px'
  }
};
