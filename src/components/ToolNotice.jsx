import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';

// Says when the chosen tool source isn't the one being used
export default function ToolNotice() {
  const { themeState, toolsState } = useContext(AppContext);
  const { styles } = themeState;
  const { source, status } = toolsState;

  if (!status || status.active === source) return null;

  let text = 'No usable yt-dlp found. Go to Settings to download the app tools.';
  if (status.active === 'system') text = 'App tools are not installed, using system tools.';
  if (status.active === 'app') text = 'System yt-dlp is not available, using app tools.';

  return <p className={styles.toolNotice} role="status">{text}</p>;
}
