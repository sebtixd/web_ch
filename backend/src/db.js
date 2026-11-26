const { Pool } = require('pg');
const config = require('./config');

const pool = new Pool({
  connectionString: config.databaseUrl,
  max: 10,
  idleTimeoutMillis: 30000
});

async function query(text, params = []) {
  return pool.query(text, params);
}

async function waitForDatabase(attempts = 40) {
  for (let i = 0; i < attempts; i += 1) {
    try {
      await query('SELECT 1');
      return;
    } catch (error) {
      if (i === attempts - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
}

module.exports = { pool, query, waitForDatabase };
