const { createClient } = require('@libsql/client');
require('dotenv').config();

const client = createClient({
  url: process.env.DB_URL,
  authToken: process.env.DB_AUTH_TOKEN,
});

async function main() {
  console.log('Testing Turso connection to:', process.env.DB_URL);
  const res = await client.execute('SELECT 1 + 1 AS result');
  console.log('Query result:', res.rows);
}

main().catch(console.error);
