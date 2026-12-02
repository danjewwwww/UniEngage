'use strict';
const dbConn = require('../../config/db.config');
const { httpError } = require('../helpers/util.helper');

var Feedback = {};

//create. Only students who registered can review, and only after the activity ended.
Feedback.create = function (activityId, studentId, rating, comment, today, result) {
  const check = `SELECT a.event_date FROM activities a
                 JOIN registrations r ON r.activity_id = a.id
                 WHERE a.id = ? AND r.student_id = ?`;
  dbConn.query(check, [activityId, studentId], function (err, rows) {
    if (err) return result(err, null);
    if (!rows.length) return result(httpError(403, 'You can only review activities you registered for.'), null);
    if (rows[0].event_date >= today) return result(httpError(400, 'Feedback opens after the activity ends.'), null);
    const sql = 'INSERT INTO feedback (activity_id, student_id, rating, comment) VALUES (?,?,?,?)';
    dbConn.query(sql, [activityId, studentId, rating, comment || null], function (err) {
      if (err && err.code === 'ER_DUP_ENTRY') return result(httpError(409, 'You already sent feedback for this activity.'), null);
      if (err) return result(err, null);
      result(null, true);
    });
  });
};

//all feedback written by one student
Feedback.findByStudent = function (studentId, result) {
  dbConn.query('SELECT activity_id, rating, comment FROM feedback WHERE student_id = ?', [studentId], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      const mine = {};
      res.forEach(function (f) {
        mine[f.activity_id] = { rating: f.rating, comment: f.comment || '' };
      });
      result(null, mine);
    }
  });
};

module.exports = Feedback;