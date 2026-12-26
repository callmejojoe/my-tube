import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';

export default function Queue() {
  const { queueState, themeState } = useContext(AppContext);
  const { styles } = themeState;
  const { queue } = queueState;
  
  const jobs = Object.entries(queue);

  return (
    <div className={`${styles.main} ${styles.listPage}`}>
      <h1 className={styles.titl}>Queue</h1>
      {jobs.length === 0 ? (
        <p className={styles.emptyText}>No active downloads. Start one from the Home page.</p>
      ) : (
        <div className={styles.jobList}>
          {jobs.map(([jobId, job]) => (
            <div key={jobId} className={styles.jobCard}>
              {/* Filename / Title */}
              <div className={styles.jobTitleRow}>
                <span className={`${styles.statusDot} ${styles[job.status] || styles.downloading}`}></span>
                <span className={styles.itemTitle}>
                  {job.filename || 'Downloading...'}
                </span>
              </div>

              {/* Progress Bar */}
              <div className={styles.progressBarBg}>
                <div className={styles.progressBarFill} style={{ width: `${job.progress || 0}%` }}></div>
              </div>

              {/* Progress % + status */}
              <div className={styles.progressText}>
                <span className={styles.jobLog}>
                  {job.log || 'Starting...'}
                </span>
                <span className={styles.jobPercent}>{Math.round(job.progress || 0)}%</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
