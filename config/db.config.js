'use strict';
const dbConn = require('../../config/db.config');

exports.transaction = function (work, result) {
  dbConn.getConnection(function (err, conn) {
    if (err) return result(err, null);
    conn.beginTransaction(function (err) {
      if (err) {
        conn.release();
        return result(err, null);
      }
      work(conn, function (err, value) {
        if (err) {
          return conn.rollback(function () {
            conn.release();
            result(err, null);
          });
        }
        conn.commit(function (err) {
          if (err) {
            return conn.rollback(function () {
              conn.release();
              result(err, null);
            });
          }
          conn.release();
          result(null, value);
        });
      });
    });
  });
};