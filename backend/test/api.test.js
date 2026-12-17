// API tests for BandRoom, run with Jest + Supertest against the in-memory store.
const request = require('supertest');
const { createApp } = require('../src/app');
const { createMemoryStore } = require('../src/store');

let app;
beforeEach(() => {
  app = createApp(createMemoryStore());
});

describe('Health', () => {
  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

describe('Songs', () => {
  test('creates a song and lists it', async () => {
    const created = await request(app)
      .post('/api/songs')
      .send({ title: 'Wonderwall', key: 'F#m', bpm: 87, notes: 'Capo 2' });
    expect(created.status).toBe(201);
    expect(created.body.title).toBe('Wonderwall');
    expect(created.body.bpm).toBe(87);
    expect(created.body.status).toBe('new');

    const list = await request(app).get('/api/songs');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);
  });

  test('rejects a song without a title', async () => {
    const res = await request(app).post('/api/songs').send({ key: 'C' });
    expect(res.status).toBe(400);
  });

  test('rejects an invalid BPM', async () => {
    const res = await request(app).post('/api/songs').send({ title: 'Test', bpm: -5 });
    expect(res.status).toBe(400);
  });

  test('updates a song', async () => {
    const { body: song } = await request(app).post('/api/songs').send({ title: 'Old Title' });
    const res = await request(app).put(`/api/songs/${song.id}`).send({ title: 'New Title', status: 'learning' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('New Title');
    expect(res.body.status).toBe('learning');
  });

  test('deletes a song', async () => {
    const { body: song } = await request(app).post('/api/songs').send({ title: 'Delete Me' });
    const del = await request(app).delete(`/api/songs/${song.id}`);
    expect(del.status).toBe(204);
    const list = await request(app).get('/api/songs');
    expect(list.body).toHaveLength(0);
  });

  test('returns 404 for a missing song', async () => {
    const res = await request(app).put('/api/songs/does-not-exist').send({ title: 'X' });
    expect(res.status).toBe(404);
  });
});

describe('Setlists', () => {
  test('creates a setlist with songs and updates the order', async () => {
    const a = (await request(app).post('/api/songs').send({ title: 'Song A' })).body;
    const b = (await request(app).post('/api/songs').send({ title: 'Song B' })).body;

    const created = await request(app).post('/api/setlists').send({ name: 'Friday Gig', songIds: [a.id, b.id] });
    expect(created.status).toBe(201);
    expect(created.body.songIds).toEqual([a.id, b.id]);

    const reordered = await request(app).put(`/api/setlists/${created.body.id}`).send({ songIds: [b.id, a.id] });
    expect(reordered.status).toBe(200);
    expect(reordered.body.songIds).toEqual([b.id, a.id]);
  });

  test('rejects a setlist without a name', async () => {
    const res = await request(app).post('/api/setlists').send({ songIds: [] });
    expect(res.status).toBe(400);
  });
});

describe('Practices', () => {
  test('creates practices and lists them sorted by date', async () => {
    await request(app).post('/api/practices').send({ date: '2026-12-20', time: '18:00', location: 'Garage' });
    await request(app).post('/api/practices').send({ date: '2026-12-15', time: '19:30', location: 'Studio' });

    const list = await request(app).get('/api/practices');
    expect(list.status).toBe(200);
    expect(list.body.map((p) => p.date)).toEqual(['2026-12-15', '2026-12-20']);
  });

  test('rejects a practice without a valid date', async () => {
    const res = await request(app).post('/api/practices').send({ date: 'tomorrow', time: '18:00' });
    expect(res.status).toBe(400);
  });
});

describe('Members & availability', () => {
  test('creates a member with availability', async () => {
    const res = await request(app)
      .post('/api/members')
      .send({ name: 'Marcus', instrument: 'Drums', slots: ['Mon-18', 'Wed-18'] });
    expect(res.status).toBe(201);
    expect(res.body.slots).toEqual(['Mon-18', 'Wed-18']);
  });

  test('rejects invalid slots', async () => {
    const res = await request(app).post('/api/members').send({ name: 'Bad', slots: ['Funday-99'] });
    expect(res.status).toBe(400);
  });

  test('updates a member and removes duplicate slots', async () => {
    const { body: m } = await request(app).post('/api/members').send({ name: 'Alex' });
    const res = await request(app).put(`/api/members/${m.id}`).send({ slots: ['Fri-20', 'Fri-20'] });
    expect(res.status).toBe(200);
    expect(res.body.slots).toEqual(['Fri-20']);
  });

  test('finds times when everyone is free', async () => {
    await request(app).post('/api/members').send({ name: 'A', slots: ['Mon-18', 'Wed-18', 'Sat-12'] });
    await request(app).post('/api/members').send({ name: 'B', slots: ['Mon-18', 'Sat-12'] });
    await request(app).post('/api/members').send({ name: 'C', slots: ['Mon-18', 'Wed-18'] });

    const res = await request(app).get('/api/availability/best');
    expect(res.status).toBe(200);
    expect(res.body.memberCount).toBe(3);
    expect(res.body.everyone).toEqual(['Mon-18']);
    expect(res.body.allButOne).toEqual(['Wed-18', 'Sat-12']);
  });

  test('deletes a member', async () => {
    const { body: m } = await request(app).post('/api/members').send({ name: 'Temp' });
    expect((await request(app).delete(`/api/members/${m.id}`)).status).toBe(204);
    expect((await request(app).get('/api/members')).body).toHaveLength(0);
  });
});
