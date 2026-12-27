import React, { useContext, useEffect } from 'react';
import DownloaderCard from './DownloaderCard';
import PlaylistCard from './PlaylistCard';
import ToolNotice from './ToolNotice';
import { AppContext } from '../context/AppContext';

export default function Home() {
  const { homeState, themeState, toolsState } = useContext(AppContext);
  const ready = !!toolsState.status?.active;
  const { styles } = themeState;
  const { url, setUrl, videoInfo, setVideoInfo, loadingInfo, setLoadingInfo, globalError, setGlobalError, fID, setFID } = homeState;

  useEffect(() => {
    const removeListener = window.electronAPI.onYtDlpError((msg) => {
      setGlobalError(msg);
    });
    return () => removeListener();
  }, []);

  const handleFetch = async () => {
    if (!url.trim() || !ready) return;
    setLoadingInfo(true);
    setGlobalError('');
    setVideoInfo(null);
    try {
      const info = await window.electronAPI.fetchInfo({ url: url.trim(), toolSource: toolsState.source });
      if (info.error) {
        setGlobalError(info.error);
      } else {
        setVideoInfo(info);
        const dID = Date.now().toString(); //create an Id for every fetched url to update the download button
        setFID(dID);
        console.log(dID);
      }
    } catch (e) {
      setGlobalError('Failed to fetch info: ' + e.message);
    }
    setLoadingInfo(false);
    toolsState.refresh(); // System mode may have just pip-installed yt-dlp
  };

  return (
    <div className={styles.main}>
      <h1 className={styles.titl}>My Tube</h1>

      <div className={styles.urlsec}>
        <input
          type="text"
          className={styles.urlbox}
          placeholder="paste yt url tehe"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleFetch()}
        />
        <span className={styles.fetchit}>
          <button onClick={handleFetch} disabled={loadingInfo || !ready}>
            {loadingInfo ? 'Fetching...' : 'Fetch boi'}
          </button>
        </span>
      </div>

      <ToolNotice />

      {globalError && <div className={styles.globalError}>{globalError}</div>}

      {videoInfo && (
        videoInfo.isPlaylist ? (
          <PlaylistCard videoInfo={videoInfo} />
        ) : (
          <DownloaderCard videoInfo={videoInfo} />
        )
      )}

    </div>
  );
}
