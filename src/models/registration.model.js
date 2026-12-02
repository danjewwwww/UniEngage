'use strict';
const dbConn = require('../../config/db.config');
const { transaction } = require('../helpers/db.helper');
const { httpError } = require('../helpers/util.helper');

var Registration = {};

//register a student. The activity row is locked (FOR UPDATE) so two students
//cannot take the last spot at the same time.
Registration.create = function (activityId, studentId, today, result) {
  transaction(function (conn, done) {
    conn.query('SELECT capacity, event_date FROM activities WHERE id = ? FOR UPDATE', [activityId], function (err, rows) {
      if (err) return done(err);
      if (!rows.length) return done(httpError(404, 'Activity not found.'));
      if (rows[0].event_date < today) return done(httpError(400, 'This activity has already ended.'));
      conn.query('SELECT COUNT(*) AS n FROM registrations WHERE activity_id = ?', [activityId], function (err, cnt) {
        if (err) return done(err);
        if (cnt[0].n >= rows[0].capacity) return done(httpError(409, 'Sorry, this activity just filled up.'));
        conn.query('INSERT INTO registrations (activity_id, student_id) VALUES (?,?)', [activityId, studentId], function (err) {
          if (err && err.code === 'ER_DUP_ENTRY') return done(httpError(409, 'You are already registered.'));
          if (err) return done(err);
          done(null, true);
        });
      });
    });
  }, result);
};

//cancel a registration (used by the student and by the organization)
Registration.delete = function (activityId, studentId, result) {
  dbConn.query('DELETE FROM registrations WHERE activity_id = ? AND student_id = ?', [activityId, studentId], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      result(null, res);
    }
  });
};

module.exports = Registration;