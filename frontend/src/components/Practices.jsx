import { useEffect, useState } from 'react';
import { api } from '../api';

const EMPTY = { date: '', time: '', location: '', notes: '' };

function formatDate(date, time) {
  const d = new Date(`${date}T${time}`);
  return d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export default function Practices() {
  const [practices, setPractices] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [message, setMessage] = useState('');

  async function load() {
    try {
      setPractices(await api('/api/practices'));
    } catch {
      /* error banner is shown by App */
    }
  }

  useEffect(() => {
    load();
  }, []);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await api('/api/practices', { method: 'POST', body: form });
      setForm(EMPTY);
      setMessage('');
      load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm('Cancel this practice?')) return;
    await api(`/api/practices/${id}`, { method: 'DELETE' });
    load();
  }

  const today = new Date().toISOString().slice(0, 10);
  const upcoming = practices.filter((p) => p.date >= today);
  const past = practices.filter((p) => p.date < today);

  return (
    <section className="panel">
      <form className="card form" onSubmit={handleSubmit}>
        <h2>Schedule a practice</h2>
        <div className="row">
          <input type="date" value={form.date} onChange={update('date')} aria-label="Date" />
          <input type="time" value={form.time} onChange={update('time')} aria-label="Time" />
          <input placeholder="Location" value={form.location} onChange={update('location')} aria-label="Location" />
        </div>
        <textarea placeholder="What should we work on?" value={form.notes} onChange={update('notes')} aria-label="Practice notes" />
        {message && <p className="error">{message}</p>}
        <button type="submit" className="primary">Schedule practice</button>
      </form>

      <h2>Upcoming practices</h2>
      {upcoming.length === 0 ? (
        <p className="empty">No practices scheduled. Try the Availability tab to find a time that works for everyone.</p>
      ) : (
        <ul className="list">
          {upcoming.map((p) => (
            <li key={p.id} className="card item">
              <div>
                <strong>{formatDate(p.date, p.time)}</strong>
                {p.location && <div className="meta"><span>📍 {p.location}</span></div>}
                {p.notes && <p className="notes">{p.notes}</p>}
              </div>
              <div className="actions">
                <button className="danger" onClick={() => handleDelete(p.id)}>Cancel</button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {past.length > 0 && <p className="meta">{past.length} past practice{past.length === 1 ? '' : 's'} hidden.</p>}
    </section>
  );
}
