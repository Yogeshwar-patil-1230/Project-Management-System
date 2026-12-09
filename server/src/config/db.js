const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

const pool = new Pool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: parseInt(process.env.DB_PORT || '5433', 10),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'projecthub_db',
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.error('[PostgreSQL] Unexpected error on idle client:', err.message);
});

/**
 * Initialize database schema
 */
async function initializeDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  const client = await pool.connect();
  try {
    console.log('[PostgreSQL] Initializing tables and schema...');
    await client.query(sql);
    console.log('[PostgreSQL] Schema initialized successfully.');
  } catch (err) {
    console.error('[PostgreSQL] Schema initialization error:', err);
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Helper to execute parameterized queries safely against SQL injection
 */
async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.NODE_ENV === 'development') {
    // console.log('[Query]', { text: text.slice(0, 100), duration: `${duration}ms`, rows: res.rowCount });
  }
  return res;
}

module.exports = {
  pool,
  query,
  initializeDatabase,
};
