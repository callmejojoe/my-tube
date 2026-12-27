import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';

export default function DownloaderCard({ videoInfo }) {
  const [format, setFormat] = useState(videoInfo.formats[0]?.id || 'best');

  const { queueState, homeState, historyState, themeState, toolsState } = useContext(AppContext);
  const { styles } = themeState;
  const { queue, setQueue } = queueState;
  const { history } = historyState;
  const { activeJobId, setActiveJobId, downloadFetchId, setDownloadFetchId, fID, setFID } = homeState;

  useEffect(() => {
    setFormat(videoInfo.formats[0]?.id || 'best');
    // We intentionally DO NOT reset activeJobId here so it persists if the user navigates away and back.
  }, [videoInfo]);

  const startDownload = async () => {
    const jId = Date.now().toString();
    setActiveJobId(jId);
    setDownloadFetchId(fID)

    // Seed the queue immediately so it shows up in the Queue page right away
    setQueue(prev => ({
      ...prev,
      [jId]: { status: 'downloading', progress: 0, filename: videoInfo.title, log: 'Starting download...' }
    }));

    try {
      await window.electronAPI.startDownload({ url: videoInfo.webpage_url, format, jobId: jId, toolSource: toolsState.source });
    } catch (err) {
      console.error(err);
    }
  };

  const jobBelongsToThisFetch = downloadFetchId === fID // checks if the job id belongs to this fetch id so that the correct download updates 

  const activeJob = jobBelongsToThisFetch ? queue[activeJobId] : null;
  const historyJob = jobBelongsToThisFetch ? history.find(h => h.jobId === activeJobId) : null;


  // Derive state from global context
  // const activeJob = queue[activeJobId];
  // const historyJob = history.find(h => h.jobId === activeJobId);

  const isDownloading = !!activeJob;
  const isDone = historyJob && historyJob.status === 'done';
  const realDone = isDone && jobBelongsToThisFetch
  const isError = historyJob && historyJob.status === 'error';

  return (
    <div className={styles.downloaderCard}>
      <div className={styles.infoRow}>
        {videoInfo.thumbnail ? (
          <img src={videoInfo.thumbnail} alt="Thumbnail" className={styles.thumb} />
        ) : (
          <div className={styles.thumbPlaceholder}><span className={styles.emoji}>🎬</span></div>
        )}
        <div className={styles.meta}>
          <h2>{videoInfo.title}</h2>
          <p><span className={styles.emoji}>↑ </span>{videoInfo.uploader}</p>
          <p><span className={styles.emoji}>⏱ </span>{videoInfo.duration}</p>
        </div>
      </div>

      <div className={styles.formatSec}>
        <select value={format} onChange={(e) => setFormat(e.target.value)} className={styles.formatSelect}>
          {videoInfo.formats.map(f => (
            <option key={f.id} value={f.id}>{f.label}</option>
          ))}
        </select>
        <button onClick={startDownload} disabled={isDownloading || realDone || !toolsState.status?.active} className={styles.dlBtn}>
          {isDownloading ? 'Downloading...' : realDone ? 'Downloaded' : 'Download'}
        </button>
      </div>

      {isDownloading && (
        <div className={styles.progressWrap}>
          <div className={styles.progressBarBg}>
            <div className={styles.progressBarFill} style={{ width: `${activeJob.progress || 0}%` }}></div>
          </div>
          <div className={styles.progressText}>
            <span>
              <span className={`${styles.statusDot} ${styles.downloading}`}></span>
              Downloading...
            </span>
            <span>{Math.round(activeJob.progress || 0)}%</span>
          </div>

          <div className={styles.logBox}>
            <div>{activeJob.log || 'Starting download...'}</div>
          </div>
        </div>
      )}

      {isDone && (
        <div className={styles.progressWrap}>
          <div className={styles.doneBanner}>✓ Download complete — saved to ~/Downloads/Mytube/</div>
        </div>
      )}

      {isError && (
        <div className={styles.progressWrap}>
          <div className={styles.errorBanner}>✗ {historyJob?.error || 'Download failed.'}</div>
        </div>
      )}
    </div>
  );
}
