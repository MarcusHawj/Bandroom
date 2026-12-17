import { useEffect, useState, useCallback } from 'react';
import { api } from '../api';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = [10, 12, 14, 16, 18, 20];

export function formatHour(h) {
  const suffix = h >= 12 ? 'pm' : 'am';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return `${hour}${suffix}`;
}

export function slotLabel(slot) {
  const [day, hour] = slot.split('-');
  const h = Number(hour);
  return `${day} ${formatHour(h)}–${formatHour(h + 2)}`;
}

// Next calendar date (YYYY-MM-DD) that falls on the given weekday, starting tomorrow.
export function nextDateFor(day, from = new Date()) {
  const target = (DAYS.indexOf(day) + 1) % 7; // JS: Sunday = 0
  const d = new Date(from);
  d.setDate(d.getDate() + 1);
  while (d.getDay() !== target) d.setDate(d.getDate() + 1);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function Availability({ onScheduled }) {
  const [members, setMembers] = useState([]);
  const [best, setBest] = useState({ memberCount: 0, everyone: [], allButOne: [], counts: {} });
  const [selectedId, setSelectedId] = useState(null);
  const [name, setName] = useState('');
  const [instrument, setInstrument] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    try {
      const [m, b] = await Promise.all([api('/api/members'), api('/api/availability/best')]);
      setMembers(m);
      setBest(b);
    } catch {
      /* error banner is shown by App */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const selected = members.find((m) => m.id === selectedId);

  async function addMember(e) {
    e.preventDefault();
    try {
      const created = await api('/api/members', { method: 'POST', body: { name, instrument, slots: [] } });
      setName('');
      setInstrument('');
      setMessage('');
      setSelectedId(created.id);
      load();
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function toggleSlot(slot) {
    if (!selected) return;
    const slots = selected.slots.includes(slot)
      ? selected.slots.filter((s) => s !== slot)
      : [...selected.slots, slot];
    // Update the grid immediately, then save
    setMembers(members.map((m) => (m.id === selected.id ? { ...m, slots } : m)));
    await api(`/api/members/${selected.id}`, { method: 'PUT', body: { slots } });
    load();
  }

  async function removeMember(id) {
    if (!window.confirm('Remove this member?')) return;
    await api(`/api/members/${id}`, { method: 'DELETE' });
    if (selectedId === id) setSelectedId(null);
    load();
  }

  async function schedule(slot) {
    const [day, hour] = slot.split('-');
    await api('/api/practices', {
      method: 'POST',
      body: { date: nextDateFor(day), time: `${hour}:00`, location: '', notes: 'Scheduled from availability' },
    });
    setMessage(`Practice scheduled for ${slotLabel(slot)}. See the Practices tab.`);
    if (onScheduled) onScheduled();
  }

  function cellClass(slot) {
    const count = best.counts[slot] || 0;
    const classes = ['cell'];
    if (selected) {
      if (selected.slots.includes(slot)) classes.push('mine');
    } else if (best.memberCount > 0) {
      if (count === best.memberCount) classes.push('all');
      else if (count > 0) classes.push(`heat-${Math.min(3, Math.ceil((count / best.memberCount) * 3))}`);
    }
    return classes.join(' ');
  }

  return (
    <section className="panel">
      <form className="card form" onSubmit={addMember}>
        <h2>Band members</h2>
        <div className="row">
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} aria-label="Member name" />
          <input placeholder="Instrument (optional)" value={instrument} onChange={(e) => setInstrument(e.target.value)} aria-label="Instrument" />
          <button type="submit" className="primary">Add member</button>
        </div>
        {message && <p className={message.startsWith('Practice') ? 'success' : 'error'}>{message}</p>}
        {members.length > 0 && (
          <div className="chips">
            <button
              type="button"
              className={selectedId === null ? 'chip active' : 'chip'}
              onClick={() => setSelectedId(null)}
            >
              👥 Whole band
            </button>
            {members.map((m) => (
              <span key={m.id} className={selectedId === m.id ? 'chip active' : 'chip'}>
                <button type="button" className="chip-name" onClick={() => setSelectedId(m.id)}>
                  {m.name}{m.instrument ? ` · ${m.instrument}` : ''}
                </button>
                <button type="button" className="chip-x" aria-label={`Remove ${m.name}`} onClick={() => removeMember(m.id)}>×</button>
              </span>
            ))}
          </div>
        )}
      </form>

      <div className="card">
        <div className="list-header">
          <h2>{selected ? `${selected.name}'s availability` : 'When is everyone free?'}</h2>
          <span className="meta">
            {selected ? 'Click a time to mark yourself free or busy.' : 'Pick a member above to edit their times.'}
          </span>
        </div>
        <div className="grid-scroll">
          <table className="avail-grid">
            <thead>
              <tr>
                <th></th>
                {DAYS.map((d) => <th key={d}>{d}</th>)}
              </tr>
            </thead>
            <tbody>
              {HOURS.map((h) => (
                <tr key={h}>
                  <th>{formatHour(h)}</th>
                  {DAYS.map((d) => {
                    const slot = `${d}-${h}`;
                    const count = best.counts[slot] || 0;
                    return (
                      <td key={slot}>
                        <button
                          type="button"
                          className={cellClass(slot)}
                          onClick={() => toggleSlot(slot)}
                          disabled={!selected}
                          aria-label={`${slotLabel(slot)}: ${count} of ${best.memberCount} free`}
                        >
                          {!selected && best.memberCount > 0 && count > 0 ? `${count}/${best.memberCount}` : ''}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Best practice times</h2>
        {best.memberCount === 0 ? (
          <p className="empty">Add your band members to find a time that works.</p>
        ) : best.everyone.length === 0 ? (
          <p className="empty">
            No time works for everyone yet.
            {best.allButOne.length > 0 && ` Closest: ${best.allButOne.slice(0, 3).map(slotLabel).join(', ')} (all but one free).`}
          </p>
        ) : (
          <ul className="list">
            {best.everyone.map((slot) => (
              <li key={slot} className="item best-time">
                <span>✅ <strong>{slotLabel(slot)}</strong> · everyone free</span>
                <button className="primary" onClick={() => schedule(slot)}>Schedule practice</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
