import React, { useState, useEffect, useContext } from 'react';
import { AppContext } from '../context/AppContext';

export default function PlaylistCard({ videoInfo }) {
  const [format, setFormat] = useState(videoInfo.formats[0]?.id || 'bestvideo[height<=1080]+bestaudio/best');
  
  const { homeState, queueState, historyState, themeState, toolsState } = useContext(AppContext);
  const { styles } = themeState;
  const { activeJobId, setActiveJobId, downloadFetchId, setDownloadFetchId, fID, setFID } = homeState;
  const { queue, setQueue } = queueState;
  const { history } = historyState;

  useEffect(() => {
    setFormat(videoInfo.formats[0]?.id || 'bestvideo[height<=1080]+bestaudio/best');
  }, [videoInfo]);

  const startDownload = async () => {
    const jId = `playlist_${Date.now()}`;
    setActiveJobId(jId);
    setDownloadFetchId(fID);
    
    // Add placeholder to queue immediately so it shows up as active
    setQueue(prev => ({
      ...prev,
      [jId]: { status: 'downloading', progress: 0, filename: `Playlist: ${videoInfo.title}`, log: 'Starting concurrent downloads...' }
    }));
    
    try {
      const res = await window.electronAPI.startDownload({ 
        url: videoInfo.webpage_url, 
        format, 
        jobId: jId, 
        isPlaylist: true,
        toolSource: toolsState.source
      });
      if (res.error) {
         console.error(res.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Derive state from global context
  // Note: For playlists, the sub-jobs are spawned as `jobId_0`, `jobId_1`, etc.
  // The main `jobId` itself might also receive events (like 'done' when the whole playlist finishes)
  // Let's check if the main jobId is in the queue, or if any sub-job is in the queue.
  const jobBelongsToThisFetch = downloadFetchId === fID;
  const isDownloading = jobBelongsToThisFetch && Object.keys(queue).some(k => k.startsWith(activeJobId));
  const isDone = jobBelongsToThisFetch && history.some(h => h.jobId === activeJobId && h.status === 'done');
  const isError = jobBelongsToThisFetch && history.some(h => h.jobId === activeJobId && h.status === 'error');

  return (
    <div className={styles.downloaderCard}>
      <div className={styles.infoRow}>
        <div className={`${styles.thumbPlaceholder} ${styles.playlistThumb}`}>
           <span className={styles.emoji}>🗂️</span>
           <span className={styles.playlistThumbLabel}>Playlist</span>
        </div>
        <div className={styles.meta}>
          <h2>{videoInfo.title}</h2>
          <p><span className={styles.emoji}>↑ </span>{videoInfo.uploader}</p>
          <p><span className={styles.emoji}>📺 </span>{videoInfo.entriesCount} Items</p>
        </div>
      </div>
      
      <div className={styles.formatSec}>
        <select value={format} onChange={(e) => setFormat(e.target.value)} className={styles.formatSelect}>
          {videoInfo.formats.map(f => (
            <option key={f.id} value={f.id}>{f.label}</option>
          ))}
        </select>
        <button onClick={startDownload} disabled={isDownloading || isDone || !toolsState.status?.active} className={styles.dlBtn}>
          {isDownloading ? 'Downloading...' : isDone ? 'Downloaded' : 'Download All'}
        </button>
      </div>

      {isDownloading && (
        <div className={styles.progressWrap}>
          <div className={`${styles.progressText} ${styles.progressNote}`}>
            <span>
              <span className={`${styles.statusDot} ${styles.downloading}`}></span>
              Downloading playlist concurrently. Check the Queue tab for detailed progress.
            </span>
          </div>
        </div>
      )}
      
      {isDone && (
        <div className={styles.progressWrap}>
          <div className={styles.doneBanner}>✓ Playlist download complete</div>
        </div>
      )}

      {isError && (
        <div className={styles.progressWrap}>
           <div className={styles.errorBanner}>✗ Failed to download playlist</div>
        </div>
      )}
    </div>
  );
}
