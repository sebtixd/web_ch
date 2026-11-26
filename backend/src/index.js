const config = require('./config');
const { waitForDatabase, pool } = require('./db');
const { seedDatabase } = require('./seed');
const { createApp } = require('./app');

async function main() {
  await waitForDatabase();
  await seedDatabase();

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`GhostCloud API listening on port ${config.port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch((error) => {
  console.error('startup failed:', error);
  process.exit(1);
});
