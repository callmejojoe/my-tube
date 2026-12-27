import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { toolNames } from './toolNames';

export default function ToolProgress() {
  const { themeState, toolsState } = useContext(AppContext);
  const { styles } = themeState;
  const { installing, progress, error } = toolsState;

  return (
    <>
      {installing && (
        <div className={styles.progressWrap}>
          <div className={styles.progressBarBg}>
            <div className={styles.progressBarFill} style={{ width: `${progress?.percent || 0}%` }}></div>
          </div>
          <div className={styles.progressText}>
            <span>
              {progress
                ? `Downloading ${toolNames[progress.name]} (${progress.index} of ${progress.total})`
                : 'Starting download...'}
            </span>
            <span>{progress?.percent || 0}%</span>
          </div>
        </div>
      )}
      {error && <div className={styles.errorBanner}>✗ {error}</div>}
    </>
  );
}
