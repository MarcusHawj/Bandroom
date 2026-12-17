// Storage layer for BandRoom.
// - STORAGE=firestore  -> Google Cloud Firestore (used in production on Cloud Run,
//                         where data must persist between container restarts)
// - anything else      -> in-memory store (used for local development and tests)
const crypto = require('crypto');

function createMemoryStore() {
  const collections = { songs: new Map(), setlists: new Map(), practices: new Map(), members: new Map() };
  return {
    async list(name) {
      return [...collections[name].values()];
    },
    async get(name, id) {
      return collections[name].get(id) || null;
    },
    async create(name, data) {
      const item = { id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() };
      collections[name].set(item.id, item);
      return item;
    },
    async update(name, id, data) {
      const existing = collections[name].get(id);
      if (!existing) return null;
      const item = { ...existing, ...data, id };
      collections[name].set(id, item);
      return item;
    },
    async remove(name, id) {
      return collections[name].delete(id);
    },
  };
}

function createFirestoreStore() {
  const { Firestore } = require('@google-cloud/firestore');
  const db = new Firestore();
  return {
    async list(name) {
      const snap = await db.collection(name).get();
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    async get(name, id) {
      const doc = await db.collection(name).doc(id).get();
      return doc.exists ? { id: doc.id, ...doc.data() } : null;
    },
    async create(name, data) {
      const item = { ...data, createdAt: new Date().toISOString() };
      const ref = await db.collection(name).add(item);
      return { id: ref.id, ...item };
    },
    async update(name, id, data) {
      const ref = db.collection(name).doc(id);
      const doc = await ref.get();
      if (!doc.exists) return null;
      await ref.update(data);
      return { id, ...doc.data(), ...data };
    },
    async remove(name, id) {
      const ref = db.collection(name).doc(id);
      const doc = await ref.get();
      if (!doc.exists) return false;
      await ref.delete();
      return true;
    },
  };
}

function createStore() {
  return process.env.STORAGE === 'firestore' ? createFirestoreStore() : createMemoryStore();
}

module.exports = { createStore, createMemoryStore };
