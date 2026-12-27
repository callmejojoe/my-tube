import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';
import ToolProgress from './ToolProgress';

// Shown in place of Home on first launch
export default function ToolSetup() {
  const { themeState, toolsState } = useContext(AppContext);
  const { styles } = themeState;
  const { installing, error, install, skipSetup } = toolsState;

  return (
    <div className={styles.main}>
      <h1 className={styles.titl}>My Tube</h1>

      <div className={styles.downloaderCard}>
        <div className={styles.meta}>
          <h2>One-time setup</h2>
          <p>
            My Tube needs yt-dlp, ffmpeg, ffprobe and Deno. It can download its own copies
            (about 150 MB). You can also skip this and do it later in Settings.
          </p>
        </div>

        <ToolProgress />

        <div className={styles.toolActions}>
          <button onClick={install} disabled={installing} className={styles.dlBtn}>
            {installing ? 'Downloading...' : error ? 'Retry' : 'Download'}
          </button>
          <button onClick={skipSetup} disabled={installing} className={styles.clearBtn}>
            Skip
          </button>
        </div>
      </div>
    </div>
  );
}
