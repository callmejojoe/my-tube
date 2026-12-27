import { useCallback, useEffect, useState } from 'react';

const SOURCE_KEY = 'mytube_tool_source';
const SKIPPED_KEY = 'mytube_tools_skipped';

const read = (key) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The choice still applies for this session
  }
};

// State for the programs the app runs: which source is chosen, what is
// installed and how a download is going.
export default function useTools() {
  const [source, setSource] = useState(() => (read(SOURCE_KEY) === 'system' ? 'system' : 'app'));
  const [skipped, setSkipped] = useState(() => read(SKIPPED_KEY) === 'yes');
  const [status, setStatus] = useState(null);
  const [installing, setInstalling] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const refresh = useCallback(async () => {
    setStatus(await window.electronAPI.getToolStatus(source));
  }, [source]);

  useEffect(() => {
    write(SOURCE_KEY, source);
    refresh();
  }, [source, refresh]);

  useEffect(() => window.electronAPI.onToolProgress(setProgress), []);

  const install = async () => {
    setInstalling(true);
    setError('');
    setMessage('');
    const result = await window.electronAPI.installTools();
    if (result.error) setError(result.error);
    await refresh();
    setProgress(null);
    setInstalling(false);
  };

  const update = async () => {
    setUpdating(true);
    setError('');
    setMessage('');
    const result = await window.electronAPI.updateYtDlp();
    if (result.error) setError(result.error);
    else setMessage(result.message);
    await refresh();
    setUpdating(false);
  };

  const skipSetup = () => {
    write(SKIPPED_KEY, 'yes');
    setSkipped(true);
  };

  // Only offered on first launch, while the app's own tools are wanted
  const showSetup = !skipped && source === 'app' && !!status && status.supported && !status.app.ready;

  return {
    source, setSource, status, refresh,
    installing, progress, install,
    updating, update,
    error, message,
    showSetup, skipSetup,
  };
}
