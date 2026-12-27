import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { themes } from '../themes/themeManager';
import ToolSettings from './ToolSettings';

export default function Settings() {
  const { themeId, setThemeId, styles } = useContext(AppContext).themeState;

  return (
    <div className={styles.main}>
      <h1 className={styles.titl}>Settings</h1>

      <fieldset className={styles.settingGroup}>
        <legend className={styles.settingLabel}>Theme</legend>
        <div className={styles.themeOptions}>
          {themes.map((theme) => (
            <label key={theme.id} className={styles.themeOption}>
              <input
                type="radio"
                name="theme"
                value={theme.id}
                checked={themeId === theme.id}
                onChange={() => setThemeId(theme.id)}
                className={styles.themeRadio}
              />
              <span>
                <span className={styles.themeName}>{theme.name}</span>
                <span className={styles.themeDescription}>{theme.description}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <ToolSettings />
    </div>
  );
}
