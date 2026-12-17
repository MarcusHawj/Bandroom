// BandRoom Express app: REST routes for songs, setlists, and practices.
const express = require('express');
const cors = require('cors');

const STATUSES = ['new', 'learning', 'ready'];

// Availability grid: 7 days x 6 two-hour blocks (10:00-22:00).
// A slot id looks like "Mon-18" (Monday, 18:00-20:00).
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = [10, 12, 14, 16, 18, 20];
const VALID_SLOTS = new Set(DAYS.flatMap((d) => HOURS.map((h) => `${d}-${h}`)));

function validSlots(slots) {
  return Array.isArray(slots) && slots.every((s) => VALID_SLOTS.has(s));
}

// Returns slots where every member is free, plus slots where all but one are free.
function computeBestTimes(members) {
  if (members.length === 0) return { everyone: [], allButOne: [] };
  const counts = {};
  for (const m of members) {
    for (const slot of new Set(m.slots || [])) counts[slot] = (counts[slot] || 0) + 1;
  }
  const order = [...VALID_SLOTS];
  const everyone = order.filter((s) => counts[s] === members.length);
  const allButOne = members.length > 1 ? order.filter((s) => counts[s] === members.length - 1) : [];
  return { everyone, allButOne, counts };
}

function createApp(store) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Health check for Docker / Cloud Run
  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  // ---------- Songs ----------
  app.get('/api/songs', async (req, res, next) => {
    try {
      const songs = await store.list('songs');
      songs.sort((a, b) => a.title.localeCompare(b.title));
      res.json(songs);
    } catch (err) { next(err); }
  });

  app.post('/api/songs', async (req, res, next) => {
    try {
      const { title, key = '', bpm = null, notes = '', status = 'new' } = req.body;
      if (!title || !title.trim()) return res.status(400).json({ error: 'Title is required' });
      if (bpm !== null && bpm !== '' && (isNaN(Number(bpm)) || Number(bpm) <= 0)) {
        return res.status(400).json({ error: 'BPM must be a positive number' });
      }
      if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status' });
      const song = await store.create('songs', {
        title: title.trim(),
        key,
        bpm: bpm === null || bpm === '' ? null : Number(bpm),
        notes,
        status,
      });
      res.status(201).json(song);
    } catch (err) { next(err); }
  });

  app.put('/api/songs/:id', async (req, res, next) => {
    try {
      const updates = {};
      for (const field of ['title', 'key', 'bpm', 'notes', 'status']) {
        if (req.body[field] !== undefined) updates[field] = req.body[field];
      }
      if (updates.title !== undefined && !String(updates.title).trim()) {
        return res.status(400).json({ error: 'Title is required' });
      }
      if (updates.status !== undefined && !STATUSES.includes(updates.status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      if (updates.bpm !== undefined) updates.bpm = updates.bpm === '' || updates.bpm === null ? null : Number(updates.bpm);
      const song = await store.update('songs', req.params.id, updates);
      if (!song) return res.status(404).json({ error: 'Song not found' });
      res.json(song);
    } catch (err) { next(err); }
  });

  app.delete('/api/songs/:id', async (req, res, next) => {
    try {
      const removed = await store.remove('songs', req.params.id);
      if (!removed) return res.status(404).json({ error: 'Song not found' });
      res.status(204).end();
    } catch (err) { next(err); }
  });

  // ---------- Setlists ----------
  app.get('/api/setlists', async (req, res, next) => {
    try {
      res.json(await store.list('setlists'));
    } catch (err) { next(err); }
  });

  app.post('/api/setlists', async (req, res, next) => {
    try {
      const { name, songIds = [] } = req.body;
      if (!name || !name.trim()) return res.status(400).json({ error: 'Name is required' });
      if (!Array.isArray(songIds)) return res.status(400).json({ error: 'songIds must be a list' });
      res.status(201).json(await store.create('setlists', { name: name.trim(), songIds }));
    } catch (err) { next(err); }
  });

  app.put('/api/setlists/:id', async (req, res, next) => {
    try {
      const updates = {};
      if (req.body.name !== undefined) {
        if (!String(req.body.name).trim()) return res.status(400).json({ error: 'Name is required' });
        updates.name = req.body.name.trim();
      }
      if (req.body.songIds !== undefined) {
        if (!Array.isArray(req.body.songIds)) return res.status(400).json({ error: 'songIds must be a list' });
        updates.songIds = req.body.songIds;
      }
      const setlist = await store.update('setlists', req.params.id, updates);
      if (!setlist) return res.status(404).json({ error: 'Setlist not found' });
      res.json(setlist);
    } catch (err) { next(err); }
  });

  app.delete('/api/setlists/:id', async (req, res, next) => {
    try {
      const removed = await store.remove('setlists', req.params.id);
      if (!removed) return res.status(404).json({ error: 'Setlist not found' });
      res.status(204).end();
    } catch (err) { next(err); }
  });

  // ---------- Practices ----------
  app.get('/api/practices', async (req, res, next) => {
    try {
      const practices = await store.list('practices');
      practices.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
      res.json(practices);
    } catch (err) { next(err); }
  });

  app.post('/api/practices', async (req, res, next) => {
    try {
      const { date, time, location = '', notes = '' } = req.body;
      if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'Date is required (YYYY-MM-DD)' });
      if (!time || !/^\d{2}:\d{2}$/.test(time)) return res.status(400).json({ error: 'Time is required (HH:MM)' });
      res.status(201).json(await store.create('practices', { date, time, location, notes }));
    } catch (err) { next(err); }
  });

  app.delete('/api/practices/:id', async (req, res, next) => {
    try {
      const removed = await store.remove('practices', req.params.id);
      if (!removed) return res.status(404).json({ error: 'Practice not found' });
      res.status(204).end();
    } catch (err) { next(err); }
  });

  // ---------- Members & availability ----------
  app.get('/api/members', async (req, res, next) => {
    try {
      const members = await store.list('members');
      members.sort((a, b) => a.name.localeCompare(b.name));
      res.json(members);
    } catch (err) { next(err); }
  });

  app.post('/api/members', async (req, res, next) => {
    try {
      const { name, instrument = '', slots = [] } = req.body;
      if (!name || !name.trim()) return res.status(400).json({ error: 'Name is required' });
      if (!validSlots(slots)) return res.status(400).json({ error: 'Invalid availability slots' });
      res.status(201).json(await store.create('members', { name: name.trim(), instrument, slots }));
    } catch (err) { next(err); }
  });

  app.put('/api/members/:id', async (req, res, next) => {
    try {
      const updates = {};
      if (req.body.name !== undefined) {
        if (!String(req.body.name).trim()) return res.status(400).json({ error: 'Name is required' });
        updates.name = req.body.name.trim();
      }
      if (req.body.instrument !== undefined) updates.instrument = req.body.instrument;
      if (req.body.slots !== undefined) {
        if (!validSlots(req.body.slots)) return res.status(400).json({ error: 'Invalid availability slots' });
        updates.slots = [...new Set(req.body.slots)];
      }
      const member = await store.update('members', req.params.id, updates);
      if (!member) return res.status(404).json({ error: 'Member not found' });
      res.json(member);
    } catch (err) { next(err); }
  });

  app.delete('/api/members/:id', async (req, res, next) => {
    try {
      const removed = await store.remove('members', req.params.id);
      if (!removed) return res.status(404).json({ error: 'Member not found' });
      res.status(204).end();
    } catch (err) { next(err); }
  });

  // Best practice times based on everyone's availability
  app.get('/api/availability/best', async (req, res, next) => {
    try {
      const members = await store.list('members');
      const { everyone, allButOne, counts } = computeBestTimes(members);
      res.json({ memberCount: members.length, everyone, allButOne, counts: counts || {} });
    } catch (err) { next(err); }
  });

  // Error handler
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });

  return app;
}

module.exports = { createApp, computeBestTimes, DAYS, HOURS };
