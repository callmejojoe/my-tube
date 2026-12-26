import React, { useContext } from 'react';
import { AppContext } from '../context/AppContext';

export default function Sidebar({ page, setPage }) {
  const { styles } = useContext(AppContext).themeState;
  const btnClass = (name) => page === name ? `${styles.sidebarBtn} ${styles.active}` : styles.sidebarBtn;

  return (
    <div className={styles.sidebar}>
      <button onClick={() => setPage('home')} className={btnClass('home')}>Home</button>
      <button onClick={() => setPage('queue')} className={btnClass('queue')}>Queue</button>
      <button onClick={() => setPage('history')} className={btnClass('history')}>History</button>
      <button onClick={() => setPage('settings')} className={btnClass('settings')}>Settings</button>
    </div>
  );
}
