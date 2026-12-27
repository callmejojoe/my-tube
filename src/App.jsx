import React, { useContext, useState } from 'react';
import Sidebar from './components/Sidebar';
import Home from './components/Home';
import Queue from './components/Queue';
import History from './components/History';
import Settings from './components/Settings';
import ToolSetup from './components/ToolSetup';
import './index.css';
import { AppContext, AppProvider } from './context/AppContext';

function Layout() {
  const [currentPage, setCurrentPage] = useState('home');
  const { themeState, toolsState } = useContext(AppContext);
  const { styles } = themeState;

  return (
    <div className={styles.appContainer}>
      <Sidebar page={currentPage} setPage={setCurrentPage} />
      <div className={styles.contentContainer}>
        {currentPage === 'home' && (toolsState.showSetup ? <ToolSetup /> : <Home />)}
        {currentPage === 'queue' && <Queue />}
        {currentPage === 'history' && <History />}
        {currentPage === 'settings' && <Settings />}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Layout />
    </AppProvider>
  );
}
