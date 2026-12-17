import { useState } from 'react';
import { api } from '../api';

const EMPTY = { title: '', key: '', bpm: '', notes: '', status: 'new' };
const STATUS_LABELS = { new: 'New', learning: 'Learning', ready: 'Performance-ready' };

export default function Songs({ songs, onChange }) {
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      if (editingId) {
        await api(`/api/songs/${editingId}`, { method: 'PUT', body: form });
      } else {
        await api('/api/songs', { method: 'POST', body: form });
      }
      setForm(EMPTY);
      setEditingId(null);
      setMessage('');
      onChange();
    } catch (err) {
      setMessage(err.message);
    }
  }

  function startEdit(song) {
    setEditingId(song.id);
    setForm({
      title: song.title,
      key: song.key || '',
      bpm: song.bpm ?? '',
      notes: song.notes || '',
      status: song.status || 'new',
    });
  }

  async function handleDelete(song) {
    if (!window.confirm(`Delete "${song.title}"?`)) return;
    const id = song.id;
    await api(`/api/songs/${id}`, { method: 'DELETE' });
    onChange();
  }

  const term = search.trim().toLowerCase();
  const visible = songs
    .filter((s) => filter === 'all' || s.status === filter)
    .filter((s) => !term || s.title.toLowerCase().includes(term) || (s.notes || '').toLowerCase().includes(term));
  const readyCount = songs.filter((s) => s.status === 'ready').length;

  return (
    <section className="panel">
      <form className="card form" onSubmit={handleSubmit}>
        <h2>{editingId ? 'Edit song' : 'Add a song'}</h2>
        <input placeholder="Song title" value={form.title} onChange={update('title')} aria-label="Song title" />
        <div className="row">
          <input placeholder="Key (e.g. G)" value={form.key} onChange={update('key')} aria-label="Key" />
          <input placeholder="BPM" type="number" value={form.bpm} onChange={update('bpm')} aria-label="BPM" />
          <select value={form.status} onChange={update('status')} aria-label="Status">
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
        <textarea placeholder="Notes (capo, tuning, who sings...)" value={form.notes} onChange={update('notes')} aria-label="Notes" />
        {message && <p className="error">{message}</p>}
        <div className="row">
          <button type="submit" className="primary">{editingId ? 'Save changes' : 'Add song'}</button>
          {editingId && (
            <button type="button" onClick={() => { setEditingId(null); setForm(EMPTY); }}>Cancel</button>
          )}
        </div>
      </form>

      <div className="list-header">
        <h2>Song library ({visible.length})</h2>
        <input
          className="search"
          placeholder="Search songs…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search songs"
        />
        <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status">
          <option value="all">All songs</option>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      {songs.length > 0 && (
        <div className="progress" aria-label="Performance-ready progress">
          <div className="progress-bar" style={{ width: `${(readyCount / songs.length) * 100}%` }} />
          <span>{readyCount} of {songs.length} songs performance-ready</span>
        </div>
      )}

      {songs.length === 0 ? (
        <p className="empty">No songs yet. Add your first one above.</p>
      ) : visible.length === 0 ? (
        <p className="empty">No songs match your search.</p>
      ) : (
        <ul className="list">
          {visible.map((song) => (
            <li key={song.id} className="card item">
              <div>
                <strong>{song.title}</strong>
                <div className="meta">
                  {song.key && <span>Key: {song.key}</span>}
                  {song.bpm && <span>{song.bpm} BPM</span>}
                  <span className={`badge ${song.status}`}>{STATUS_LABELS[song.status] || 'New'}</span>
                </div>
                {song.notes && <p className="notes">{song.notes}</p>}
              </div>
              <div className="actions">
                <button onClick={() => startEdit(song)}>Edit</button>
                <button className="danger" onClick={() => handleDelete(song)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
