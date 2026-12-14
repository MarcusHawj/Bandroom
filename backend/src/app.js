// BandRoom Express app: REST routes for songs, setlists, and practices.
const express = require('express');
const cors = require('cors');

const STATUSES = ['new', 'learning', 'ready'];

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

  // Error handler
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong' });
  });

  return app;
}

module.exports = { createApp };
