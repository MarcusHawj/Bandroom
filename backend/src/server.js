// Entry point: starts the BandRoom API server.
const { createApp } = require('./app');
const { createStore } = require('./store');

const PORT = process.env.PORT || 5000;
const app = createApp(createStore());

app.listen(PORT, () => {
  console.log(`BandRoom API running on port ${PORT} (storage: ${process.env.STORAGE || 'memory'})`);
});
