const sql = require('mssql');
require('dotenv').config();

const config = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  port: parseInt(process.env.DB_PORT) || 1433,
  database: process.env.DB_DATABASE,
  options: {
    encrypt: process.env.DB_ENCRYPT === 'true',
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === 'true',
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000,
  }
};

let poolPromise;

const getPool = () => {
  if (!poolPromise) {
    console.log(`[${new Date().toISOString()}] Attempting to connect to SQL Server...`);
    console.log('🔍 Connection config:', {
      server: config.server,
      database: config.database,
      port: config.port,
      user: config.user,
    });

    poolPromise = new sql.ConnectionPool(config)
      .connect()
      .then(pool => {
        console.log('✅ Connected to SQL Server successfully');
        return pool;
      })
      .catch(err => {
        console.error('❌ Database connection failed:', err.message);
        poolPromise = null;
        throw err;
      });
  }
  return poolPromise;
};

module.exports = {
  sql,
  getPool
};
