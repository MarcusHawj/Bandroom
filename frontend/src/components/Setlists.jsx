import { useEffect, useState } from 'react';
import { api } from '../api';

export default function Setlists({ songs }) {
  const [setlists, setSetlists] = useState([]);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    try {
      setSetlists(await api('/api/setlists'));
    } catch {
      /* error banner is shown by App */
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function createSetlist(e) {
    e.preventDefault();
    try {
      await api('/api/setlists', { method: 'POST', body: { name, songIds: [] } });
      setName('');
      setMessage('');
      load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function saveSongs(setlist, songIds) {
    await api(`/api/setlists/${setlist.id}`, { method: 'PUT', body: { songIds } });
    load();
  }

  function move(setlist, index, direction) {
    const ids = [...setlist.songIds];
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target], ids[index]];
    saveSongs(setlist, ids);
  }

  async function deleteSetlist(id, name) {
    if (!window.confirm(`Delete the setlist "${name}"?`)) return;
    await api(`/api/setlists/${id}`, { method: 'DELETE' });
    load();
  }

  const songName = (id) => songs.find((s) => s.id === id)?.title || 'Deleted song';
  const notReady = (ids) => ids.filter((id) => {
    const song = songs.find((s) => s.id === id);
    return song && song.status !== 'ready';
  }).length;

  return (
    <section className="panel">
      <form className="card form" onSubmit={createSetlist}>
        <h2>New setlist</h2>
        <div className="row">
          <input placeholder="Setlist name (e.g. Friday Gig)" value={name} onChange={(e) => setName(e.target.value)} aria-label="Setlist name" />
          <button type="submit" className="primary">Create</button>
        </div>
        {message && <p className="error">{message}</p>}
      </form>

      {setlists.length === 0 && <p className="empty">No setlists yet.</p>}

      {setlists.map((setlist) => {
        const available = songs.filter((s) => !setlist.songIds.includes(s.id));
        return (
          <div key={setlist.id} className="card setlist">
            <div className="list-header">
              <div>
                <h2>{setlist.name}</h2>
                <div className="meta">
                  <span>{setlist.songIds.length} song{setlist.songIds.length === 1 ? '' : 's'}</span>
                  {notReady(setlist.songIds) > 0 && (
                    <span className="warn">⚠️ {notReady(setlist.songIds)} not performance-ready</span>
                  )}
                </div>
              </div>
              <button className="danger" onClick={() => deleteSetlist(setlist.id, setlist.name)}>Delete setlist</button>
            </div>

            {setlist.songIds.length === 0 ? (
              <p className="empty">No songs in this setlist yet.</p>
            ) : (
              <ol className="setlist-songs">
                {setlist.songIds.map((id, i) => (
                  <li key={id}>
                    <span><span className="num">{i + 1}.</span> {songName(id)}</span>
                    <span className="actions">
                      <button onClick={() => move(setlist, i, -1)} aria-label="Move up">↑</button>
                      <button onClick={() => move(setlist, i, 1)} aria-label="Move down">↓</button>
                      <button
                        className="danger"
                        onClick={() => saveSongs(setlist, setlist.songIds.filter((x) => x !== id))}
                      >
                        Remove
                      </button>
                    </span>
                  </li>
                ))}
              </ol>
            )}

            {available.length > 0 && (
              <select
                value=""
                onChange={(e) => e.target.value && saveSongs(setlist, [...setlist.songIds, e.target.value])}
                aria-label={`Add song to ${setlist.name}`}
              >
                <option value="">+ Add a song…</option>
                {available.map((s) => (
                  <option key={s.id} value={s.id}>{s.title}</option>
                ))}
              </select>
            )}
          </div>
        );
      })}
    </section>
  );
}
