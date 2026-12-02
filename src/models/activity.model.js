'use strict';
const dbConn = require('../../config/db.config');

var Activity = {};

//query all activities, with the number taken, the average rating and whether this student registered
//studentId is 0 for organizations
Activity.findAll = function (studentId, result) {
  const sql = `SELECT a.id, a.org_id AS orgId, a.title, a.category, a.event_date AS date,
                      LEFT(a.start_time, 5) AS time, a.venue, a.capacity, a.description,
                      (SELECT COUNT(*) FROM registrations r WHERE r.activity_id = a.id) AS taken,
                      (SELECT ROUND(AVG(f.rating), 2) FROM feedback f WHERE f.activity_id = a.id) AS avgRating,
                      (SELECT COUNT(*) FROM feedback f WHERE f.activity_id = a.id) AS reviews,
                      EXISTS(SELECT 1 FROM registrations r WHERE r.activity_id = a.id AND r.student_id = ?) AS registered
               FROM activities a ORDER BY a.event_date, a.start_time`;
  dbConn.query(sql, [studentId], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      result(null, res.map(function (a) {
        return Object.assign({}, a, {
          registered: !!a.registered,
          avgRating: a.avgRating === null ? 0 : Number(a.avgRating),
        });
      }));
    }
  });
};

//create
Activity.create = function (orgId, a, result) {
  const sql = `INSERT INTO activities (org_id, title, category, event_date, start_time, venue, capacity, description)
               VALUES (?,?,?,?,?,?,?,?)`;
  dbConn.query(sql, [orgId, a.title, a.category, a.date, a.time, a.venue, a.capacity, a.description], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      result(null, res.insertId);
    }
  });
};

//find one activity, only if it belongs to the organization account (userId)
Activity.findOwned = function (id, userId, result) {
  const sql = `SELECT a.* FROM activities a JOIN organizations o ON o.id = a.org_id
               WHERE a.id = ? AND o.user_id = ?`;
  dbConn.query(sql, [id, userId], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      result(null, res[0] || null);
    }
  });
};

Activity.countRegistrations = function (id, result) {
  dbConn.query('SELECT COUNT(*) AS n FROM registrations WHERE activity_id = ?', [id], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      result(null, res[0].n);
    }
  });
};

//update
Activity.update = function (id, a, result) {
  const sql = `UPDATE activities SET title=?, category=?, event_date=?, start_time=?, venue=?, capacity=?, description=?
               WHERE id = ?`;
  dbConn.query(sql, [a.title, a.category, a.date, a.time, a.venue, a.capacity, a.description, id], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      result(null, res);
    }
  });
};

//students registered for an activity
Activity.participants = function (id, result) {
  const sql = `SELECT s.user_id AS id, s.full_name AS name, s.student_no AS sid, u.email
               FROM registrations r
               JOIN students s ON s.user_id = r.student_id
               JOIN users u ON u.id = s.user_id
               WHERE r.activity_id = ? ORDER BY r.created_at, s.full_name`;
  dbConn.query(sql, [id], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      result(null, res);
    }
  });
};

//feedback written for an activity
Activity.feedback = function (id, result) {
  const sql = `SELECT s.full_name AS name, f.rating, f.comment
               FROM feedback f JOIN students s ON s.user_id = f.student_id
               WHERE f.activity_id = ? ORDER BY f.created_at DESC`;
  dbConn.query(sql, [id], function (err, res) {
    if (err) {
      console.log('error: ', err);
      result(err, null);
    } else {
      result(null, res);
    }
  });
};

module.exports = Activity;