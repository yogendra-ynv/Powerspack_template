const sql = require('mssql');

const config = {
  user: 'yogi',
  password: 'Yogi@123',
  server: 'localhost',
  port: 1433,
  database: 'Demolding_PN3',
  options: {
    encrypt: false,
    trustServerCertificate: true,
  }
};

async function testConnection() {
  try {
    console.log('Trying to connect with config:', config);
    await sql.connect(config);
    console.log('Connected successfully!');
  } catch (err) {
    console.error('❌ Connection failed:', err.message);
  }
  sql.close();
}

testConnection();
