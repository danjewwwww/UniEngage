'use strict';
const mysql = require('mysql');

//local mysql db connection (XAMPP defaults: user root, empty password)
//createPool works like createConnection but can handle many requests at once
const dbConn = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'uniengage',
  dateStrings: true, //DATE and TIME columns come back as plain text
  connectionLimit: 10,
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