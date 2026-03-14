const { Client } = require('pg');

const client = new Client({
  host: 'localhost',
  port: 5432,
  database: 'activity_db',
  user: 'activity_user',
  password: 'activity_password',
  connectionTimeoutMillis: 5000,
});

console.log('Attempting to connect to PostgreSQL...');
client.connect()
  .then(() => {
    console.log('✓ Connected successfully');
    return client.query('SELECT 1');
  })
  .then((res) => {
    console.log('✓ Query successful:', res.rows);
    return client.end();
  })
  .catch((err) => {
    console.error('✗ Error:', err.message);
    console.error('Full error:', err);
    process.exit(1);
  });
