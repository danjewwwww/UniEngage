'use strict';
const mysql = require('mysql');

const dbConn = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'uniengage',
  dateStrings: true,
  connectionLimit: 10,
  ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
});

dbConn.getConnection(function (err, connection) {
  if (err) {
    console.log('Cannot connect to the database. Is MySQL started in XAMPP?');
    throw err;
  }
  console.log('Database Connected!');
  connection.release();
});

module.exports = dbConn;