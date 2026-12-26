import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';

export default function History() {
  const { historyState, themeState } = useContext(AppContext);
  const { styles } = themeState;
  const { history, setHistory } = historyState;

  const clearHistory = () => {
    setHistory([]);
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleString();
  };

  return (
    <div className={`${styles.main} ${styles.listPage}`}>
      <h1 className={styles.titl}>History</h1>
      {history.length === 0 ? (
        <p className={styles.emptyText}>No downloads yet. Completed downloads will appear here.</p>
      ) : (
        <>
          <div className={styles.historyActions}>
            <button onClick={clearHistory} className={styles.clearBtn}>
              Clear History
            </button>
          </div>
          <div className={styles.historyList}>
            {history.map((item, idx) => (
              <div key={idx} className={styles.historyCard}>
                {/* Status icon */}
                <span className={styles.historyIcon}>
                  {item.status === 'done' ? '✓' : '✗'}
                </span>

                {/* File info */}
                <div className={styles.historyInfo}>
                  <div className={styles.itemTitle}>
                    {item.filename || 'Unknown File'}
                  </div>
                  <div className={styles.historyDate}>
                    {formatDate(item.timestamp)}
                  </div>
                  {item.status === 'error' && item.error && (
                    <div className={styles.historyError}>
                      {item.error}
                    </div>
                  )}
                </div>

                {/* Status pill */}
                <span className={`${styles.statusPill} ${item.status === 'done' ? styles.done : styles.error}`}>
                  {item.status === 'done' ? 'DONE' : 'FAILED'}
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
