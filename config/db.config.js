'use strict';
const mysql = require('mysql');

const host = process.env.DB_HOST || '127.0.0.1';
const useSsl =
  String(process.env.DB_SSL || '').trim().toLowerCase() === 'true' ||
  /tidbcloud\.com$/i.test(host.trim());

const dbConn = mysql.createPool({
  host: host.trim(),
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'uniengage',
  dateStrings: true,
  connectionLimit: 10,
  ssl: useSsl ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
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