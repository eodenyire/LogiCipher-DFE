import React, { useState } from 'react';
import Sender from '../components/Sender';
import Receiver from '../components/Receiver';
import History from '../components/History';
import KeyManager from '../components/KeyManager';

export default function Dashboard({ user, onLogout }) {
  const [activeTab, setActiveTab] = useState('sender');

  return (
    <div>
      <div style={styles.header}>
        <div style={styles.headerContent}>
          <div>
            <h1>📦 LogiCipher Gateway</h1>
            <p style={styles.subtitle}>Secure Multi-Tenant Cryptographic Processing</p>
          </div>
          <div style={styles.userSection}>
            <div style={styles.userInfo}>
              <div style={styles.userName}>{user.fullName || user.email}</div>
              <div style={styles.userEmail}>{user.email}</div>
            </div>
            <button onClick={onLogout} style={styles.logoutButton}>
              Logout
            </button>
          </div>
        </div>
      </div>

      <div style={styles.container}>
        <div style={styles.tabs}>
          <button
            onClick={() => setActiveTab('sender')}
            style={{
              ...styles.tab,
              ...(activeTab === 'sender' ? styles.tabActive : {})
            }}
          >
            📤 Sender
          </button>
          <button
            onClick={() => setActiveTab('receiver')}
            style={{
              ...styles.tab,
              ...(activeTab === 'receiver' ? styles.tabActive : {})
            }}
          >
            📥 Receiver
          </button>
          <button
            onClick={() => setActiveTab('history')}
            style={{
              ...styles.tab,
              ...(activeTab === 'history' ? styles.tabActive : {})
            }}
          >
            📊 History
          </button>
          <button
            onClick={() => setActiveTab('keys')}
            style={{
              ...styles.tab,
              ...(activeTab === 'keys' ? styles.tabActive : {})
            }}
          >
            🔑 Keys
          </button>
        </div>

        <div style={styles.content}>
          {activeTab === 'sender' && <Sender />}
          {activeTab === 'receiver' && <Receiver />}
          {activeTab === 'history' && <History />}
          {activeTab === 'keys' && <KeyManager />}
        </div>
      </div>
    </div>
  );
}

const styles = {
  header: {
    background: 'linear-gradient(135deg, #1e40af 0%, #1e3a8a 100%)',
    color: 'white',
    padding: '24px 0',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
  },
  headerContent: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '0 20px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  subtitle: {
    margin: '4px 0 0 0',
    fontSize: '14px',
    opacity: 0.9
  },
  userSection: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px'
  },
  userInfo: {
    textAlign: 'right'
  },
  userName: {
    fontWeight: '500',
    fontSize: '14px'
  },
  userEmail: {
    fontSize: '13px',
    opacity: 0.8
  },
  logoutButton: {
    background: 'rgba(255, 255, 255, 0.2)',
    color: 'white',
    padding: '8px 16px',
    borderRadius: '6px',
    border: 'none',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'background 0.2s'
  },
  container: {
    maxWidth: '1200px',
    margin: '0 auto',
    padding: '40px 20px'
  },
  tabs: {
    display: 'flex',
    gap: '12px',
    marginBottom: '24px',
    borderBottom: '1px solid #e2e8f0'
  },
  tab: {
    background: 'none',
    border: 'none',
    padding: '12px 16px',
    fontSize: '16px',
    fontWeight: '500',
    cursor: 'pointer',
    color: '#64748b',
    borderBottom: '2px solid transparent',
    transition: 'all 0.2s'
  },
  tabActive: {
    color: '#1e40af',
    borderBottomColor: '#1e40af'
  },
  content: {
    background: 'white',
    borderRadius: '8px',
    padding: '32px',
    boxShadow: '0 1px 3px rgba(0, 0, 0, 0.05)'
  }
};
