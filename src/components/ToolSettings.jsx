import React, { useContext, useEffect } from 'react';
import { AppContext } from '../context/AppContext';
import ToolNotice from './ToolNotice';
import ToolProgress from './ToolProgress';
import { toolNames } from './toolNames';

const sources = [
  { id: 'app', name: 'App tools', description: 'Copies that My Tube downloads and keeps for itself.' },
  { id: 'system', name: 'System tools', description: 'Programs installed on this computer. yt-dlp is installed with pip if missing.' },
];

export default function ToolSettings() {
  const { themeState, toolsState } = useContext(AppContext);
  const { styles } = themeState;
  const { source, setSource, status, refresh, installing, updating, install, update, message } = toolsState;

  // Pick up anything installed since the app started
  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <fieldset className={`${styles.settingGroup} ${styles.toolSection}`}>
      <legend className={styles.settingLabel}>Tool source</legend>
      <div className={styles.themeOptions}>
        {sources.map((option) => (
          <label key={option.id} className={styles.themeOption}>
            <input
              type="radio"
              name="toolSource"
              value={option.id}
              checked={source === option.id}
              onChange={() => setSource(option.id)}
              className={styles.themeRadio}
            />
            <span>
              <span className={styles.themeName}>{option.name}</span>
              <span className={styles.themeDescription}>{option.description}</span>
            </span>
          </label>
        ))}
      </div>

      <ToolNotice />

      {status && (
        <div className={styles.downloaderCard}>
          {sources.map((option) => (
            <div key={option.id} className={styles.meta}>
              <h2>{option.name}{status.active === option.id ? ' (in use)' : ''}</h2>
              <ul className={styles.toolList}>
                {Object.entries(status[option.id].tools).map(([name, found]) => (
                  <li key={name}>
                    {found ? '✓' : '✗'} {toolNames[name]}
                    {name === 'ytdlp' && status[option.id].version ? ` ${status[option.id].version}` : ''}
                    {found ? '' : ' (missing)'}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <ToolProgress />

          <div className={styles.toolActions}>
            <button onClick={install} disabled={installing || status.app.ready || !status.supported} className={styles.dlBtn}>
              {installing ? 'Downloading...' : status.app.ready ? 'App tools installed' : 'Download app tools'}
            </button>
            <button onClick={update} disabled={updating || installing || !status.app.tools.ytdlp} className={styles.clearBtn}>
              {updating ? 'Updating...' : 'Update yt-dlp'}
            </button>
          </div>
          {message && <div className={styles.doneBanner}>{message}</div>}
        </div>
      )}
    </fieldset>
  );
}
