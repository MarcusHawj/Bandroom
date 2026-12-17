import { useEffect, useState, useCallback } from 'react';
import { api } from './api';
import Songs from './components/Songs';
import Setlists from './components/Setlists';
import Practices from './components/Practices';
import Availability from './components/Availability';

const TABS = [
  { id: 'songs', label: '🎵 Songs' },
  { id: 'setlists', label: '📝 Setlists' },
  { id: 'practices', label: '📅 Practices' },
  { id: 'availability', label: '🗓️ Availability' },
];

export default function App() {
  const [tab, setTab] = useState('songs');
  const [songs, setSongs] = useState([]);
  const [error, setError] = useState('');

  const loadSongs = useCallback(async () => {
    try {
      setSongs(await api('/api/songs'));
      setError('');
    } catch {
      setError('Could not reach the BandRoom server.');
    }
  }, []);

  useEffect(() => {
    loadSongs();
  }, [loadSongs]);

  return (
    <div className="app">
      <header className="header">
        <h1>🎸 BandRoom</h1>
        <p>Practices, songs, and setlists in one place.</p>
      </header>

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={tab === t.id ? 'tab active' : 'tab'}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {error && <div className="error">{error}</div>}

      <main>
        {tab === 'songs' && <Songs songs={songs} onChange={loadSongs} />}
        {tab === 'setlists' && <Setlists songs={songs} />}
        {tab === 'practices' && <Practices />}
        {tab === 'availability' && <Availability />}
      </main>
    </div>
  );
}
